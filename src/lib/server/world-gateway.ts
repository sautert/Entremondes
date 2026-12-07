import { and, asc, desc, eq, isNull, type SQL } from 'drizzle-orm';
import type { Db } from './db/open-database.ts';
import { entry, entryRevision, kind, member, user, world } from './db/schema.ts';
import { randomId } from './random-id.ts';
import { normalizeText } from './text-model.ts';
import type { TextDocument } from '../text/document.ts';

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

/** Un Type d'un Monde. */
export interface Kind {
	id: string;
	name: string;
}

export interface OpenedWorld extends WorldSummary {
	kinds: Kind[];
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

/** Ce que le Membre envoie pour créer ou enregistrer une Fiche. */
export interface EntryInput {
	name: string;
	kindId: string;
	aliases: string[];
	/** Le texte, JSON ProseMirror tel que l'éditeur l'envoie ; il est validé ici. */
	text: unknown;
}

export type EntryProblem = 'entry-name-required' | 'kind-required' | 'invalid-text';

/** Un enregistrement réussi rend la nouvelle Version. */
export type SaveEntryResult =
	| { entryId: string; revisionId: string }
	| { problem: 'not-found' | EntryProblem };

export interface OpenedEntry {
	id: string;
	name: string;
	kind: Kind;
	aliases: string[];
	text: TextDocument;
	/** La Version ouverte (la Version courante). */
	revisionId: string;
}

export type AddKindResult =
	| { kindId: string }
	| { problem: 'not-found' | 'kind-name-required' | 'kind-name-taken' };

/** Une Fiche dans la liste des Fiches d'un Monde. */
export interface ListedEntry {
	id: string;
	name: string;
	kind: Kind;
}

/** La clé d'unicité d'un nom (Nom de Membre, Alias, Type) : la casse n'y compte pas. */
function caseFreeKey(name: string) {
	return name.normalize('NFC').toLocaleLowerCase('fr');
}

/** Les Alias tels qu'on les garde : sans espaces autour, sans vides ni doublons (casse ignorée). */
function cleanAliases(aliases: string[]) {
	const seen = new Set<string>();
	return aliases
		.map((alias) => alias.trim())
		.filter((alias) => {
			const key = caseFreeKey(alias);
			if (!alias || seen.has(key)) return false;
			seen.add(key);
			return true;
		});
}

/** L'ordre des noms : alphabétique en français, sans tenir compte de la casse ni des accents. */
const byName = new Intl.Collator('fr', { sensitivity: 'base', numeric: true });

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
		const nameKey = caseFreeKey(name);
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

	/** Le Membre actif (non retiré) du compte dans ce Monde ; `undefined` sinon. */
	function activeMemberOf(account: Account, worldId: string) {
		return db
			.select({ id: member.id })
			.from(member)
			.where(and(eq(member.worldId, worldId), eq(member.userId, account.id), isNull(member.removedAt)))
			.get();
	}

	/** Vérifie ce qu'un Membre envoie pour une Fiche, et le rend prêt à enregistrer. */
	function checkEntryInput(
		worldId: string,
		input: EntryInput
	): (Omit<EntryInput, 'text'> & { text: TextDocument }) | { problem: EntryProblem } {
		const name = input.name.trim();
		if (!name) return { problem: 'entry-name-required' };
		const kindFound = db
			.select({ id: kind.id })
			.from(kind)
			.where(and(eq(kind.worldId, worldId), eq(kind.id, input.kindId)))
			.get();
		if (!kindFound) return { problem: 'kind-required' };
		const text = normalizeText(input.text);
		if (!text) return { problem: 'invalid-text' };
		return { name, kindId: kindFound.id, aliases: cleanAliases(input.aliases), text };
	}

