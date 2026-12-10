import type { Editor } from '@tiptap/core';
import { NodeRange } from '@tiptap/pm/model';
import { TextSelection, type EditorState, type Transaction } from '@tiptap/pm/state';
import { liftTarget } from '@tiptap/pm/transform';
import { restrictedPassageType } from './extensions.ts';
import { canSee } from '../visibility-rule.ts';
import { visibilityLabel, type Author, type MemberRef, type Visibility, type VisibilityLevel } from '../visibility.ts';

// Restreindre dans l'éditeur (navigateur) : la bulle, l'étiquette et le choix de Visibilité.

/** Un Membre du Monde, tel que l'éditeur le connaît ; retiré, il n'y est que cité, jamais proposé. */
interface EditorMember extends MemberRef {
	isGameMaster: boolean;
	isMe: boolean;
	removed?: boolean;
}

/** Les attributs d'un nœud « Passage restreint ». */
export interface PassageAttrs {
	authorId: string;
	visibility: VisibilityLevel;
	memberIds: string[];
}

/** L'Auteur d'un passage, ou un ancien Membre que la liste ne montre plus. */
export function passageAuthor(members: EditorMember[], authorId: string): Author {
	return members.find((m) => m.id === authorId) ?? { id: authorId, name: 'un Membre retiré', isGameMaster: false };
}

/** L'étiquette d'un passage : « Léa et le MJ », relative à son Auteur. */
export function passageLabel(members: EditorMember[], attrs: PassageAttrs, meId: string) {
	const level = attrs.visibility === 'chosen_members' ? 'chosen_members' : 'author_and_gm';
	const named = (attrs.memberIds ?? []).map((id) => {
		const { name } = passageAuthor(members, id);
		return { id, name };
	});
	return visibilityLabel(
		{ level, members: level === 'chosen_members' ? named : [] },
		passageAuthor(members, attrs.authorId),
		meId
	);
}

/**
 * Les Membres qu'un passage d'Auteur `authorId` peut citer : ni son Auteur, ni le MJ
 * (qui voit tout), ni un Membre retiré, et seulement ceux qui voient le texte, pour qu'un
 * passage ne soit jamais plus large que lui.
 */
export function allowedPassageMembers<M extends EditorMember>(
	members: M[],
	authorId: string,
	textAuthorId: string,
	textVisibility: Visibility
): M[] {
	const seesText = (id: string) =>
		canSee(
			{ memberId: id, isGameMaster: false, removed: false },
			{ authorId: textAuthorId, visibility: textVisibility }
		);
	return members.filter((m) => m.id !== authorId && !m.isGameMaster && !m.removed && seesText(m.id));
}

/**
 * Les blocs entiers (au premier niveau du texte) que couvre la sélection, s'ils peuvent
 * devenir un passage : une sélection non vide, hors de tout passage existant.
 */
export function restrictableRange(state: EditorState): { from: number; to: number } | null {
	const { $from, $to, empty } = state.selection;
	if (empty || $from.depth < 1 || $to.depth < 1) return null;
	const from = $from.before(1);
	const to = $to.after(1);
	let touchesPassage = false;
	state.doc.nodesBetween(from, to, (node, pos) => {
		if (node.type.name === restrictedPassageType && pos >= from && pos < to) touchesPassage = true;
		return false;
	});
	return touchesPassage ? null : { from, to };
}

/**
 * Où va un passage nouveau : autour des blocs de `from` à `to` (la bulle, le raccourci), ou
 * vide au paragraphe `pos` (`/`), sur une ligne vide insérée là avec `insertLine`.
 */
export type PassageTarget =
	{ kind: 'restrict'; from: number; to: number } | { kind: 'open'; pos: number; insertLine: boolean };

/** Le bloc du curseur au premier niveau du texte (un passage entier s'il y est), et sa position. */
function cursorBlock(state: EditorState) {
	const { $from } = state.selection;
	return $from.depth < 1 ? null : { node: $from.node(1), from: $from.before(1), to: $from.after(1) };
}

/**
 * Ce que fait le bouton « 🔒 Passage restreint » : restreindre les blocs sélectionnés, comme la
 * bulle, ou ouvrir un passage nouveau sous le curseur ; rien dans un passage.
 */
export function passageButtonAction(state: EditorState): PassageTarget | null {
	if (!state.selection.empty) {
		const range = restrictableRange(state);
		return range && { kind: 'restrict', ...range };
	}
	const block = cursorBlock(state);
	if (!block || block.node.type.name === restrictedPassageType) return null;
	if (block.node.type.name === 'paragraph' && block.node.content.size === 0)
		return { kind: 'open', pos: block.from, insertLine: false };
	return { kind: 'open', pos: block.to, insertLine: true };
}

/** La fin du contenu du passage où est le curseur (là où s'affiche comment en sortir), s'il y en a un. */
export function cursorPassageEnd(state: EditorState): number | null {
	const block = cursorBlock(state);
	return block?.node.type.name === restrictedPassageType ? block.to - 1 : null;
}

