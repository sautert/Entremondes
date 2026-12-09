import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { expectNoLeak } from './testing/leak.ts';
import { asOpened, createTestBed } from './testing/test-bed.ts';
import type { Account, EntryInput } from './world-gateway.ts';

const emptyDoc = { type: 'doc', content: [{ type: 'paragraph' }] };

/** Une image PNG de cette taille, comme un Membre en enverrait une. */
function picture(width: number, height: number) {
	return sharp({ create: { width, height, channels: 3, background: '#a05a2c' } })
		.png()
		.toBuffer();
}

/** Un Monde dont Camille est le MJ, avec Léa, Tom et Sam, et de quoi y créer des Fiches. */
function givenWorldWithMembers() {
	const bed = createTestBed();
	const { gateway, accounts, givenWorld, givenMember } = bed;
	const worldId = givenWorld(accounts.camille, 'Les Terres Brisées', 'Camille');
	const members = {
		lea: givenMember(worldId, accounts.lea, 'Léa'),
		tom: givenMember(worldId, accounts.tom, 'Tom'),
		sam: givenMember(worldId, accounts.sam, 'Sam')
	};
	const kindId = gateway.openWorld(accounts.camille, worldId)!.kinds[0].id;

	/** Crée une Fiche qui doit être acceptée, et rend son identifiant. */
	function givenEntry(account: Account, name: string, input: Partial<EntryInput> = {}) {
		const created = gateway.createEntry(account, worldId, { name, kindId, aliases: [], text: emptyDoc, ...input });
		if ('problem' in created) throw new Error(created.problem);
		return created.entryId;
	}

	/** Donne à la Fiche une Illustration qui doit être acceptée, et rend son adresse pour ce Membre. */
	async function givenIllustration(account: Account, entryId: string, width = 400, height = 300) {
		const result = await gateway.setIllustration(account, worldId, entryId, await picture(width, height));
		if ('problem' in result) throw new Error(result.problem);
		return gateway.openEntry(account, worldId, entryId)!.illustration!;
	}

	return { ...bed, worldId, members, kindId, givenEntry, givenIllustration };
}

describe('donner une Illustration à une Fiche', () => {
	it("tout Membre qui voit la Fiche voit l'Illustration, réduite en WebP", async () => {
		const { gateway, accounts, worldId, givenEntry, givenIllustration } = givenWorldWithMembers();
		const bren = givenEntry(accounts.lea, 'Bren');

		const illustration = await givenIllustration(accounts.tom, bren, 4000, 3000);

		const shown = gateway.openEntry(accounts.sam, worldId, bren)!.illustration;
		expect(shown).toBe(illustration);
		const served = gateway.openIllustration(accounts.sam, worldId, bren, illustration)!;
		const { format, width, height } = await sharp(served).metadata();
		expect(format).toBe('webp');
		expect(Math.max(width, height)).toBe(1600);
		expect(width / height).toBeCloseTo(4 / 3, 2);
	});
});

describe('une petite image', () => {
	it("n'est pas agrandie", async () => {
		const { gateway, accounts, worldId, givenEntry, givenIllustration } = givenWorldWithMembers();
		const bren = givenEntry(accounts.lea, 'Bren');

		const illustration = await givenIllustration(accounts.lea, bren, 300, 200);

		const { width, height } = await sharp(
			gateway.openIllustration(accounts.lea, worldId, bren, illustration)!
		).metadata();
		expect([width, height]).toEqual([300, 200]);
	});
});