	type CheckedEntry = Exclude<ReturnType<typeof checkEntryInput>, { problem: EntryProblem }>;
	type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];

	/** Fixe une nouvelle Version de la Fiche, enregistrée par ce Membre ; rend son identifiant. */
	function insertRevision(tx: Tx, entryId: string, memberId: string, checked: CheckedEntry) {
		const id = randomId();
		tx.insert(entryRevision).values({ id, entryId, authorId: memberId, nature: 'save', ...checked }).run();
		return id;
	}

	return {
		/** Crée une Fiche dans le Monde, avec sa première Version ; la personne en est l'Auteur. */
		createEntry(account: Account, worldId: string, input: EntryInput): SaveEntryResult {
			const author = activeMemberOf(account, worldId);
			if (!author) return { problem: 'not-found' };
			const checked = checkEntryInput(worldId, input);
			if ('problem' in checked) return checked;
			const entryId = randomId();
			// La Fiche et sa première Version se citent l'une l'autre : la clé étrangère de la
			// Version exige la Fiche d'abord, avec une Version courante provisoire.
			const revisionId = db.transaction((tx) => {
				tx.insert(entry).values({ id: entryId, worldId, authorId: author.id, currentRevisionId: '' }).run();
				const id = insertRevision(tx, entryId, author.id, checked);
				tx.update(entry).set({ currentRevisionId: id }).where(eq(entry.id, entryId)).run();
				return id;
			});
			return { entryId, revisionId };
		},

		/**
		 * Enregistre une Fiche (tout Membre peut modifier toute Fiche, façon wiki) : crée une
		 * nouvelle Version complète, qui devient la Version courante.
		 */
		saveEntry(account: Account, worldId: string, entryId: string, input: EntryInput): SaveEntryResult {
			const saver = activeMemberOf(account, worldId);
			if (!saver) return { problem: 'not-found' };
			const found = db
				.select({ id: entry.id })
				.from(entry)
				.where(and(eq(entry.worldId, worldId), eq(entry.id, entryId)))
				.get();
			if (!found) return { problem: 'not-found' };
			const checked = checkEntryInput(worldId, input);
			if ('problem' in checked) return checked;
			const revisionId = db.transaction((tx) => {
				const id = insertRevision(tx, entryId, saver.id, checked);
				tx.update(entry).set({ currentRevisionId: id }).where(eq(entry.id, entryId)).run();
				return id;
			});
			return { entryId, revisionId };
		},

		/** Ouvre une Fiche du Monde dans sa Version courante ; `null` (introuvable) sinon. */
		openEntry(account: Account, worldId: string, entryId: string): OpenedEntry | null {
			if (!activeMemberOf(account, worldId)) return null;
			const found = db
				.select({
					id: entry.id,
					name: entryRevision.name,
					kind: { id: kind.id, name: kind.name },
					aliases: entryRevision.aliases,
					text: entryRevision.text,
					revisionId: entryRevision.id
				})
				.from(entry)
				.innerJoin(entryRevision, eq(entryRevision.id, entry.currentRevisionId))
				.innerJoin(kind, eq(kind.id, entryRevision.kindId))
				.where(and(eq(entry.worldId, worldId), eq(entry.id, entryId)))
				.get();
			return found ?? null;
		},

		/**
		 * Les Fiches du Monde, triées par nom (sans tenir compte de la casse ni des accents),
		 * éventuellement d'un seul Type ; `null` pour qui n'est pas Membre du Monde.
		 */
		listEntries(account: Account, worldId: string, filter: { kindId?: string } = {}): ListedEntry[] | null {
			if (!activeMemberOf(account, worldId)) return null;
			return db
				.select({ id: entry.id, name: entryRevision.name, kind: { id: kind.id, name: kind.name } })
				.from(entry)
				.innerJoin(entryRevision, eq(entryRevision.id, entry.currentRevisionId))
				.innerJoin(kind, eq(kind.id, entryRevision.kindId))
				.where(and(eq(entry.worldId, worldId), filter.kindId ? eq(kind.id, filter.kindId) : undefined))
				.all()
				.sort((a, b) => byName.compare(a.name, b.name));
		},

		/** Ajoute un Type à la fin de la liste du Monde ; tout Membre le peut. */
		addKind(account: Account, worldId: string, input: { name: string }): AddKindResult {
			if (!activeMemberOf(account, worldId)) return { problem: 'not-found' };
			const name = input.name.trim();
			if (!name) return { problem: 'kind-name-required' };
			const kinds = db
				.select({ name: kind.name, position: kind.position })
				.from(kind)
				.where(eq(kind.worldId, worldId))
				.all();
			if (kinds.some((k) => caseFreeKey(k.name) === caseFreeKey(name))) {
				return { problem: 'kind-name-taken' };
			}
			const kindId = randomId();
			const position = Math.max(-1, ...kinds.map((k) => k.position)) + 1;
			db.insert(kind).values({ id: kindId, worldId, name, position }).run();
			return { kindId };
		},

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