/**
 * Ce que tape le bouton « @ Mentionner » au curseur : `@`, précédé d'une espace si le curseur
 * suit autre chose qu'un blanc (un mot, une Mention, un saut de ligne), sans quoi les
 * suggestions de Fiches ne s'ouvriraient pas.
 */
export function mentionTrigger(state: EditorState): string {
	const { $from } = state.selection;
	const before = $from.parent.textBetween(0, $from.parentOffset, undefined, '@').slice(-1);
	return before && !/\s/.test(before) ? ' @' : '@';
}

/** L'Auteur et la Visibilité d'un passage nouveau. */
interface NewPassage {
	authorId: string;
	visibility: Visibility;
}

/** Fait des blocs entre `from` et `to` (au premier niveau du texte) un Passage restreint. */
function wrap(editor: Editor, tr: Transaction, from: number, to: number, { authorId, visibility }: NewPassage) {
	const range = new NodeRange(tr.doc.resolve(from), tr.doc.resolve(to), 0);
	const attrs: PassageAttrs = { authorId, visibility: visibility.level, memberIds: visibility.memberIds };
	tr.wrap(range, [{ type: editor.schema.nodes[restrictedPassageType], attrs }]);
}

/** Fait des blocs entre `from` et `to` un Passage restreint. */
export function wrapInPassage(editor: Editor, { from, to }: { from: number; to: number }, passage: NewPassage) {
	editor
		.chain()
		.focus()
		.command(({ tr }) => {
			wrap(editor, tr, from, to, passage);
			return true;
		})
		.run();
}

/** Lève la restriction : le contenu du passage à `pos` revient dans le texte. */
export function liftPassage(editor: Editor, pos: number) {
	editor
		.chain()
		.focus()
		.command(({ tr }) => {
			const node = tr.doc.nodeAt(pos);
			if (!node) return false;
			const range = tr.doc.resolve(pos + 1).blockRange(tr.doc.resolve(pos + node.nodeSize - 1));
			const target = range && liftTarget(range);
			if (!range || target === null || target === undefined) return false;
			tr.lift(range, target);
			return true;
		})
		.run();
}

/**
 * La commande `/` en cours de frappe : un paragraphe au premier niveau du texte (hors de
 * tout passage, liste ou citation) qui commence par `/`, le curseur à sa fin. `query` est
 * ce qui suit le `/`, `pos` la position du paragraphe ; `key` désigne la commande
 * (paragraphe et texte), même si un changement plus haut dans le texte déplace `pos`.
 */
export function slashCommand(state: EditorState): { query: string; pos: number; key: string } | null {
	const { $from, empty } = state.selection;
	if (!empty || $from.depth !== 1) return null;
	const block = $from.parent;
	if (block.type.name !== 'paragraph' || $from.parentOffset !== block.content.size) return null;
	const text = block.textContent;
	if (!text.startsWith('/')) return null;
	const query = text.slice(1);
	return { query, pos: $from.before(1), key: `${block.attrs.id}:${query}` };
}

/** Sans accents ni majuscules : `/lea` trouve Léa. */
function withoutAccents(text: string) {
	return text
		.normalize('NFD')
		.replace(/\p{Diacritic}/gu, '')
		.toLowerCase();
}

/** `searchWords` commence par `query`, ou l'un de ses mots (accents et majuscules ignorés). */
export function matchesQuery(searchWords: string, query: string) {
	const q = withoutAccents(query.trim());
	const words = withoutAccents(searchWords);
	return words.startsWith(q) || words.split(/\s+/).some((w) => w.startsWith(q));
}

/**
 * Remplace la commande `/` du paragraphe à `pos` par un Passage restreint vide, curseur dedans ;
 * avec `insertLine`, le passage s'ouvre sur une ligne vide insérée à `pos`.
 */
export function openPassageAt(editor: Editor, pos: number, passage: NewPassage, insertLine = false) {
	editor
		.chain()
		.focus()
		.command(({ tr }) => {
			if (insertLine) tr.insert(pos, editor.schema.nodes.paragraph.create());
			const block = tr.doc.nodeAt(pos);
			if (!block) return false;
			tr.delete(pos + 1, pos + 1 + block.content.size);
			wrap(editor, tr, pos, pos + 2, passage);
			tr.setSelection(TextSelection.create(tr.doc, pos + 2));
			return true;
		})
		.run();
}

/**
 * Entrée sur une ligne vide en fin de passage : on en sort. La ligne vide passe après le
 * passage ; si elle était tout le passage, le passage disparaît.
 */
export function exitPassageOnEmptyLine(editor: Editor): boolean {
	const { $from, empty } = editor.state.selection;
	if (!empty || $from.depth !== 2 || $from.parent.content.size !== 0) return false;
	const passage = $from.node(1);
	if (passage.type.name !== restrictedPassageType || $from.index(1) !== passage.childCount - 1) return false;
	if (passage.childCount === 1) {
		liftPassage(editor, $from.before(1));
		return true;
	}
	return editor.commands.lift(restrictedPassageType);
}
