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

/** L'Auteur d'un élément : quand c'est le MJ, il se confond avec « le MJ ». */
export interface Author extends MemberRef {
	isGameMaster: boolean;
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

/** « A, B et le MJ », ou « le MJ seul » sans personne d'autre. */
function withGameMaster(names: string[]) {
	return names.length ? `${names.join(', ')} et le MJ` : 'le MJ seul';
}

/**
 * Le niveau d'une Visibilité, dit par rapport à l'Auteur (ADR 0001) : « Tom et le MJ »,
 * « moi et le MJ » pour l'Auteur lui-même, jamais « moi seul ». Un Auteur MJ se confond
 * avec « le MJ » : « le MJ seul », « Tom, Léa et le MJ ».
 */
export function visibilityLabel(visibility: ShownVisibility, author: Author, meId: string): string {
	const withAuthor = author.isGameMaster ? visibility.members : [author, ...visibility.members];
	switch (visibility.level) {
		case 'world':
			return 'tout le Monde';
		case 'author_and_gm':
			return withGameMaster(author.isGameMaster ? [] : [nameFor(author, meId)]);
		case 'chosen_members':
			return withGameMaster(withAuthor.map((m) => nameFor(m, meId)));
	}
}

/** La Visibilité à modifier, telle qu'un formulaire la reprend d'une Visibilité montrée. */
export function editableVisibility({ level, members }: ShownVisibility): Visibility {
	return { level, memberIds: members.map((m) => m.id) };
}
