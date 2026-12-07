import { and, asc, desc, eq, isNull, type SQL } from 'drizzle-orm';
import type { Db } from './db/open-database.ts';
import { kind, member, user, world } from './db/schema.ts';
import { randomId } from './random-id.ts';

/** Un compte connecté, résolu depuis la session. */
export interface Account {
	id: string;
}

/** La liste de Types copiée dans chaque nouveau Monde, qui peut ensuite l'enrichir. */
export const startingKinds = ['Personnage', 'Lieu', 'Faction', 'Objet', 'Événement'] as const;

export interface WorldSummary {
	id: string;
	name: string;
	isGameMaster: boolean;
}

export interface OpenedWorld extends WorldSummary {
	kinds: { id: string; name: string }[];
}

export type CreateWorldResult =
	| { id: string }
	| { problem: 'world-name-required' | MemberNameProblem };

export interface InvitedWorld {
	worldId: string;
	worldName: string;
	alreadyMember: boolean;
}

export type MemberNameProblem = 'member-name-required' | 'member-name-taken';

export type JoinByInviteResult =
	| { worldId: string }
	| { problem: 'invalid-invite' | MemberNameProblem };

export type RenameMemberResult = { ok: true } | { problem: 'not-found' | MemberNameProblem };

export interface WorldMember {
	id: string;
	/** Le Nom de Membre. */
	name: string;
	/** Le nom et l'avatar du compte (Discord). */
	accountName: string;
	accountImage: string | null;
	isGameMaster: boolean;
	/** C'est le Membre qui regarde la liste. */
	isMe: boolean;
}

/** La clé d'unicité d'un Nom de Membre : la casse n'y compte pas. */
function memberNameKey(name: string) {
	return name.normalize('NFC').toLocaleLowerCase('fr');
}

/**
 * La porte (ADR 0004) : seul module qui lit et écrit le contenu d'un Monde.
 * Chaque opération reçoit le compte connecté et ne rend que ce qu'il peut voir.
 */
