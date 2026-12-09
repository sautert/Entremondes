import { describe, expect, it } from 'vitest';
import { normalizeText, segmentsOf } from './text-model.ts';

// Les segments ne se voient pas encore à travers la porte (la recherche et les Mentions,
// tickets 09 et 10, s'en serviront) : on teste ici leur découpe.

describe('les segments d’un texte', () => {
	it('le texte hors passage, avec la Visibilité du texte, puis chaque passage, avec la sienne', () => {
		const text = normalizeText({
			type: 'doc',
			content: [
				{ type: 'paragraph', content: [{ type: 'text', text: 'Bren tient la forge.' }] },
				{
					type: 'restrictedPassage',
					attrs: { authorId: 'sam', visibility: 'chosen_members', memberIds: ['lea'] },
					content: [
						{ type: 'paragraph', content: [{ type: 'text', text: 'Il porte la bague.' }] },
						{ type: 'paragraph', content: [{ type: 'text', text: 'Sous son gant.' }] }
					]
				},
				{
					type: 'bulletList',
					content: [{ type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Forge' }] }] }]
				}
			]
		})!;
		const passageId = text.content![1].attrs!.id;

		expect(segmentsOf(text, 'lea', { level: 'world', memberIds: [] })).toEqual([
			{
				passageId: null,
				authorId: 'lea',
				visibility: { level: 'world', memberIds: [] },
				plainText: 'Bren tient la forge.\nForge',
				mentions: []
			},
			{
				passageId,
				authorId: 'sam',
				visibility: { level: 'chosen_members', memberIds: ['lea'] },
				plainText: 'Il porte la bague.\nSous son gant.',
				mentions: []
			}
		]);
	});
});
