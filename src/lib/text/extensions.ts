import UniqueID from '@tiptap/extension-unique-id';
import StarterKit from '@tiptap/starter-kit';

/**
 * Les blocs qui portent un identifiant de paragraphe : tout bloc qui peut se trouver au
 * premier niveau d'un texte, et les paragraphes à l'intérieur des listes et citations.
 * L'identifiant sert d'ancre aux Passages restreints (ADR 0004).
 */
export const blocksWithParagraphId = [
	'paragraph',
	'heading',
	'blockquote',
	'bulletList',
	'orderedList',
	'codeBlock',
	'horizontalRule'
];

/** La forme d'un identifiant de paragraphe tiré par `randomParagraphId`. */
export const paragraphIdPattern = /^[A-Za-z0-9_-]{22}$/;

/**
 * Un identifiant de paragraphe aléatoire (128 bits, base64url) : il ne révèle ni ordre ni
 * trous. Tiré par l'API Web Crypto, présente dans le navigateur comme dans Node.
 */
export function randomParagraphId() {
	const bytes = crypto.getRandomValues(new Uint8Array(16));
	return btoa(String.fromCharCode(...bytes))
		.replaceAll('+', '-')
		.replaceAll('/', '_')
		.replace(/=+$/, '');
}

/**
 * Les extensions Tiptap du texte, communes à l'éditeur (navigateur) et au serveur
 * (validation et rendu) : le schéma est le même des deux côtés.
 * Chaque nouveau paragraphe reçoit un identifiant ; un paragraphe collé en reçoit un
 * nouveau, pour qu'aucun identifiant ne soit en double.
 */
export const textExtensions = [
	StarterKit.configure({ link: false }),
	UniqueID.configure({ types: blocksWithParagraphId, generateID: randomParagraphId })
];