describe("l'Illustration partage la Visibilité de sa Fiche", () => {
	it("seuls ceux qui voient la Fiche voient l'Illustration ; pour les autres, elle est introuvable comme une adresse inexistante", async () => {
		const { gateway, accounts, worldId, members, givenEntry, givenIllustration } = givenWorldWithMembers();
		const secret = givenEntry(accounts.lea, 'Secret-7Q2X', {
			visibility: { level: 'chosen_members', memberIds: [members.tom] }
		});
		const illustration = await givenIllustration(accounts.lea, secret);

		for (const who of ['lea', 'tom', 'camille'] as const) {
			expect(gateway.openEntry(accounts[who], worldId, secret)?.illustration, who).toBe(illustration);
			expect(gateway.openIllustration(accounts[who], worldId, secret, illustration), who).not.toBeNull();
		}
		expectNoLeak(
			[gateway.openEntry(accounts.sam, worldId, secret), gateway.listEntries(accounts.sam, worldId)],
			illustration
		);
		const unseen = gateway.openIllustration(accounts.sam, worldId, secret, illustration);
		expect(unseen).toBeNull();
		expect(unseen).toEqual(gateway.openIllustration(accounts.sam, worldId, 'fiche-qui-n-existe-pas', illustration));
		expect(gateway.openIllustration(accounts.lea, worldId, secret, 'adresse-qui-n-existe-pas')).toBeNull();
	});

	it("qui n'est pas Membre du Monde ne la voit pas", async () => {
		const { gateway, accounts, givenWorld, givenEntry, givenIllustration, worldId } = givenWorldWithMembers();
		const bren = givenEntry(accounts.lea, 'Bren');
		const illustration = await givenIllustration(accounts.lea, bren);
		const elsewhere = givenWorld(accounts.lea, 'Ailleurs');

		expect(gateway.openIllustration(accounts.lea, elsewhere, bren, illustration)).toBeNull();
		expect(gateway.openIllustration(accounts.lea, worldId, bren, illustration)).not.toBeNull();
	});
});

describe("l'adresse d'une Illustration", () => {
	it('change avec une nouvelle Illustration, et l’ancienne adresse ne sert plus', async () => {
		const { gateway, accounts, worldId, givenEntry, givenIllustration } = givenWorldWithMembers();
		const bren = givenEntry(accounts.lea, 'Bren');
		const first = await givenIllustration(accounts.lea, bren, 400, 300);

		const second = await givenIllustration(accounts.tom, bren, 200, 400);

		expect(second).not.toBe(first);
		expect(gateway.openIllustration(accounts.lea, worldId, bren, first)).toBeNull();
		const { width } = await sharp(gateway.openIllustration(accounts.lea, worldId, bren, second)!).metadata();
		expect(width).toBe(200);
	});

	it('change avec la Visibilité de la Fiche, et l’ancienne adresse ne sert plus', async () => {
		const { gateway, accounts, worldId, members, kindId, givenEntry, givenIllustration } = givenWorldWithMembers();
		const bren = givenEntry(accounts.lea, 'Bren');
		const before = await givenIllustration(accounts.lea, bren);

		gateway.saveEntry(
			accounts.lea,
			worldId,
			bren,
			asOpened(
				{
					name: 'Bren',
					kindId,
					aliases: [],
					text: emptyDoc,
					visibility: { level: 'chosen_members', memberIds: [members.tom] }
				},
				gateway.openEntry(accounts.lea, worldId, bren)
			)
		);

		const after = gateway.openEntry(accounts.tom, worldId, bren)!.illustration!;
		expect(after).not.toBe(before);
		expect(gateway.openIllustration(accounts.tom, worldId, bren, before)).toBeNull();
		expect(gateway.openIllustration(accounts.tom, worldId, bren, after)).not.toBeNull();
	});

	it('change encore quand la Fiche revient à une Visibilité d’avant', async () => {
		const { gateway, accounts, worldId, kindId, givenEntry, givenIllustration } = givenWorldWithMembers();
		const bren = givenEntry(accounts.lea, 'Bren');
		const first = await givenIllustration(accounts.lea, bren);
		const input = { name: 'Bren', kindId, aliases: [], text: emptyDoc };

		gateway.saveEntry(
			accounts.lea,
			worldId,
			bren,
			asOpened(
				{ ...input, visibility: { level: 'author_and_gm', memberIds: [] } },
				gateway.openEntry(accounts.lea, worldId, bren)
			)
		);
		gateway.saveEntry(
			accounts.lea,
			worldId,
			bren,
			asOpened(
				{ ...input, visibility: { level: 'world', memberIds: [] } },
				gateway.openEntry(accounts.lea, worldId, bren)
			)
		);

		const again = gateway.openEntry(accounts.tom, worldId, bren)!.illustration!;
		expect(again).not.toBe(first);
		expect(gateway.openIllustration(accounts.tom, worldId, bren, first)).toBeNull();
		expect(gateway.openIllustration(accounts.tom, worldId, bren, again)).not.toBeNull();
	});

	it("reste la même quand on enregistre la Fiche sans toucher à l'Illustration ni à la Visibilité", async () => {
		const { gateway, accounts, worldId, kindId, givenEntry, givenIllustration } = givenWorldWithMembers();
		const bren = givenEntry(accounts.lea, 'Bren');
		const illustration = await givenIllustration(accounts.lea, bren);

		gateway.saveEntry(
			accounts.tom,
			worldId,
			bren,
			asOpened(
				{ name: 'Bren le Forgeron', kindId, aliases: ['le Forgeron'], text: emptyDoc },
				gateway.openEntry(accounts.tom, worldId, bren)
			)
		);

		expect(gateway.openEntry(accounts.lea, worldId, bren)!.illustration).toBe(illustration);
		expect(gateway.openIllustration(accounts.lea, worldId, bren, illustration)).not.toBeNull();
	});
});