export function createWorldGateway(db: Db) {
	/** Les Mondes où le compte est Membre, sans être retiré (`also` restreint encore). */
	function worldsOf(account: Account, also?: SQL) {
		return db
			.select({ id: world.id, name: world.name, isGameMaster: member.isGameMaster })
			.from(member)
			.innerJoin(world, eq(world.id, member.worldId))
			.where(and(eq(member.userId, account.id), isNull(member.removedAt), also));
	}

	function isGameMasterOf(account: Account, worldId: string) {
		return worldsOf(account, eq(world.id, worldId)).get()?.isGameMaster === true;
	}

	/**
	 * Vérifie un Nom de Membre pour ce Monde : non vide, et libre (casse ignorée, Membres
	 * retirés compris) sauf pour le Membre `self` qui le porte déjà.
	 */
	function checkMemberName(
		worldId: string,
		raw: string,
		self?: string
	): { name: string; nameKey: string } | { problem: MemberNameProblem } {
		const name = raw.trim();
		if (!name) return { problem: 'member-name-required' };
		const nameKey = memberNameKey(name);
		const holder = db
			.select({ id: member.id })
			.from(member)
			.where(and(eq(member.worldId, worldId), eq(member.nameKey, nameKey)))
			.get();
		if (holder && holder.id !== self) return { problem: 'member-name-taken' };
		return { name, nameKey };
	}

	function worldOfInvite(inviteToken: string) {
		return db
			.select({ id: world.id, name: world.name })
			.from(world)
			.where(eq(world.inviteToken, inviteToken))
			.get();
	}

	/** La ligne de Membre du compte dans ce Monde, retiré ou non. */
	function membershipOf(account: Account, worldId: string) {
		return db
			.select({ id: member.id, removedAt: member.removedAt })
			.from(member)
			.where(and(eq(member.worldId, worldId), eq(member.userId, account.id)))
			.get();
	}

	return {
		/** Crée un Monde, dont la personne devient Membre et MJ. */
		createWorld(account: Account, input: { name: string; memberName: string }): CreateWorldResult {
			const name = input.name.trim();
			if (!name) return { problem: 'world-name-required' };
			const worldId = randomId();
			const checked = checkMemberName(worldId, input.memberName);
			if ('problem' in checked) return checked;
			db.transaction((tx) => {
				tx.insert(world)
					.values({ id: worldId, name, inviteToken: randomId(), createdBy: account.id })
					.run();
				tx.insert(member)
					.values({ id: randomId(), worldId, userId: account.id, ...checked, isGameMaster: true })
					.run();
				tx.insert(kind)
					.values(startingKinds.map((name, position) => ({ id: randomId(), worldId, name, position })))
					.run();
			});
			return { id: worldId };
		},

		/** Les Mondes dont la personne est Membre (non retiré). */
		listMyWorlds(account: Account): WorldSummary[] {
			return worldsOf(account).orderBy(asc(world.name)).all();
		},

		/** Ouvre un Monde dont la personne est Membre ; `null` (introuvable) sinon. */
		openWorld(account: Account, worldId: string): OpenedWorld | null {
			const found = worldsOf(account, eq(world.id, worldId)).get();
			if (!found) return null;
			const kinds = db
				.select({ id: kind.id, name: kind.name })
				.from(kind)
				.where(eq(kind.worldId, worldId))
				.orderBy(asc(kind.position))
				.all();
			return { ...found, kinds };
		},

		/** Le jeton de l'Invitation du Monde, pour son MJ seulement ; `null` pour tout autre. */
		viewInvite(account: Account, worldId: string): string | null {
			if (!isGameMasterOf(account, worldId)) return null;
			const found = db
				.select({ inviteToken: world.inviteToken })
				.from(world)
				.where(eq(world.id, worldId))
				.get();
			return found?.inviteToken ?? null;
		},

		/** Remplace l'Invitation par un nouveau jeton (MJ seulement) ; l'ancien cesse de fonctionner. */
		replaceInvite(account: Account, worldId: string): string | null {
			if (!isGameMasterOf(account, worldId)) return null;
			const inviteToken = randomId();
			db.update(world).set({ inviteToken }).where(eq(world.id, worldId)).run();
			return inviteToken;
		},

		/**
		 * L'Invitation mène à un Monde : de quoi ouvrir un compte à qui n'en a pas encore.
		 * Rien n'est dit du Monde.
		 */
		isValidInvite(inviteToken: string): boolean {
			return !!worldOfInvite(inviteToken);
		},

		/**
		 * Le Monde où mène une Invitation ; `null` si elle n'est pas (ou plus) valide.
		 * Pour un Membre retiré, elle est invalide comme un lien inconnu.
		 */
		openInvite(account: Account, inviteToken: string): InvitedWorld | null {
			const invited = worldOfInvite(inviteToken);
			if (!invited) return null;
			const membership = membershipOf(account, invited.id);
			if (membership?.removedAt) return null;
			return { worldId: invited.id, worldName: invited.name, alreadyMember: !!membership };
		},

		/**
		 * Fait entrer la personne dans le Monde de l'Invitation sous le Nom de Membre choisi,
		 * sans validation. Un Membre déjà présent y arrive simplement ; pour un Membre
		 * retiré, l'Invitation est invalide.
		 */
		joinByInvite(
			account: Account,
			inviteToken: string,
			input: { memberName: string }
		): JoinByInviteResult {
			const invited = worldOfInvite(inviteToken);
			if (!invited) return { problem: 'invalid-invite' };
			const membership = membershipOf(account, invited.id);
			if (membership?.removedAt) return { problem: 'invalid-invite' };
			if (membership) return { worldId: invited.id };
			const checked = checkMemberName(invited.id, input.memberName);
			if ('problem' in checked) return checked;
			db.insert(member)
				.values({ id: randomId(), worldId: invited.id, userId: account.id, ...checked })
				.run();
			return { worldId: invited.id };
		},

		/** Change le Nom de Membre de la personne dans ce Monde. */
		renameMember(account: Account, worldId: string, input: { memberName: string }): RenameMemberResult {
			const membership = membershipOf(account, worldId);
			if (!membership || membership.removedAt) return { problem: 'not-found' };
			const checked = checkMemberName(worldId, input.memberName, membership.id);
			if ('problem' in checked) return checked;
			db.update(member).set(checked).where(eq(member.id, membership.id)).run();
			return { ok: true };
		},

		/** Les Membres du Monde (non retirés), le MJ d'abord ; `null` pour qui n'en est pas Membre. */
		listMembers(account: Account, worldId: string): WorldMember[] | null {
			if (!worldsOf(account, eq(world.id, worldId)).get()) return null;
			return db
				.select({
					id: member.id,
					name: member.name,
					accountName: user.name,
					accountImage: user.image,
					isGameMaster: member.isGameMaster,
					userId: member.userId
				})
				.from(member)
				.innerJoin(user, eq(user.id, member.userId))
				.where(and(eq(member.worldId, worldId), isNull(member.removedAt)))
				.orderBy(desc(member.isGameMaster), asc(member.nameKey))
				.all()
				.map(({ userId, ...m }) => ({ ...m, isMe: userId === account.id }));
		}
	};
}
