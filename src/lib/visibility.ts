/**
 * Les niveaux de Visibilité, relatifs à l'Auteur (ADR 0001 et 0004) : l'Auteur et le
 * MJ, des Membres choisis (dont toujours l'Auteur) et le MJ, ou tout le Monde.
 */
export const visibilityLevels = ['author_and_gm', 'chosen_members', 'world'] as const;

export type VisibilityLevel = (typeof visibilityLevels)[number];

/** Une Visibilité ; `memberIds` (les Membres choisis, sans l'Auteur) est vide hors `chosen_members`. */
export interface Visibility {
	level: VisibilityLevel;
	memberIds: string[];
}

/** La Visibilité par défaut : tout le Monde. */
export const defaultVisibility: Visibility = { level: 'world', memberIds: [] };

export function isVisibilityLevel(value: unknown): value is VisibilityLevel {
	return (visibilityLevels as readonly unknown[]).includes(value);
}

/** Un Membre tel qu'une Visibilité le montre : par son Nom de Membre. */
export interface MemberRef {
	id: string;
	name: string;
}

/** Une Visibilité telle que le lecteur la voit, ses Membres choisis nommés. */
export interface ShownVisibility {
	level: VisibilityLevel;
	members: MemberRef[];
}

/** « moi » pour le lecteur lui-même, son Nom de Membre pour un autre. */
export function nameFor(member: MemberRef, meId: string) {
	return member.id === meId ? 'moi' : member.name;
}

/** « A, B et le MJ » */
function withGameMaster(names: string[]) {
	return `${names.join(', ')} et le MJ`;
}

/**
 * Le niveau d'une Visibilité, dit par rapport à l'Auteur (ADR 0001) : « Tom et le MJ »,
 * « moi et le MJ » pour l'Auteur lui-même, jamais « moi seul ».
 */
export function visibilityLabel(visibility: ShownVisibility, author: MemberRef, meId: string): string {
	switch (visibility.level) {
		case 'world':
			return 'tout le Monde';
		case 'author_and_gm':
			return withGameMaster([nameFor(author, meId)]);
		case 'chosen_members':
			return withGameMaster([author, ...visibility.members].map((m) => nameFor(m, meId)));
	}
}
