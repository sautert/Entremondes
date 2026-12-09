import { describe, expect, it } from 'vitest';
import { applyCorrection, correctionOf, liftRestriction, restrictBlocks } from './correction.ts';
import type { TextDocument } from './document.ts';

// La correction sur téléphone (spec, stories 94 à 96 ; module 8) : le texte en paragraphes
// de texte simple, puis de retour vers le même JSON. Testée directement : la conversion
// se fait hors de la porte, qui ne reçoit que son résultat.

type Inline = { type: string; text?: string; marks?: { type: string }[]; attrs?: Record<string, unknown> };
type Block = { type: string; attrs?: Record<string, unknown>; content?: Inline[] | Block[] };

const ids = {
	a: 'AAAAAAAAAAAAAAAAAAAAAA',
	b: 'BBBBBBBBBBBBBBBBBBBBBB',
	c: 'CCCCCCCCCCCCCCCCCCCCCC',
	passage: 'PPPPPPPPPPPPPPPPPPPPPP'
};

function p(id: string, ...parts: (string | Inline)[]): Block {
	return {
		type: 'paragraph',
		attrs: { id },
		content: parts.map((part) => (typeof part === 'string' ? { type: 'text', text: part } : part))
	};
}

function bold(text: string): Inline {
	return { type: 'text', text, marks: [{ type: 'bold' }] };
}

function mention(id: string | null, label: string): Inline {
	return { type: 'mention', attrs: { id, label } };
}

function doc(...blocks: Block[]): TextDocument {
	return { type: 'doc', content: blocks };
}

function passage(...blocks: Block[]): Block {
	return {
		type: 'restrictedPassage',
		attrs: { id: ids.passage, authorId: 'lea', visibility: 'author_and_gm', memberIds: [] },
		content: blocks
	};
}

/** Les lignes à corriger, telles que le Membre les lit : identifiant → texte simple. */
function lines(text: TextDocument) {
	return Object.fromEntries(
		correctionOf(text)
			.flatMap((item) => (item.type === 'passage' ? item.blocks : [item]))
			.flatMap((b) => b.lines.map((l) => [l.id, l.text]))
	);
}

const targets = [
	{ id: 'bren', name: 'Bren', aliases: ['le Forgeron'] },
	{ id: 'bren-rouge', name: 'Bren le Rouge', aliases: [] },
	{ id: 'alia', name: 'Alia', aliases: [] }
];

describe('ouvrir un texte pour le corriger', () => {
	it('chaque paragraphe en texte simple, sous son identifiant, les Mentions écrites `@Nom`', () => {
		const text = doc(
			p(ids.a, 'Forgeron ', bold('du village'), ', ami de ', mention('alia', 'Alia'), '.'),
			passage(p(ids.b, 'Il ment.'))
		);

		expect(lines(text)).toEqual({ [ids.a]: 'Forgeron du village, ami de @Alia.', [ids.b]: 'Il ment.' });
		expect(correctionOf(text).map((item) => item.type)).toEqual(['block', 'passage']);
	});
});

describe('enregistrer une correction', () => {
	it('sans changement, le texte revient tel quel : identifiants, mise en forme et Mentions', () => {
		const text = doc(
			p(ids.a, 'Forgeron ', bold('du village'), ', ami de ', mention('alia', 'Alia'), '.'),
			passage(p(ids.b, 'Il ment.'))
		);

		expect(applyCorrection(text, lines(text), targets)).toEqual(text);
	});

	it("une ligne corrigée garde son identifiant, et la mise en forme et les Mentions de ce qui n'a pas bougé", () => {
		const text = doc(
			p(ids.a, 'Forgeron ', bold('du vilage'), ', ami de ', mention('alia', 'Alia'), '.'),
			p(ids.b, 'Inchangé.')
		);

		const corrected = applyCorrection(
			text,
			{ [ids.a]: 'Forgeron du village, ami de @Alia.', [ids.b]: 'Inchangé.' },
			[]
		);

		expect(corrected).toEqual(
			doc(p(ids.a, 'Forgeron ', bold('du village'), ', ami de ', mention('alia', 'Alia'), '.'), p(ids.b, 'Inchangé.'))
		);
	});
});

describe('vider et couper une ligne', () => {
	it('un paragraphe vidé disparaît, et un passage dont tout est vidé aussi ; un paragraphe déjà vide reste', () => {
		const text = doc(
			p(ids.a, 'Gardé.'),
			p(ids.c),
			p(ids.b, 'Effacé.'),
			passage(p(ids.passage.replace(/P/g, 'Q'), 'Effacé aussi.'))
		);

		const corrected = applyCorrection(
			text,
			{ ...lines(text), [ids.b]: '  ', [ids.passage.replace(/P/g, 'Q')]: '' },
			[]
		);

		expect(corrected).toEqual(doc(p(ids.a, 'Gardé.'), p(ids.c)));
	});

	it('un retour à la ligne devient un saut de ligne dans le même paragraphe', () => {
		const text = doc(p(ids.a, 'Un.'));

		expect(applyCorrection(text, { [ids.a]: 'Un.\nDeux.' }, [])).toEqual(
			doc(p(ids.a, 'Un.', { type: 'hardBreak' }, 'Deux.'))
		);
		expect(lines(doc(p(ids.a, 'Un.', { type: 'hardBreak' }, 'Deux.')))).toEqual({ [ids.a]: 'Un.\nDeux.' });
	});
});

