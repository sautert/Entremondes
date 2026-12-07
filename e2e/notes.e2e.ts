import { expect, test, type Page } from '@playwright/test';

async function signInAs(page: Page, name: string) {
	await page.goto('/connexion');
	await page.getByRole('button', { name }).click();
	await expect(page.getByRole('heading', { name: 'Mes Mondes' })).toBeVisible();
}

async function writeNote(page: Page, worldUrl: string, title: string, body: string, visibility = 'tout le Monde') {
	await page.goto(worldUrl);
	await page.getByRole('navigation', { name: 'Ce Monde' }).getByRole('link', { name: 'Notes' }).click();
	await page.getByRole('link', { name: 'Nouvelle Note' }).click();
	await page.getByLabel('Titre').fill(title);
	await page.getByRole('textbox', { name: 'Texte' }).click();
	await page.keyboard.type(body);
	await page.getByRole('radio', { name: visibility, exact: true }).check();
	await page.getByRole('button', { name: 'Créer la Note' }).click();
	await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
	return page.url();
}

test('écrire une Note, la modifier, la retrouver dans la liste par date ; une Note invisible donne une 404', async ({
	page
}) => {
	await signInAs(page, 'Camille');
	await page.getByLabel('Nom du Monde').fill('Les Marches Grises');
	await page.getByRole('button', { name: 'Créer le Monde' }).click();
	const worldUrl = page.url();
	const invite = await page.getByLabel('Invitation').inputValue();
	await signInAs(page, 'Tom');
	await page.goto(invite);
	await page.getByRole('button', { name: 'Entrer dans le Monde' }).click();

	await signInAs(page, 'Léa');
	await page.goto(invite);
	await page.getByRole('button', { name: 'Entrer dans le Monde' }).click();
	const firstUrl = await writeNote(page, worldUrl, 'Séance 1', 'Les héros arrivent au village.');
	expect(firstUrl).toMatch(/\/notes\/[A-Za-z0-9_-]{22}$/);
	await expect(page.getByRole('article')).toContainText('Les héros arrivent au village.');
	await expect(page.getByText('Visible par : tout le Monde')).toBeVisible();

	await page.getByRole('link', { name: 'Modifier' }).click();
	await page.getByLabel('Titre').fill('Séance 1 : le village');
	await page.getByRole('textbox', { name: 'Texte' }).locator('p').last().click();
	await page.keyboard.press('End');
	await page.keyboard.type(' Bren les accueille.');
	await page.getByRole('button', { name: 'Enregistrer' }).click();
	await expect(page).toHaveURL(firstUrl);
	await expect(page.getByRole('heading', { level: 1, name: 'Séance 1 : le village' })).toBeVisible();
	await expect(page.getByRole('article')).toContainText('Les héros arrivent au village. Bren les accueille.');

	const secretUrl = await writeNote(page, worldUrl, 'Secret-7Q2X', 'Mon plan.', 'moi et le MJ');
	await expect(page.getByText('Visible par : moi et le MJ')).toBeVisible();

	await page.getByRole('navigation', { name: 'Ce Monde' }).getByRole('link', { name: 'Notes' }).click();
	await expect(page.getByRole('heading', { level: 1, name: 'Notes (2)' })).toBeVisible();
	await expect(page.getByRole('list', { name: 'Notes' }).getByRole('link')).toHaveText([
		'Secret-7Q2X',
		'Séance 1 : le village'
	]);

	await signInAs(page, 'Tom');
	const response = await page.goto(secretUrl);
	expect(response?.status()).toBe(404);
	await expect(page.getByRole('heading', { name: 'Introuvable' })).toBeVisible();
	await page.goto(`${worldUrl}/notes`);
	await expect(page.getByRole('heading', { level: 1, name: 'Notes (1)' })).toBeVisible();
	await expect(page.getByRole('list', { name: 'Notes' }).getByRole('link')).toHaveText(['Séance 1 : le village']);
	expect(await page.content()).not.toContain('Secret-7Q2X');
});
