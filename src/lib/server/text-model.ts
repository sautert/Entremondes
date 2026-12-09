import { getSchema } from '@tiptap/core';
import { Node } from '@tiptap/pm/model';
import { renderToHTMLString } from '@tiptap/static-renderer/pm/html-string';
import { emptyText, type TextDocument } from '../text/document.ts';
import {
	blocksWithParagraphId,
	paragraphIdPattern,
	randomParagraphId,
	mentionType,
	restrictedPassageType,
	textExtensions
} from '../text/extensions.ts';
import type { Visibility } from '../visibility.ts';

// Le modèle de document (spec, module 2) : pur, sans base, utilisé par la porte.

const schema = getSchema(textExtensions);

/** Un nœud du JSON ProseMirror. */
interface JsonNode {
	type?: string;
	attrs?: Record<string, unknown>;
	content?: JsonNode[];
	text?: string;
}

/** Un Passage restreint, tel que le texte le garde. */
export interface Passage {
	id: string;
	authorId: string;
	visibility: Visibility;
}

/**
 * Valide un texte reçu contre le schéma de l'éditeur et le rend propre : attributs
 * inconnus retirés, et un identifiant aléatoire pour chaque paragraphe (et chaque passage)
 * qui n'en a pas, en a un mal formé ou en double. Les identifiants valides sont gardés
 * tels quels. `null` si ce n'est pas un texte valide.
 */
export function normalizeText(input: unknown): TextDocument | null {
	let doc: Node;
	try {
		doc = Node.fromJSON(schema, isEmptied(input) ? emptyText() : input);
		doc.check();
	} catch {
		return null;
	}
	if (doc.type.name !== 'doc') return null;

	const json = doc.toJSON() as TextDocument;
	const seen = new Set<string>();
	(function giveIds(node: JsonNode) {
		if (node.type && (blocksWithParagraphId.includes(node.type) || node.type === restrictedPassageType)) {
			const id = node.attrs?.id;
			if (typeof id === 'string' && paragraphIdPattern.test(id) && !seen.has(id)) {
				seen.add(id);
			} else {
				node.attrs = { ...node.attrs, id: freshId(seen) };
			}
		}
		for (const child of node.content ?? []) giveIds(child);
	})(json);
	return json;
}

/** Un identifiant aléatoire qui n'est pas dans `taken`, et qu'on y ajoute. */
function freshId(taken: Set<string>) {
	let fresh = randomParagraphId();
	while (taken.has(fresh)) fresh = randomParagraphId();
	taken.add(fresh);
	return fresh;
}

/** Un texte vidé : un document sans aucun bloc, que le schéma refuserait. */
function isEmptied(input: unknown) {
	if (typeof input !== 'object' || input === null) return false;
	const { type, content } = input as { type?: unknown; content?: unknown };
	return type === 'doc' && (content === undefined || (Array.isArray(content) && content.length === 0));
}

function isPassage(node: JsonNode) {
	return node.type === restrictedPassageType;
}

/** Le passage tel que le nœud le porte (l'Auteur peut manquer sur un passage envoyé). */
function passageOf(node: JsonNode): {
	id: string;
	authorId: unknown;
	visibility: { level: unknown; memberIds: unknown };
} {
	const attrs = node.attrs ?? {};
	return {
		id: attrs.id as string,
		authorId: attrs.authorId,
		visibility: { level: attrs.visibility, memberIds: attrs.memberIds }
	};
}

/** Les Passages restreints d'un texte gardé, dans l'ordre. */
export function passagesOf(text: TextDocument): Passage[] {
	return ((text.content ?? []) as JsonNode[]).filter(isPassage).map((node) => passageOf(node) as Passage);
}

function passageNode(node: JsonNode, { id, authorId, visibility }: Passage): JsonNode {
	return {
		...node,
		attrs: { id, authorId, visibility: visibility.level, memberIds: visibility.memberIds }
	};
}

/** L'identifiant d'un bloc ou d'un passage ; une Mention porte celui d'une Fiche, qui n'en est pas un. */
function blockIdOf(node: JsonNode): string | undefined {
	const id = node.attrs?.id;
	return typeof id === 'string' && !isMention(node) ? id : undefined;
}

/** Tout identifiant de bloc ou de passage d'un nœud et de ses descendants. */
function idsIn(node: JsonNode, into = new Set<string>()) {
	const id = blockIdOf(node);
	if (id) into.add(id);
	for (const child of node.content ?? []) idsIn(child, into);
	return into;
}

