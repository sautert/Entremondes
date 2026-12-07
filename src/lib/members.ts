import type { WorldMember } from './server/world-gateway.ts';
import type { Author, MemberRef, ShownVisibility } from './visibility.ts';

/**
 * Un Membre tel qu'un formulaire le connaît. Un Membre retiré (`removed`) n'y figure que
 * là où ce que le lecteur modifie le cite : il y reste nommé, et gardé, sans jamais être
 * proposé à un nouveau choix.
 */
export interface KnownMember extends WorldMember {
	removed: boolean;
}

/** Ce qui, dans un élément ouvert, cite des Membres : son Auteur, sa Visibilité, ses passages. */
interface Citing {
	author: Author;
	visibility: ShownVisibility;
	passages?: { author: Author; visibility: ShownVisibility }[];
}

/**
 * Les Membres du Monde (`members`, tous non retirés), plus les Membres retirés que cite
 * `opened` : quiconque y est cité sans être dans la liste a été retiré.
 */
export function knownMembers(members: WorldMember[], opened?: Citing): KnownMember[] {
	const known: KnownMember[] = members.map((m) => ({ ...m, removed: false }));
	const cited: MemberRef[] = opened
		? [opened, ...(opened.passages ?? [])].flatMap(({ author, visibility }) => [author, ...visibility.members])
		: [];
	for (const { id, name } of cited) {
		if (known.some((m) => m.id === id)) continue;
		known.push({ id, name, accountName: '', accountImage: null, isGameMaster: false, isMe: false, removed: true });
	}
	return known;
}