describe("retirer l'Illustration", () => {
	it("la Fiche n'en a plus, et son ancienne adresse ne sert plus", async () => {
		const { gateway, accounts, worldId, givenEntry, givenIllustration } = givenWorldWithMembers();
		const bren = givenEntry(accounts.lea, 'Bren');
		const illustration = await givenIllustration(accounts.lea, bren);

		expect(gateway.removeIllustration(accounts.tom, worldId, bren)).toHaveProperty('revisionId');

		expect(gateway.openEntry(accounts.lea, worldId, bren)!.illustration).toBeNull();
		expect(gateway.openIllustration(accounts.lea, worldId, bren, illustration)).toBeNull();
	});
});

describe('changer l’Illustration d’une Fiche invisible', () => {
	it("reçoit la même réponse « introuvable » qu'une Fiche inexistante, même avec une image illisible, et ne change rien", async () => {
		const { gateway, accounts, worldId, givenEntry, givenIllustration } = givenWorldWithMembers();
		const secret = givenEntry(accounts.lea, 'Secret', { visibility: { level: 'author_and_gm', memberIds: [] } });
		const illustration = await givenIllustration(accounts.lea, secret);

		for (const upload of [await picture(100, 100), new TextEncoder().encode('pas une image')]) {
			const onInvisible = await gateway.setIllustration(accounts.tom, worldId, secret, upload);
			expect(onInvisible).toEqual({ problem: 'not-found' });
			expect(onInvisible).toEqual(
				await gateway.setIllustration(accounts.tom, worldId, 'fiche-qui-n-existe-pas', upload)
			);
		}
		expect(gateway.removeIllustration(accounts.tom, worldId, secret)).toEqual({ problem: 'not-found' });
		expect(gateway.removeIllustration(accounts.tom, worldId, secret)).toEqual(
			gateway.removeIllustration(accounts.tom, worldId, 'fiche-qui-n-existe-pas')
		);
		expect(gateway.openEntry(accounts.lea, worldId, secret)!.illustration).toBe(illustration);
	});
});

describe('envoyer autre chose qu’une image', () => {
	it("est refusé, et l'Illustration ne change pas", async () => {
		const { gateway, accounts, worldId, givenEntry, givenIllustration } = givenWorldWithMembers();
		const bren = givenEntry(accounts.lea, 'Bren');
		const illustration = await givenIllustration(accounts.lea, bren);

		for (const upload of [new TextEncoder().encode('pas une image'), new Uint8Array()]) {
			expect(await gateway.setIllustration(accounts.lea, worldId, bren, upload)).toEqual({
				problem: 'invalid-illustration'
			});
		}
		expect(gateway.openEntry(accounts.lea, worldId, bren)!.illustration).toBe(illustration);
	});
});
