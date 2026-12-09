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
	await page.getByLabel('Type', { exact: true }).selectOption('Séance');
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

test("une Note a un Type : choisi à sa création, changé pour un nouveau Type, proposé par l'adresse", async ({ page }) => {
	await signInAs(page, 'Camille');
	await page.getByLabel('Nom du Monde').fill('Les Rives Pâles');
	await page.getByRole('button', { name: 'Créer le Monde' }).click();
	const worldUrl = page.url();

	// Sans Type proposé, le champ est vide et doit être choisi.
	await page.goto(`${worldUrl}/notes/nouvelle`);
	const kind = page.getByLabel('Type', { exact: true });
	await expect(kind).toHaveValue('');
	await expect(kind.locator('option')).toHaveText([
		'Choisir un Type',
		'Séance',
		'Théorie',
		'Réflexion perso',
		'Autre',
		'Nouveau Type…'
	]);
	await page.getByLabel('Titre').fill('Qui est le Corbeau ?');
	await page.getByRole('button', { name: 'Créer la Note' }).click();
	await expect(page).toHaveURL(`${worldUrl}/notes/nouvelle`);

	await kind.selectOption('Théorie');
	await page.getByRole('textbox', { name: 'Texte' }).click();
	await page.keyboard.type('Sans doute Bren.');
	await page.getByRole('button', { name: 'Créer la Note' }).click();
	await expect(page.getByRole('heading', { level: 1, name: 'Qui est le Corbeau ?' })).toBeVisible();
	await expect(page.locator('main header')).toContainText('Théorie');
	const noteUrl = page.url();

	// Modifier : un nouveau Type de Note, ajouté depuis le formulaire.
	await page.getByRole('link', { name: 'Modifier' }).click();
	await expect(page.getByLabel('Type', { exact: true }).locator('option:checked')).toHaveText('Théorie');
	await page.getByLabel('Type', { exact: true }).selectOption('Nouveau Type…');
	await page.getByLabel('Nom du nouveau Type').fill('Rêve');
	await page.getByRole('button', { name: 'Enregistrer' }).click();
	await expect(page).toHaveURL(noteUrl);
	await expect(page.locator('main header')).toContainText('Rêve');

	// L'adresse propose un Type (celui du filtre de la page Notes).
	await page.getByRole('link', { name: 'Modifier' }).click();
	const reve = await page.getByLabel('Type', { exact: true }).locator('option', { hasText: 'Rêve' }).getAttribute('value');
	await page.goto(`${worldUrl}/notes/nouvelle?type=${reve}`);
	await expect(page.getByLabel('Type', { exact: true }).locator('option:checked')).toHaveText('Rêve');

	// Les Types de Fiche ne connaissent pas les Types de Note.
	await page.goto(`${worldUrl}/fiches/nouvelle`);
	await expect(page.getByLabel('Type', { exact: true }).locator('option', { hasText: 'Rêve' })).toHaveCount(0);
});