/**
 * Le texte tel qu'un lecteur le reçoit : tout passage qu'il ne voit pas est retiré, sans
 * rien laisser à sa place (ADR 0004). Un texte dont il ne voit rien est un texte vide.
 */
export function filterText(text: TextDocument, sees: (passage: Passage) => boolean): TextDocument {
	const content = ((text.content ?? []) as JsonNode[]).filter(
		(node) => !isPassage(node) || sees(passageOf(node) as Passage)
	);
	return content.length ? { ...text, content } : emptyText();
}

/** Ce que le lecteur envoie pour un passage, avant que la porte ne le vérifie. */
export interface SubmittedPassage {
	/** Un passage déjà gardé et que le lecteur voit, ou `null` pour un passage nouveau. */
	stored: Passage | null;
	visibility: { level: unknown; memberIds: unknown };
}

export type MergeResult = { text: TextDocument } | { problem: 'invalid-passage' };

/**
 * Le texte à garder quand un lecteur enregistre `submitted` (déjà normalisé) sur le texte
 * gardé `stored`, dont il ne voit que ce que `sees` laisse passer.
 *
 * - Chaque passage envoyé est vérifié par `check`, qui rend sa Visibilité gardée, ou
 *   `null` pour un passage invalide. Un passage connu et visible garde son identifiant et
 *   son Auteur ; un passage nouveau reçoit `newAuthorId`, sauf si `formerAuthorOf` lui en
 *   connaît un (un passage d'une Version restaurée, retiré depuis). Un passage envoyé avec
 *   l'identifiant d'un passage caché est un passage nouveau : le refuser trahirait que
 *   le passage caché existe, et le prendre pour lui toucherait à ce que le lecteur ne voit pas.
 * - Les passages cachés sont réinjectés selon l'ancrage de l'ADR 0004 : après le bloc qui
 *   les précédait, sinon après le plus proche bloc antérieur qui existe encore, sinon en
 *   tête ; des passages consécutifs gardent leur ordre.
 */
export function mergeSubmittedText(
	stored: TextDocument,
	submitted: TextDocument,
	sees: (passage: Passage) => boolean,
	newAuthorId: string,
	check: (passage: SubmittedPassage, authorId: string) => Visibility | null,
	formerAuthorOf: (passageId: string) => string | undefined = () => undefined
): MergeResult {
	const storedItems = (stored.content ?? []) as JsonNode[];
	const hidden = (node: JsonNode) => isPassage(node) && !sees(passageOf(node) as Passage);
	const hiddenIds = new Set<string>();
	for (const node of storedItems) if (hidden(node)) idsIn(node, hiddenIds);
	const visiblePassages = new Map(
		storedItems.filter((n) => isPassage(n) && !hidden(n)).map((n) => [n.attrs!.id as string, passageOf(n) as Passage])
	);

	// Les blocs envoyés : aucun identifiant pris à un passage caché ; les passages vérifiés.
	const taken = new Set([...hiddenIds, ...idsIn(submitted)]);
	const items: JsonNode[] = [];
	for (const node of (submitted.content ?? []) as JsonNode[]) {
		if (!isPassage(node)) {
			items.push(withFreshHiddenIds(node, hiddenIds, taken));
			continue;
		}
		const sent = passageOf(node);
		const known = visiblePassages.get(sent.id) ?? null;
		visiblePassages.delete(sent.id);
		const former = known || hiddenIds.has(sent.id) ? undefined : formerAuthorOf(sent.id);
		const authorId = known?.authorId ?? former ?? newAuthorId;
		const visibility = check({ stored: known, visibility: sent.visibility }, authorId);
		if (!visibility) return { problem: 'invalid-passage' };
		const inner = withFreshHiddenIds(node, hiddenIds, taken);
		items.push(passageNode(inner, { id: known ? sent.id : (inner.attrs!.id as string), authorId, visibility }));
	}

	// Un texte vidé par qui ne voit pas tout ne garde que ses passages cachés.
	const hasHidden = storedItems.some(hidden);
	const visibleItems = hasHidden && items.length === 1 && isEmptyParagraph(items[0]) ? [] : items;

	// L'ancrage : chaque bloc envoyé, par ses identifiants (ceux de l'intérieur d'un
	// passage comptent pour le passage), donne sa place.
	const placeOf = new Map<string, number>();
	visibleItems.forEach((node, index) => {
		for (const id of idsIn(node)) placeOf.set(id, index);
	});
	const atHead: JsonNode[] = [];
	const after = new Map<number, JsonNode[]>();
	storedItems.forEach((node, index) => {
		if (!hidden(node)) return;
		let place: number | undefined;
		for (let i = index - 1; i >= 0 && place === undefined; i--) {
			const before = storedItems[i];
			if (hidden(before)) continue;
			// Le bloc lui-même d'abord, puis, pour un passage, ses blocs du dernier au premier.
			const candidates = [before.attrs?.id, ...[...(before.content ?? [])].reverse().map((c) => c.attrs?.id)];
			for (const id of candidates) {
				if (typeof id === 'string' && placeOf.has(id)) {
					place = placeOf.get(id);
					break;
				}
			}
		}
		if (place === undefined) atHead.push(node);
		else after.set(place, [...(after.get(place) ?? []), node]);
	});

	const content = [...atHead, ...visibleItems.flatMap((node, index) => [node, ...(after.get(index) ?? [])])];
	return { text: { ...submitted, content: content.length ? content : emptyText().content } };
}

