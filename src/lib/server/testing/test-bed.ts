import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openDatabase } from '../db/open-database.ts';
import { illustrationFolder } from '../illustrations.ts';
import { user } from '../db/schema.ts';
import { testPersonas, type TestPersona } from '../auth/test-login.ts';
import { createWorldGateway } from '../world-gateway.ts';
import type { Account, SavedFrom } from '../world-gateway.ts';

/**
 * Une base SQLite en mémoire, migrée par les vraies migrations, avec un compte
 * pour chaque personne fictive (Léa, Tom, Sam, Camille) et la porte branchée dessus,
 * avec un dossier d'Illustrations neuf. `db` ne sert qu'à poser un état que la porte ne
 * produit pas (une base d'avant une migration, par exemple).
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
	const gateway = createWorldGateway(db, temporaryIllustrationFolder());

	/** Le MJ de chaque Monde créé ici, qui seul voit l'Invitation. */
	const gameMasters = new Map<string, Account>();

	/** Crée un Monde qui doit être accepté, et rend son identifiant. */
	function givenWorld(account: Account, name: string, memberName = 'Membre') {
		const result = gateway.createWorld(account, { name, memberName });
		if ('problem' in result) throw new Error(`Monde refusé : ${result.problem}`);
		gameMasters.set(result.id, account);
		return result.id;
	}

	/**
	 * Fait entrer le compte dans le Monde par son Invitation, sous ce Nom de Membre ;
	 * rend l'identifiant du Membre (pour le choisir dans une Visibilité).
	 */
	function givenMember(worldId: string, account: Account, memberName: string) {
		const inviteToken = gateway.viewInvite(gameMasters.get(worldId)!, worldId)!;
		const result = gateway.joinByInvite(account, inviteToken, { memberName });
		if ('problem' in result) throw new Error(`Entrée refusée : ${result.problem}`);
		return gateway.listMembers(account, worldId)!.find((m) => m.isMe)!.id;
	}

	/** L'identifiant du Type de Note de ce nom (par défaut « Autre ») dans le Monde. */
	function noteKind(worldId: string, name = 'Autre') {
		const found = gateway.openWorld(gameMasters.get(worldId)!, worldId)!.noteKinds.find((k) => k.name === name);
		if (!found) throw new Error(`Type de Note inconnu : ${name}`);
		return found.id;
	}

	return { db, gateway, accounts, givenWorld, givenMember, noteKind };
}

/** Un dossier d'Illustrations neuf, dans le dossier temporaire du système. */
export function temporaryIllustrationFolder() {
	return illustrationFolder(mkdtempSync(join(tmpdir(), 'entremondes-illustrations-')));
}

/**
 * Ce qu'envoie un Membre qui enregistre ce qu'il vient d'ouvrir (`opened`, `null` s'il ne
 * le voit pas) : `input`, avec la Version ouverte pour Version de départ. Sans Conflit
 * possible, puisqu'elle est la Version courante.
 */
export function asOpened<T>(input: T, opened: { revisionId: string } | null): T & SavedFrom {
	return { ...input, baseRevisionId: opened?.revisionId ?? '' };
}
