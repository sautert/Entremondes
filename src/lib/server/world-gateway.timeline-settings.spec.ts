import { describe, expect, it } from 'vitest';
import { createTestBed } from './testing/test-bed.ts';

// Les réglages du MJ pour la Frise (spec Frise, « Réglages du MJ ») : les libellés d'ère et la Date en cours.

/** Un Monde dont Camille est la MJ, avec Léa ; Tom n'en est pas Membre. */
function givenWorld() {
	const bed = createTestBed();
	const worldId = bed.givenWorld(bed.accounts.camille, 'Les Terres Brisées', 'Camille');
	bed.givenMember(worldId, bed.accounts.lea, 'Léa');
	return { ...bed, worldId };
}

const settings = {
	eraLabels: { positive: 'ap. C.', negative: 'av. C.' },
	currentDate: { year: 612, month: 5, day: 12 }
};

describe('les réglages de la Frise', () => {
	it('un Monde neuf n’a ni libellé d’ère ni Date en cours', () => {
		const { gateway, accounts, worldId } = givenWorld();

		expect(gateway.openWorld(accounts.lea, worldId)).toMatchObject({
			eraLabels: { positive: null, negative: null },
			currentDate: null
		});
	});

	it('le MJ règle les libellés d’ère et la Date en cours, que chaque Membre reçoit avec le Monde', () => {
		const { gateway, accounts, worldId } = givenWorld();

		expect(gateway.setTimelineSettings(accounts.camille, worldId, settings)).toEqual({ ok: true });

		expect(gateway.openWorld(accounts.lea, worldId)).toMatchObject({
			eraLabels: { positive: 'ap. C.', negative: 'av. C.' },
			currentDate: { year: 612, month: 5, day: 12, approximate: false }
		});
	});

	it('un libellé vide n’en est pas un ; les espaces autour s’effacent', () => {
		const { gateway, accounts, worldId } = givenWorld();

		gateway.setTimelineSettings(accounts.camille, worldId, {
			eraLabels: { positive: '  ', negative: ' av. C. ' },
			currentDate: null
		});

		expect(gateway.openWorld(accounts.lea, worldId)?.eraLabels).toEqual({ positive: null, negative: 'av. C.' });
	});

	it('la Date en cours a une année, et le mois et le jour facultatifs ; elle peut s’effacer', () => {
		const { gateway, accounts, worldId } = givenWorld();

		gateway.setTimelineSettings(accounts.camille, worldId, {
			...settings,
			currentDate: { year: -3, month: null, day: null }
		});
		expect(gateway.openWorld(accounts.lea, worldId)?.currentDate).toEqual({
			year: -3,
			month: null,
			day: null,
			approximate: false
		});

		gateway.setTimelineSettings(accounts.camille, worldId, { ...settings, currentDate: null });
		expect(gateway.openWorld(accounts.lea, worldId)?.currentDate).toBeNull();
	});

	it('le MJ efface la Date en cours seule, sans toucher aux libellés d’ère ; nul autre ne le peut', () => {
		const { gateway, accounts, worldId } = givenWorld();
		gateway.setTimelineSettings(accounts.camille, worldId, settings);

		expect(gateway.clearCurrentDate(accounts.lea, worldId)).toEqual({ problem: 'not-found' });
		expect(gateway.clearCurrentDate(accounts.tom, worldId)).toEqual({ problem: 'not-found' });
		expect(gateway.openWorld(accounts.lea, worldId)?.currentDate).not.toBeNull();

		expect(gateway.clearCurrentDate(accounts.camille, worldId)).toEqual({ ok: true });
		expect(gateway.openWorld(accounts.lea, worldId)).toMatchObject({
			eraLabels: { positive: 'ap. C.', negative: 'av. C.' },
			currentDate: null
		});
	});

	it('refuse une Date en cours mal formée, comme une Datation, sans rien changer', () => {
		const { gateway, accounts, worldId } = givenWorld();
		gateway.setTimelineSettings(accounts.camille, worldId, settings);
		const set = (currentDate: { year: number; month: number | null; day: number | null }) =>
			gateway.setTimelineSettings(accounts.camille, worldId, {
				eraLabels: { positive: 'AD', negative: 'BC' },
				currentDate
			});

		expect(set({ year: NaN, month: null, day: null })).toEqual({ problem: 'dating-year-invalid' });
		expect(set({ year: 612.5, month: null, day: null })).toEqual({ problem: 'dating-year-invalid' });
		expect(set({ year: 612, month: 13, day: null })).toEqual({ problem: 'dating-month-invalid' });
		expect(set({ year: 612, month: null, day: 3 })).toEqual({ problem: 'dating-day-without-month' });
		expect(set({ year: 612, month: 4, day: 31 })).toEqual({ problem: 'dating-day-invalid' });

		expect(gateway.openWorld(accounts.camille, worldId)).toMatchObject({
			eraLabels: settings.eraLabels,
			currentDate: { year: 612, month: 5, day: 12 }
		});
	});

	it('sont refusés à tout autre que le MJ', () => {
		const { gateway, accounts, worldId } = givenWorld();
		const other = { eraLabels: { positive: 'X', negative: 'Y' }, currentDate: { year: 1, month: null, day: null } };

		expect(gateway.setTimelineSettings(accounts.lea, worldId, other)).toEqual({ problem: 'not-found' });
		expect(gateway.setTimelineSettings(accounts.tom, worldId, other)).toEqual({ problem: 'not-found' });

		expect(gateway.openWorld(accounts.camille, worldId)).toMatchObject({
			eraLabels: { positive: null, negative: null },
			currentDate: null
		});
	});
});