function isEmptyParagraph(node: JsonNode) {
	return node.type === 'paragraph' && !node.content?.length;
}

/** Le nœud, chaque identifiant pris à un passage caché (le sien compris) remplacé par un neuf. */
function withFreshHiddenIds(node: JsonNode, hiddenIds: Set<string>, taken: Set<string>): JsonNode {
	const id = blockIdOf(node);
	const attrs = id && hiddenIds.has(id) ? { ...node.attrs, id: freshId(taken) } : node.attrs;
	const content = node.content?.map((child) => withFreshHiddenIds(child, hiddenIds, taken));
	return { ...node, ...(attrs && { attrs }), ...(content && { content }) };
}

/** Les Membres (hors MJ) que vise une Visibilité relative à `authorId` ; `null` pour tout le Monde. */
function audience(authorId: string, visibility: Visibility): Set<string> | null {
	if (visibility.level === 'world') return null;
	return new Set([authorId, ...(visibility.level === 'chosen_members' ? visibility.memberIds : [])]);
}

/**
 * Resserre par intersection les passages plus larges que le texte (ADR 0004) : un passage
 * ne garde que les Membres choisis qui voient aussi le texte, son Auteur restant inclus.
 * Rend le texte resserré, ou `null` si aucun passage n'était plus large.
 */
export function narrowPassages(
	text: TextDocument,
	textAuthorId: string,
	textVisibility: Visibility
): TextDocument | null {
	const textAudience = audience(textAuthorId, textVisibility);
	if (!textAudience) return null;
	let narrowed = false;
	const content = ((text.content ?? []) as JsonNode[]).map((node) => {
		if (!isPassage(node)) return node;
		const passage = passageOf(node) as Passage;
		if (passage.visibility.level !== 'chosen_members') return node;
		const memberIds = passage.visibility.memberIds.filter((id) => textAudience.has(id));
		if (memberIds.length === passage.visibility.memberIds.length) return node;
		narrowed = true;
		const visibility: Visibility = memberIds.length
			? { level: 'chosen_members', memberIds }
			: { level: 'author_and_gm', memberIds: [] };
		return passageNode(node, { ...passage, visibility });
	});
	return narrowed ? { ...text, content } : null;
}

/** Un segment du texte : le texte hors passage, ou un passage, avec sa Visibilité. */
export interface Segment {
	/** `null` pour le texte hors passage. */
	passageId: string | null;
	authorId: string;
	visibility: Visibility;
	/** Le texte brut, un bloc par ligne ; une Mention y est son nom figé. */
	plainText: string;
	/** Les Mentions du segment qui visent une Fiche, avec leur nom figé. */
	mentions: { entryId: string; name: string }[];
}

/**
 * Découpe un texte en segments (ADR 0004) : le texte hors passage d'un côté, avec la
 * Visibilité du texte, et chaque passage de l'autre, avec la sienne.
 */
export function segmentsOf(text: TextDocument, textAuthorId: string, textVisibility: Visibility): Segment[] {
	const items = (text.content ?? []) as JsonNode[];
	const contentOf = (blocks: JsonNode[]) => ({
		plainText: blocks.map(plainText).join('\n'),
		mentions: blocks.flatMap(mentionsOf).flatMap(({ id, label }) => (id ? [{ entryId: id, name: label }] : []))
	});
	return [
		{
			passageId: null,
			authorId: textAuthorId,
			visibility: textVisibility,
			...contentOf(items.filter((n) => !isPassage(n)))
		},
		...items.filter(isPassage).map((node) => {
			const { id, authorId, visibility } = passageOf(node) as Passage;
			return { passageId: id, authorId, visibility, ...contentOf(node.content ?? []) };
		})
	];
}

