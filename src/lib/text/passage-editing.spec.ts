import { getSchema, type JSONContent } from '@tiptap/core';
import { EditorState, TextSelection } from '@tiptap/pm/state';
import { describe, expect, it } from 'vitest';
import { restrictedPassageType, textExtensions } from './extensions.ts';
import { mentionTrigger, passageButtonAction } from './passage-editing.ts';

// L'aide de l'éditeur (spec aide-editeur) : ce que fait le bouton « 🔒 Passage restreint »
// selon le curseur, et comment s'insère le `@` du bouton « @ Mentionner ».

const schema = getSchema(textExtensions);

const p = (text = ''): JSONContent => ({ type: 'paragraph', content: text ? [{ type: 'text', text }] : [] });
const passage = (...content: JSONContent[]): JSONContent => ({
	type: restrictedPassageType,
	attrs: { authorId: 'lea', visibility: 'author_and_gm', memberIds: [] },
	content
});

/** Un état d'éditeur dont la sélection va de `from` à `to` (positions ProseMirror). */
function stateOf(blocks: JSONContent[], from: number, to = from) {
	const doc = schema.nodeFromJSON({ type: 'doc', content: blocks });
	return EditorState.create({ doc, selection: TextSelection.create(doc, from, to) });
}

describe('le bouton « 🔒 Passage restreint »', () => {
	it('sur une ligne remplie, ouvre le passage sur une ligne vide insérée juste en dessous', () => {
		// <p>Bren</p> : le texte de 1 à 5, la fin du paragraphe à 6.
		expect(passageButtonAction(stateOf([p('Bren'), p('Il ferme.')], 5))).toEqual({
			kind: 'open',
			pos: 6,
			insertLine: true
		});
	});

	it('sur une ligne vide, ouvre le passage sur cette ligne', () => {
		// <p>Bren</p> de 0 à 6, puis le paragraphe vide à 6, son intérieur à 7.
		expect(passageButtonAction(stateOf([p('Bren'), p(), p('Il ferme.')], 7))).toEqual({
			kind: 'open',
			pos: 6,
			insertLine: false
		});
	});

	it('est sans effet quand le curseur est dans un passage, qui ne s’imbriquent pas', () => {
		// Le passage à 0, son premier paragraphe à 1, le texte « Secret » de 2 à 8.
		expect(passageButtonAction(stateOf([passage(p('Secret')), p('Il ferme.')], 5))).toBeNull();
		// Même sur une ligne vide du passage.
		expect(passageButtonAction(stateOf([passage(p('Secret'), p())], 10))).toBeNull();
	});

	it('avec des paragraphes sélectionnés, les restreint comme la bulle', () => {
		// « ren » dans <p>Bren</p> jusqu'à « Il » dans le second : les deux blocs entiers, de 0 à 17.
		expect(passageButtonAction(stateOf([p('Bren'), p('Il ferme.'), p('Fin.')], 2, 9))).toEqual({
			kind: 'restrict',
			from: 0,
			to: 17
		});
	});

	it('est sans effet sur une sélection qui touche un passage', () => {
		expect(passageButtonAction(stateOf([p('Bren'), passage(p('Secret'))], 2, 11))).toBeNull();
	});
});

describe('le bouton « @ Mentionner »', () => {
	it('insère `@`, précédé d’une espace si le curseur est collé à un mot', () => {
		// <p>On croise</p> : le texte de 1 à 10.
		expect(mentionTrigger(stateOf([p('On croise')], 10))).toBe(' @');
		expect(mentionTrigger(stateOf([p('On croise ')], 11))).toBe('@');
		expect(mentionTrigger(stateOf([p('On croise')], 1))).toBe('@');
		expect(mentionTrigger(stateOf([p()], 1))).toBe('@');
	});
});
