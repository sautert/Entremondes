import type { JSONContent } from '@tiptap/core';

/** Le texte d'une Fiche ou d'une Note : un document ProseMirror en JSON (Tiptap). */
export type TextDocument = JSONContent & { type: 'doc' };

/** Un texte vide. */
export function emptyText(): TextDocument {
	return { type: 'doc', content: [{ type: 'paragraph' }] };
}
