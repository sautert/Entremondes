import type { JSONContent } from '@tiptap/core';
import type { TextDocument } from './document.ts';
import { mentionType, randomParagraphId, restrictedPassageType } from './extensions.ts';
import type { Visibility } from '../visibility.ts';

// La correction sur téléphone (spec, module 8) : le texte d'une Fiche ou d'une Note en
// lignes de texte simple, les Mentions écrites `@Nom`, puis de retour vers le même JSON.
// Pure : le navigateur s'en sert pour afficher, le serveur pour convertir l'envoi.

/** Une ligne à corriger : un bloc de texte (paragraphe, titre, code), par son identifiant. */
export interface CorrectionLine {
	id: string;
	/** Ce qu'est la ligne, pour l'afficher : un titre, un élément de liste, du code… */
	style: 'paragraph' | 'heading' | 'item' | 'quote' | 'code';
	/** Le texte simple : les Mentions en `@Nom`, un retour à la ligne pour un saut de ligne. */
	text: string;
}

/** Un bloc du premier niveau du texte : un paragraphe, une liste, une citation, un trait. */
export interface CorrectionBlock {
	type: 'block';
	id: string;
	/** Ses lignes ; aucune pour un trait de séparation. */
	lines: CorrectionLine[];
}

/** Un Passage restreint, avec ses blocs. */
export interface CorrectionPassage {
	type: 'passage';
	id: string;
	attrs: Record<string, unknown>;
	blocks: CorrectionBlock[];
}

export type CorrectionItem = CorrectionBlock | CorrectionPassage;

/** Une Fiche qu'un `@Nom` peut viser : par son nom ou l'un de ses Alias. */
export interface CorrectionTarget {
	id: string | null;
	name: string;
	aliases: string[];
}

const textblocks = ['paragraph', 'heading', 'codeBlock'];

/** Le texte d'une Fiche ou d'une Note, en blocs et en lignes de texte simple. */
export function correctionOf(text: TextDocument): CorrectionItem[] {
	return (text.content ?? []).map((node) =>
		node.type === restrictedPassageType
			? {
					type: 'passage',
					id: String(node.attrs?.id),
					attrs: node.attrs ?? {},
					blocks: (node.content ?? []).map(blockOf)
				}
			: blockOf(node)
	);
}

/** Les blocs du texte à plat, ceux des passages compris, dans l'ordre. */
export function correctionBlocks(items: CorrectionItem[]): CorrectionBlock[] {
	return items.flatMap((item) => (item.type === 'passage' ? item.blocks : [item]));
}

function blockOf(node: JSONContent): CorrectionBlock {
	return { type: 'block', id: String(node.attrs?.id), lines: linesOf(node, 'paragraph') };
}

function linesOf(node: JSONContent, inside: CorrectionLine['style']): CorrectionLine[] {
	if (node.type && textblocks.includes(node.type)) {
		const style = node.type === 'heading' ? 'heading' : node.type === 'codeBlock' ? 'code' : inside;
		return [{ id: String(node.attrs?.id), style, text: plainOf(node) }];
	}
	const nested = node.type === 'blockquote' ? 'quote' : node.type === 'listItem' ? 'item' : inside;
	return (node.content ?? []).flatMap((child) => linesOf(child, nested));
}

/** Un morceau du contenu d'une ligne : un caractère (avec sa mise en forme), une Mention, un saut de ligne. */
type Atom =
	| { kind: 'char'; char: string; marks?: JSONContent['marks'] }
	| { kind: 'mention'; attrs: Record<string, unknown> }
	| { kind: 'break' };

function atomsOf(node: JSONContent): Atom[] {
	return (node.content ?? []).flatMap((inline): Atom[] => {
		if (inline.type === 'text')
			return [...(inline.text ?? '')].map((char) => ({ kind: 'char', char, marks: inline.marks }));
		if (inline.type === mentionType) return [{ kind: 'mention', attrs: inline.attrs ?? {} }];
		if (inline.type === 'hardBreak') return [{ kind: 'break' }];
		return [];
	});
}

function atomText(atom: Atom) {
	return atom.kind === 'char' ? atom.char : atom.kind === 'mention' ? `@${atom.attrs.label ?? ''}` : '\n';
}

