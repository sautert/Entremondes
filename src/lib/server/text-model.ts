import { getSchema } from '@tiptap/core';
import { Node } from '@tiptap/pm/model';
import { renderToHTMLString } from '@tiptap/static-renderer/pm/html-string';
import { emptyText, type TextDocument } from '../text/document.ts';
import { paragraphTypes, randomParagraphId, textExtensions } from '../text/extensions.ts';

// Le modèle de document (spec, module 2) : pur, sans base, utilisé par la porte.

const schema = getSchema(textExtensions);

/** Un identifiant de paragraphe tel que les tire l'éditeur ; tout autre est remplacé. */
const paragraphIdPattern = /^[A-Za-z0-9_-]{22}$/;

/**
 * Valide un texte reçu contre le schéma de l'éditeur et le rend propre : attributs
 * inconnus retirés, et un identifiant aléatoire pour chaque paragraphe qui n'en a pas,
 * en a un mal formé ou en double. Les identifiants valides sont gardés tels quels.
 * `null` si ce n'est pas un texte valide.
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
	(function giveIds(node: { type?: string; attrs?: Record<string, unknown>; content?: unknown[] }) {
		if (node.type && paragraphTypes.includes(node.type)) {
			const id = node.attrs?.id;
			if (typeof id === 'string' && paragraphIdPattern.test(id) && !seen.has(id)) {
				seen.add(id);
			} else {
				let fresh = randomParagraphId();
				while (seen.has(fresh)) fresh = randomParagraphId();
				seen.add(fresh);
				node.attrs = { ...node.attrs, id: fresh };
			}
		}
		for (const child of node.content ?? []) giveIds(child as typeof node);
	})(json);
	return json;
}

/** Un texte vidé : un document sans aucun bloc, que le schéma refuserait. */
function isEmptied(input: unknown) {
	if (typeof input !== 'object' || input === null) return false;
	const { type, content } = input as { type?: unknown; content?: unknown };
	return type === 'doc' && (content === undefined || (Array.isArray(content) && content.length === 0));
}

/** Le HTML d'un texte, rendu côté serveur sans navigateur (`@tiptap/static-renderer`). */
export function renderText(text: TextDocument): string {
	return renderToHTMLString({ extensions: textExtensions, content: text });
}