describe('les Mentions écrites `@Nom`', () => {
	it("deviennent des Mentions des Fiches visées, par nom ou par Alias, sans tenir compte des majuscules ; le nom le plus long l'emporte", () => {
		const text = doc(p(ids.a, 'Vu.'));

		const corrected = applyCorrection(text, { [ids.a]: 'Vu @bren le rouge, @Le Forgeron et @Bren.' }, targets);

		expect(corrected).toEqual(
			doc(
				p(
					ids.a,
					'Vu ',
					mention('bren-rouge', 'Bren le Rouge'),
					', ',
					mention('bren', 'Bren'),
					' et ',
					mention('bren', 'Bren'),
					'.'
				)
			)
		);
	});

	it("un `@` qui ne désigne aucune Fiche visée reste du texte, comme un nom coupé au milieu d'un mot", () => {
		const text = doc(p(ids.a, 'Vu.'));

		const corrected = applyCorrection(text, { [ids.a]: 'Vu @Secret et @Brenna, écrire à a@b.' }, targets);

		expect(corrected).toEqual(doc(p(ids.a, 'Vu @Secret et @Brenna, écrire à a@b.')));
	});

	it('une Mention reçue sans lien (Fiche que le lecteur ne voit pas) reste une Mention, même réécrite', () => {
		const text = doc(p(ids.a, 'Vu ', mention(null, 'Masque'), '.'));

		expect(applyCorrection(text, { [ids.a]: 'Vu @Masque hier.' }, [])).toEqual(
			doc(p(ids.a, 'Vu ', mention(null, 'Masque'), ' hier.'))
		);
		expect(applyCorrection(text, { [ids.a]: 'Hier, vu @Masque' }, [])).toEqual(
			doc(p(ids.a, 'Hier, vu ', mention(null, 'Masque')))
		);
	});

	it("un `@Nom` réécrit vise d'abord la Fiche visible de ce nom, pas une Mention sans lien du même nom figé", () => {
		const text = doc(p(ids.a, 'Vu ', mention(null, 'Bren'), '.'));

		expect(applyCorrection(text, { [ids.a]: 'Hier, vu @Bren' }, targets)).toEqual(
			doc(p(ids.a, 'Hier, vu ', mention('bren', 'Bren')))
		);
	});
});

describe('restreindre des paragraphes qui se suivent', () => {
	const leaAndGm = { level: 'chosen_members' as const, memberIds: ['lea'] };

	it('en fait un Passage restreint nouveau, de cet Auteur, avec ses propres identifiants', () => {
		const text = doc(p(ids.a, 'Un.'), p(ids.b, 'Deux.'), p(ids.c, 'Trois.'));

		const restricted = restrictBlocks(text, [ids.c, ids.b], { authorId: 'tom', visibility: leaAndGm });

		expect(restricted?.content?.map((node) => node.type)).toEqual(['paragraph', 'restrictedPassage']);
		const [, added] = restricted!.content!;
		expect(added.attrs).toEqual({
			id: expect.stringMatching(/^[A-Za-z0-9_-]{22}$/),
			authorId: 'tom',
			visibility: 'chosen_members',
			memberIds: ['lea']
		});
		expect(added.content).toEqual([p(ids.b, 'Deux.'), p(ids.c, 'Trois.')]);
	});

	it('refuse des paragraphes qui ne se suivent pas, ou pris dans un passage', () => {
		const text = doc(p(ids.a, 'Un.'), p(ids.b, 'Deux.'), passage(p(ids.c, 'Trois.')));
		const passage1 = { authorId: 'tom', visibility: leaAndGm };

		expect(restrictBlocks(text, [ids.a, ids.passage], passage1)).toBeNull();
		expect(
			restrictBlocks(doc(p(ids.a, 'Un.'), p(ids.b, 'Deux.'), p(ids.c, 'Trois.')), [ids.a, ids.c], passage1)
		).toBeNull();
		expect(restrictBlocks(text, [], passage1)).toBeNull();
	});

	it("s'annule : les paragraphes reviennent dans le texte, à leur place", () => {
		const text = doc(p(ids.a, 'Un.'), p(ids.b, 'Deux.'), p(ids.c, 'Trois.'));
		const restricted = restrictBlocks(text, [ids.b], { authorId: 'tom', visibility: leaAndGm })!;

		expect(liftRestriction(restricted, String(restricted.content![1].attrs!.id))).toEqual(text);
	});
});