function plainOf(node: JSONContent) {
	return atomsOf(node).map(atomText).join('');
}

/**
 * Le texte corrigé : chaque ligne de `lines` (texte simple, par identifiant) remplace la
 * sienne. Une ligne inchangée garde tout ; une ligne changée garde la mise en forme et les
 * Mentions de ce qui n'a pas bougé, et le texte nouveau prend chaque `@Nom` qui désigne
 * une Fiche de `targets` pour une Mention.
 */
export function applyCorrection(
	text: TextDocument,
	lines: Record<string, string>,
	targets: CorrectionTarget[]
): TextDocument {
	const correctedOf = (node: JSONContent) => {
		const id = node.attrs?.id;
		return node.type && textblocks.includes(node.type) && typeof id === 'string' && id in lines ? lines[id] : undefined;
	};
	const correct = (node: JSONContent): JSONContent => {
		const corrected = correctedOf(node);
		if (corrected !== undefined) return correctLine(node, corrected, targets);
		return node.content ? { ...node, content: node.content.map(correct) } : node;
	};
	/** Au premier niveau et dans un passage, une ligne que le Membre a vidée disparaît, et un passage vidé avec. */
	const emptied = (node: JSONContent) => !!plainOf(node).trim() && correctedOf(node)?.trim() === '';
	const topLevel = (node: JSONContent): JSONContent[] => {
		if (node.type !== restrictedPassageType) return emptied(node) ? [] : [correct(node)];
		const content = (node.content ?? []).filter((child) => !emptied(child)).map(correct);
		return content.length ? [{ ...node, content }] : [];
	};
	return { ...text, content: (text.content ?? []).flatMap(topLevel) };
}

/** Une ligne corrigée : ce qui n'a pas bougé au début et à la fin est gardé tel quel. */
function correctLine(node: JSONContent, corrected: string, targets: CorrectionTarget[]): JSONContent {
	const atoms = atomsOf(node);
	const before = atoms.map(atomText).join('');
	if (before === corrected) return node;
	const code = node.type === 'codeBlock';

	// Le début commun, arrêté au bord d'un morceau (une Mention ne se coupe pas).
	let common = 0;
	while (common < before.length && common < corrected.length && before[common] === corrected[common]) common++;
	let head = 0;
	let headLength = 0;
	while (head < atoms.length && headLength + atomText(atoms[head]).length <= common)
		headLength += atomText(atoms[head++]).length;

	// La fin commune, sans chevaucher le début.
	let tail = atoms.length;
	let tailLength = 0;
	const room = Math.min(before.length, corrected.length) - headLength;
	while (tail > head) {
		const length = atomText(atoms[tail - 1]).length;
		const candidate = tailLength + length;
		if (candidate > room || before.slice(before.length - candidate) !== corrected.slice(corrected.length - candidate))
			break;
		tailLength = candidate;
		tail--;
	}

	const previous = atoms[head - 1];
	const marks = previous?.kind === 'char' ? previous.marks : undefined;
	const typed = [...corrected.slice(headLength, corrected.length - tailLength)].map((char): Atom =>
		char === '\n' && !code ? { kind: 'break' } : { kind: 'char', char, marks }
	);
	const result = [...atoms.slice(0, head), ...typed, ...atoms.slice(tail)];
	// Les Mentions de la ligne d'origine se réécrivent aussi : même celle d'une Fiche que le
	// lecteur ne voit pas, reçue sans lien, que la porte rattache à sa Fiche par son nom figé.
	// À nom égal, une Fiche visible passe avant : un `@Nom` tapé ne vise jamais une Fiche cachée.
	const own = atoms.flatMap((atom) =>
		atom.kind === 'mention'
			? [{ id: (atom.attrs.id as string | null) ?? null, name: String(atom.attrs.label ?? ''), aliases: [] }]
			: []
	);
	return { ...node, content: inlineOf(code ? result : withMentions(result, [...targets, ...own])) };
}

/**
 * Chaque `@` suivi du nom ou d'un Alias d'une Fiche de `targets` (sans tenir compte des
 * majuscules, et jusqu'au bout d'un mot) devient une Mention de cette Fiche ; le nom le
 * plus long l'emporte.
 */