/** Le texte brut d'un bloc : ses textes et ses Mentions (leur nom figé), un bloc enfant par ligne. */
function plainText(node: JsonNode): string {
	if (node.text !== undefined) return node.text;
	if (isMention(node)) return mentionOf(node).label;
	const children = node.content ?? [];
	const inline = children.every((c) => c.text !== undefined || c.type === 'hardBreak' || isMention(c));
	return children.map((c) => (c.type === 'hardBreak' ? '\n' : plainText(c))).join(inline ? '' : '\n');
}

/**
 * Le HTML d'un texte, rendu côté serveur sans navigateur (`@tiptap/static-renderer`) ;
 * `labelOf` donne l'étiquette de chaque passage (« Léa et le MJ »).
 */
export function renderText(text: TextDocument, labelOf: (passage: Passage) => string = () => ''): string {
	const content = ((text.content ?? []) as JsonNode[]).map((node) =>
		isPassage(node) ? { ...node, attrs: { ...node.attrs, label: labelOf(passageOf(node) as Passage) } } : node
	);
	return renderToHTMLString({ extensions: textExtensions, content: { ...text, content } });
}

/** Une Mention, telle que le texte la garde : la Fiche visée (`null` si aucune) et son nom figé. */
export interface MentionAttrs {
	id: string | null;
	label: string;
}

/** Le nœud est-il une Mention ? */
function isMention(node: JsonNode) {
	return node.type === mentionType;
}

/** La Mention telle que le nœud la porte : sans Fiche si son identifiant manque. */
function mentionOf(node: JsonNode): MentionAttrs {
	const { id, label } = node.attrs ?? {};
	return { id: typeof id === 'string' && id ? id : null, label: typeof label === 'string' ? label : '' };
}

/** Le texte, chaque Mention remplacée par ce que `resolve` en fait (ses autres attributs tombent). */
export function mapMentions(
	text: TextDocument,
	resolve: (mention: MentionAttrs) => MentionAttrs & { href?: string }
): TextDocument {
	function map(node: JsonNode): JsonNode {
		if (isMention(node)) return { ...node, attrs: { ...resolve(mentionOf(node)) } };
		return node.content ? { ...node, content: node.content.map(map) } : node;
	}
	return map(text) as TextDocument;
}

/** Les Mentions d'un texte (ou d'un nœud), dans l'ordre. */
export function mentionsOf(node: JsonNode): MentionAttrs[] {
	if (isMention(node)) return [mentionOf(node)];
	return (node.content ?? []).flatMap(mentionsOf);
}

/** Une ligne des différences entre deux textes : un bloc, ajouté, retiré, modifié ou inchangé. */
export interface TextChange {
	change: 'added' | 'removed' | 'changed' | 'same';
	/** Le texte brut du bloc (sa version d'avant s'il est retiré). */
	text: string;
}

/** Les blocs d'un texte, ceux d'un passage pris un à un, avec leur identifiant et leur texte brut. */
function blocksOf(text: TextDocument) {
	return ((text.content ?? []) as JsonNode[])
		.flatMap((node) => (isPassage(node) ? (node.content ?? []) : [node]))
		.map((node, index) => ({ id: blockIdOf(node) ?? `#${index}`, text: plainText(node) }));
}

/**
 * Les différences de `after` par rapport à `before`, bloc par bloc, reconnus par leur
 * identifiant (spec, module 2) : dans l'ordre de `after`, chaque bloc retiré à la place
 * qu'il avait. Rien n'est comparé à l'intérieur d'un bloc (ADR 0002).
 */
export function textChanges(before: TextDocument, after: TextDocument): TextChange[] {
	const old = blocksOf(before);
	const now = blocksOf(after);
	const oldPlace = new Map(old.map((block, index) => [block.id, index]));
	const kept = new Set(now.map((block) => block.id));
	const changes: TextChange[] = [];
	let next = 0;
	const removedUpTo = (end: number) => {
		for (; next < end; next++) if (!kept.has(old[next].id)) changes.push({ change: 'removed', text: old[next].text });
	};
	for (const block of now) {
		const place = oldPlace.get(block.id);
		if (place === undefined) {
			changes.push({ change: 'added', text: block.text });
			continue;
		}
		if (place >= next) {
			removedUpTo(place);
			next = place + 1;
		}
		changes.push({ change: old[place].text === block.text ? 'same' : 'changed', text: block.text });
	}
	removedUpTo(old.length);
	return changes;
}

/** Une valeur en JSON, les clés des objets triées : deux états égaux donnent la même chaîne. */
export function canonicalJson(value: unknown): string {
	return JSON.stringify(value, (_, v) =>
		v && typeof v === 'object' && !Array.isArray(v)
			? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)))
			: v
	);
}
