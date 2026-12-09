import { expect, test, type Page } from '@playwright/test';

// Les réglages du MJ pour la Frise (spec Frise, « Réglages du MJ ») : libellés d'ère et Date en cours.

const phone = { width: 390, height: 800 };

async function signInAs(page: Page, name: string) {
	await page.goto('/connexion');
	await page.getByRole('button', { name }).click();
	await expect(page.getByRole('heading', { name: 'Mes Mondes' })).toBeVisible();
}

/** Crée une Fiche « Événement », datée d'un instant. */
async function createDatedEntry(page: Page, worldUrl: string, name: string, year: number, month?: string) {
	await page.goto(`${worldUrl}/fiches/nouvelle`);
	await page.getByLabel('Nom', { exact: true }).fill(name);
	await page.getByLabel('Type', { exact: true }).selectOption('Événement');
	await page.getByLabel('Place sur la Frise').selectOption('Un instant');
	const date = page.getByRole('group', { name: 'Date' });
	await date.getByLabel('Année').fill(String(year));
	if (month) await date.getByLabel('Mois').selectOption(month);
	await page.getByRole('button', { name: 'Créer la Fiche' }).click();
	await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
	return page.url();
}

test('le MJ règle les libellés d’ère et la Date en cours ; tous les Membres les voient, lui seul les règle', async ({
	page
}) => {
	await signInAs(page, 'Camille');
	await page.getByLabel('Nom du Monde').fill('Les Chroniques de Valmor');
	await page.getByRole('button', { name: 'Créer le Monde' }).click();
	const worldUrl = page.url();
	const invite = await page.getByLabel('Invitation').inputValue();

	const fondation = await createDatedEntry(page, worldUrl, 'La fondation', -120);
	await createDatedEntry(page, worldUrl, 'Le couronnement', 612, 'mai');
	await createDatedEntry(page, worldUrl, 'La comète', 700);

	await page.goto(`${worldUrl}/frise`);
	const rows = page.getByRole('main').getByRole('region').getByRole('listitem');
	await expect(rows).toHaveText([/^-120\s*La fondation/, /mai 612\s*Le couronnement/, /700\s*La comète/]);

	// Une Date en cours mal formée est refusée, avec ce qui a été tapé.
	await page.getByText('Réglages de la Frise').click();
	const settings = page.locator('details.settings');
	await settings.getByLabel('Années à partir de 0').fill('ap. C.');
	await settings.getByLabel('Années avant 0').fill('av. C.');
	const today = settings.getByRole('group', { name: 'Date en cours' });
	await today.getByLabel('Année').fill('612');
	await today.getByLabel('Mois').selectOption('avril');
	await today.getByLabel('Jour').fill('31');
	await settings.getByRole('button', { name: 'Enregistrer les réglages' }).click();
	await expect(page.getByRole('alert')).toHaveText("Ce jour n'existe pas dans ce mois.");
	await expect(today.getByLabel('Jour')).toHaveValue('31');
	await expect(settings.getByLabel('Années avant 0')).toHaveValue('av. C.');

	await today.getByLabel('Mois').selectOption('mai');
	await today.getByLabel('Jour').fill('12');
	await settings.getByRole('button', { name: 'Enregistrer les réglages' }).click();

	// La Date en cours à son rang, après les faits du même rang ; les années avec leur libellé d'ère.
	await expect(rows).toHaveText([
		/^120 av\. C\.\s*La fondation/,
		/mai 612 ap\. C\.\s*Le couronnement/,
		'Aujourd’hui · 12 mai 612 ap. C.',
		/700 ap\. C\.\s*La comète/
	]);
	await expect(page.getByRole('navigation', { name: 'Siècles' }).getByRole('link')).toHaveText([
		'200 av. C. – 101 av. C.',
		'600 ap. C. – 699 ap. C.',
		'700 ap. C. – 799 ap. C.'
	]);

	// Les libellés d'ère valent sur la page de la Fiche et dans l'aperçu du formulaire.
	await page.goto(fondation);
	await expect(page.getByRole('link', { name: '120 av. C.' })).toBeVisible();
	await page.getByRole('link', { name: 'Modifier' }).click();
	await expect(page.getByTestId('apercu-datation')).toHaveText('120 av. C.');

	// Léa voit la Date en cours et les libellés, mais pas les réglages.
	await signInAs(page, 'Léa');
	await page.goto(invite);
	await page.getByRole('button', { name: 'Entrer dans le Monde' }).click();
	await page.goto(`${worldUrl}/frise`);
	await expect(rows.nth(2)).toHaveText('Aujourd’hui · 12 mai 612 ap. C.');
	await expect(page.getByText('Réglages de la Frise')).toHaveCount(0);

	// Le serveur les lui refuse aussi.
	const refused = await page.request.post(`${worldUrl}/frise?/effacerDate`, {
		headers: { origin: new URL(worldUrl).origin },
		form: {}
	});
	expect(refused.status()).toBe(404);

	// Le MJ efface la Date en cours ; les libellés restent. Sur téléphone, pas de réglages.
	await signInAs(page, 'Camille');
	await page.goto(`${worldUrl}/frise`);
	await page.getByText('Réglages de la Frise').click();
	await page.getByRole('button', { name: 'Effacer la Date en cours' }).click();
	await expect(rows).toHaveText([/^120 av\. C\./, /mai 612 ap\. C\./, /700 ap\. C\./]);

	await page.setViewportSize(phone);
	await page.reload();
	await expect(page.getByText('Réglages de la Frise')).toBeHidden();
});