function withMentions(atoms: Atom[], targets: CorrectionTarget[]): Atom[] {
	const result: Atom[] = [];
	for (let i = 0; i < atoms.length; i++) {
		const atom = atoms[i];
		if (atom.kind !== 'char' || atom.char !== '@') {
			result.push(atom);
			continue;
		}
		const found = mentionAt(atoms, i + 1, targets);
		if (!found) {
			result.push(atom);
			continue;
		}
		result.push({ kind: 'mention', attrs: { id: found.target.id, label: found.target.name } });
		i += found.length;
	}
	return result;
}

const wordChar = /[\p{L}\p{N}]/u;

function mentionAt(atoms: Atom[], start: number, targets: CorrectionTarget[]) {
	let following = '';
	for (let i = start; i < atoms.length; i++) {
		const atom = atoms[i];
		if (atom.kind !== 'char') break;
		following += atom.char;
	}
	const lower = following.toLocaleLowerCase('fr');
	let best: { target: CorrectionTarget; length: number } | null = null;
	for (const target of targets) {
		for (const name of [target.name, ...target.aliases]) {
			const wanted = name.toLocaleLowerCase('fr');
			if (!wanted || !lower.startsWith(wanted) || wordChar.test(lower.charAt(wanted.length))) continue;
			const length = [...following.slice(0, wanted.length)].length;
			if (!best || length > best.length) best = { target, length };
		}
	}
	return best;
}

/** Les morceaux remis en contenu ProseMirror : les caractères de même mise en forme réunis. */
function inlineOf(atoms: Atom[]): JSONContent[] {
	const content: JSONContent[] = [];
	for (const atom of atoms) {
		if (atom.kind === 'mention') content.push({ type: mentionType, attrs: atom.attrs });
		else if (atom.kind === 'break') content.push({ type: 'hardBreak' });
		else {
			const last = content.at(-1);
			if (last?.type === 'text' && JSON.stringify(last.marks) === JSON.stringify(atom.marks)) last.text += atom.char;
			else content.push({ type: 'text', text: atom.char, ...(atom.marks && { marks: atom.marks }) });
		}
	}
	return content;
}

/** Le nouveau Passage restreint : son Auteur (le Membre qui corrige) et sa Visibilité. */
export interface NewRestriction {
	authorId: string;
	visibility: Visibility;
}

/**
 * Les blocs `blockIds` du premier niveau, s'ils se suivent hors de tout passage, faits
 * Passage restreint nouveau (le même grain que sur ordinateur : le paragraphe entier) ;
 * `null` sinon.
 */
export function restrictBlocks(
	text: TextDocument,
	blockIds: string[],
	{ authorId, visibility }: NewRestriction
): TextDocument | null {
	const range = consecutiveRange(text, blockIds);
	if (!range) return null;
	const content = text.content ?? [];
	const { first, last } = range;
	const restricted: JSONContent = {
		type: restrictedPassageType,
		attrs: { id: randomParagraphId(), authorId, visibility: visibility.level, memberIds: visibility.memberIds },
		content: content.slice(first, last + 1)
	};
	return { ...text, content: [...content.slice(0, first), restricted, ...content.slice(last + 1)] };
}

/** Les blocs `blockIds` du premier niveau se suivent, hors de tout passage : ils peuvent se restreindre ensemble. */
export function blocksFollow(text: TextDocument, blockIds: string[]) {
	return consecutiveRange(text, blockIds) !== null;
}

function consecutiveRange(text: TextDocument, blockIds: string[]) {
	const content = text.content ?? [];
	const chosen = new Set(blockIds);
	const places = content.flatMap((node, index) => (chosen.has(String(node.attrs?.id)) ? [index] : []));
	if (!places.length || places.length !== chosen.size) return null;
	const [first, last] = [places[0], places.at(-1)!];
	if (last - first + 1 !== places.length) return null;
	if (places.some((index) => content[index].type === restrictedPassageType)) return null;
	return { first, last };
}

/** Lève le passage `passageId` : ses blocs reviennent dans le texte, à sa place. */
export function liftRestriction(text: TextDocument, passageId: string): TextDocument {
	return {
		...text,
		content: (text.content ?? []).flatMap((node) =>
			node.type === restrictedPassageType && node.attrs?.id === passageId ? (node.content ?? []) : [node]
		)
	};
}
