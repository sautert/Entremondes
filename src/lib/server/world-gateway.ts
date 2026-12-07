import { and, asc, eq, isNull } from 'drizzle-orm';
import type { Db } from './db/open-database.ts';
import { kind, member, world } from './db/schema.ts';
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
	| { problem: 'world-name-required' | 'member-name-required' };

/**
 * La porte (ADR 0004) : seul module qui lit et écrit le contenu d'un Monde.
 * Chaque opération reçoit le compte connecté et ne rend que ce qu'il peut voir.
 */
export function createWorldGateway(db: Db) {
	return {
		/** Crée un Monde, dont la personne devient Membre et MJ. */
		createWorld(account: Account, input: { name: string; memberName: string }): CreateWorldResult {
			const name = input.name.trim();
			const memberName = input.memberName.trim();
			if (!name) return { problem: 'world-name-required' };
			if (!memberName) return { problem: 'member-name-required' };
			const worldId = randomId();
			db.transaction((tx) => {
				tx.insert(world).values({ id: worldId, name, createdBy: account.id }).run();
				tx.insert(member)
					.values({
						id: randomId(),
						worldId,
						userId: account.id,
						name: memberName,
						isGameMaster: true
					})
					.run();
				tx.insert(kind)
					.values(startingKinds.map((name, position) => ({ id: randomId(), worldId, name, position })))
					.run();
			});
			return { id: worldId };
		},

		/** Les Mondes dont la personne est Membre (non retiré). */
		listMyWorlds(account: Account): WorldSummary[] {
			return db
				.select({ id: world.id, name: world.name, isGameMaster: member.isGameMaster })
				.from(member)
				.innerJoin(world, eq(world.id, member.worldId))
				.where(and(eq(member.userId, account.id), isNull(member.removedAt)))
				.orderBy(asc(world.name))
				.all();
		},

		/** Ouvre un Monde dont la personne est Membre ; `null` (introuvable) sinon. */
		openWorld(account: Account, worldId: string): OpenedWorld | null {
			const found = db
				.select({ id: world.id, name: world.name, isGameMaster: member.isGameMaster })
				.from(member)
				.innerJoin(world, eq(world.id, member.worldId))
				.where(
					and(eq(member.worldId, worldId), eq(member.userId, account.id), isNull(member.removedAt))
				)
				.get();
			if (!found) return null;
			const kinds = db
				.select({ id: kind.id, name: kind.name })
				.from(kind)
				.where(eq(kind.worldId, worldId))
				.orderBy(asc(kind.position))
				.all();
			return { ...found, kinds };
		}
	};
}

export type WorldGateway = ReturnType<typeof createWorldGateway>;
