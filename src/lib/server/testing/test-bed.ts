import { openDatabase } from '../db/open-database.ts';
import { eq } from 'drizzle-orm';
import { user, world } from '../db/schema.ts';
import { testPersonas, type TestPersona } from '../auth/test-login.ts';
import { createWorldGateway } from '../world-gateway.ts';
import type { Account } from '../world-gateway.ts';

/**
 * Une base SQLite en mémoire, migrée par les vraies migrations, avec un compte
 * pour chaque personne fictive (Léa, Tom, Sam, Camille) et la porte branchée dessus.
 */
export function createTestBed() {
	const db = openDatabase(':memory:');
	const accounts = Object.fromEntries(
		Object.entries(testPersonas).map(([key, { name, email }]) => {
			const id = `compte-${key}`;
			db.insert(user)
				.values({ id, name, email, emailVerified: true, image: `https://avatars.test/${key}.png` })
				.run();
			return [key, { id }];
		})
	) as Record<TestPersona, Account>;
	const gateway = createWorldGateway(db);

	/** Crée un Monde qui doit être accepté, et rend son identifiant. */
	function givenWorld(account: Account, name: string, memberName = 'Membre') {
		const result = gateway.createWorld(account, { name, memberName });
		if ('problem' in result) throw new Error(`Monde refusé : ${result.problem}`);
		return result.id;
	}

	/** Fait entrer le compte dans le Monde par son Invitation, sous ce Nom de Membre. */
	function givenMember(worldId: string, account: Account, memberName: string) {
		const { inviteToken } = db.select().from(world).where(eq(world.id, worldId)).get()!;
		const result = gateway.joinByInvite(account, inviteToken, { memberName });
		if ('problem' in result) throw new Error(`Entrée refusée : ${result.problem}`);
	}

	return { gateway, accounts, givenWorld, givenMember };
}
