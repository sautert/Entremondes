import { mergeAttributes, Node } from '@tiptap/core';
import UniqueID from '@tiptap/extension-unique-id';
import Mention from '@tiptap/extension-mention';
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

/** Le nom du nœud « Passage restreint » dans le JSON ProseMirror. */
export const restrictedPassageType = 'restrictedPassage';

/** La forme d'un identifiant de paragraphe ou de passage tiré par `randomParagraphId`. */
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

/** Le texte : des blocs et des Passages restreints, au premier niveau seulement. */
const TextDocumentNode = Node.create({
	name: 'doc',
	topNode: true,
	content: `(block | ${restrictedPassageType})+`
});

/**
 * Un Passage restreint (ADR 0004) : un ou plusieurs blocs entiers, au premier niveau du
 * texte, avec leur propre Visibilité, relative à l'Auteur du passage. N'étant pas un
 * `block`, il ne peut se trouver ni dans un autre passage, ni dans une liste ou une citation.
 * `label` (« Léa et le MJ ») n'est jamais gardé : le serveur le pose pour le rendu.
 */
export const RestrictedPassage = Node.create({
	name: restrictedPassageType,
	content: 'block+',
	defining: true,
	addAttributes() {
		return {
			authorId: { default: null, rendered: false },
			visibility: { default: 'author_and_gm', rendered: false },
			memberIds: { default: [], rendered: false },
			label: { default: null, rendered: false }
		};
	},
	parseHTML: () => [{ tag: 'section[data-restricted-passage]' }],
	renderHTML({ node, HTMLAttributes }) {
		const attrs = mergeAttributes(HTMLAttributes, { 'data-restricted-passage': '', class: 'restricted-passage' });
		if (!node.attrs.label) return ['section', attrs, 0];
		return [
			'section',
			attrs,
			['p', { class: 'passage-label' }, `🔒 ${node.attrs.label}`],
			['div', { class: 'passage-content' }, 0]
		];
	}
});

/** Le nom du nœud « Mention » dans le JSON ProseMirror. */
export const mentionType = 'mention';

/**
 * Une Mention (`@Bren`) : l'identifiant de la Fiche visée et son nom figé au moment où
 * elle a été écrite (`label`). Elle affiche le nom, sans `@`. `href` n'est jamais gardé :
 * le serveur le pose, pour le rendu, sur une Mention vers une Fiche que le lecteur voit ;
 * sans lui, la Mention est du texte sans lien.
 */
export const EntryMention = Mention.extend({
	addAttributes() {
		return { ...this.parent?.(), href: { default: null, rendered: false } };
	}
}).configure({
	renderText: ({ node }) => node.attrs.label ?? '',
	renderHTML: ({ options, node }) =>
		node.attrs.href
			? [
					'a',
					mergeAttributes(options.HTMLAttributes, { href: node.attrs.href, class: 'mention' }),
					node.attrs.label ?? ''
				]
			: [
					'span',
					mergeAttributes(options.HTMLAttributes, { class: node.attrs.id ? 'mention' : 'mention unlinked' }),
					node.attrs.label ?? ''
				]
});

/**
 * Les extensions Tiptap du texte, communes à l'éditeur (navigateur) et au serveur
 * (validation et rendu) : le schéma est le même des deux côtés.
 * Chaque nouveau paragraphe, et chaque nouveau passage, reçoit un identifiant ; un bloc
 * collé en reçoit un nouveau, pour qu'aucun identifiant ne soit en double.
 */
export const textExtensions = [
	StarterKit.configure({ link: false, document: false }),
	TextDocumentNode,
	RestrictedPassage,
	EntryMention,
	UniqueID.configure({
		types: [...blocksWithParagraphId, restrictedPassageType],
		generateID: randomParagraphId
	})
];
