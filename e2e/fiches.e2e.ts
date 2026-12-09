import { expect, test, type Page } from '@playwright/test';

async function signInAndCreateWorld(page: Page, who: string, world: string) {
	await page.goto('/connexion');
	await page.getByRole('button', { name: who }).click();
	await page.getByLabel('Nom du Monde').fill(world);
	await page.getByRole('button', { name: 'Créer le Monde' }).click();
	await expect(page.getByRole('heading', { level: 1, name: world })).toBeVisible();
}

test('créer une Fiche, la modifier avec un nouveau Type, et la retrouver dans la liste filtrée', async ({ page }) => {
	await signInAndCreateWorld(page, 'Camille', 'La Vallée des Forges');
	await page.getByRole('navigation', { name: 'Ce Monde' }).getByRole('link', { name: 'Fiches' }).click();
	await page.getByRole('link', { name: 'Nouvelle Fiche' }).click();

	await page.getByLabel('Nom', { exact: true }).fill('Bren');
	await page.getByLabel('Type', { exact: true }).selectOption('Personnage');
	await page.getByRole('button', { name: 'Ajouter un Alias' }).click();
	await expect(page.getByLabel('Alias 1')).toBeFocused();
	await page.keyboard.type('le Forgeron');
	await page.getByRole('button', { name: 'Ajouter un Alias' }).click();
	await page.keyboard.type('le Vieux');
	const editor = page.getByRole('textbox', { name: 'Texte' });
	await editor.click();
	await page.keyboard.type('Forgeron du village.');
	await page.keyboard.press('Enter');
	await page.getByRole('button', { name: 'Gras' }).click();
	await page.keyboard.type('Ne parle jamais de la guerre.');
	await page.getByRole('button', { name: 'Créer la Fiche' }).click();

	await expect(page.getByRole('heading', { level: 1, name: 'Bren' })).toBeVisible();
	expect(page.url()).toMatch(/\/fiches\/[A-Za-z0-9_-]{22}$/);
	const entryUrl = page.url();
	await expect(page.getByRole('list', { name: 'Alias' }).getByRole('listitem')).toHaveText(['le Forgeron', 'le Vieux']);
	await expect(page.getByRole('article').locator('p')).toHaveCount(2);
	await expect(page.getByRole('article').locator('strong')).toHaveText('Ne parle jamais de la guerre.');
	const paragraphIds = await page
		.getByRole('article')
		.locator('p')
		.evaluateAll((ps) => ps.map((p) => p.dataset.id));

	// Modifier : un nouveau Type, un Alias retiré, un paragraphe ajouté.
	await page.getByRole('link', { name: 'Modifier' }).click();
	await page.getByLabel('Type', { exact: true }).selectOption('Nouveau Type…');
	await page.getByLabel('Nom du nouveau Type').fill('Artisan');
	await page.getByRole('button', { name: "Retirer l'Alias le Vieux" }).click();
	await page.getByRole('textbox', { name: 'Texte' }).locator('p').last().click();
	await page.keyboard.press('End');
	await page.keyboard.press('Enter');
	await page.keyboard.type('Il a une fille.');
	await page.getByRole('button', { name: 'Enregistrer' }).click();

	await expect(page).toHaveURL(entryUrl);
	await expect(page.getByRole('link', { name: 'Artisan' })).toBeVisible();
	await expect(page.getByRole('list', { name: 'Alias' }).getByRole('listitem')).toHaveText(['le Forgeron']);
	await expect(page.getByRole('article')).toContainText('Il a une fille.');
	const idsAfter = await page
		.getByRole('article')
		.locator('p')
		.evaluateAll((ps) => ps.map((p) => p.dataset.id));
	expect(idsAfter.slice(0, 2)).toEqual(paragraphIds);
	expect(idsAfter).toHaveLength(3);

	// Une autre Fiche, puis la liste filtrée par Type.
	await page.getByRole('navigation', { name: 'Ce Monde' }).getByRole('link', { name: 'Fiches' }).click();
	await page.getByRole('link', { name: 'Nouvelle Fiche' }).click();
	await page.getByLabel('Nom', { exact: true }).fill('Aube-sur-Lys');
	await page.getByLabel('Type', { exact: true }).selectOption('Lieu');
	await page.getByRole('button', { name: 'Créer la Fiche' }).click();
	await expect(page.getByRole('heading', { level: 1, name: 'Aube-sur-Lys' })).toBeVisible();

	await page.getByRole('navigation', { name: 'Ce Monde' }).getByRole('link', { name: 'Fiches' }).click();
	const entries = page.getByRole('list', { name: 'Fiches' }).getByRole('link');
	await expect(entries).toHaveText(['Aube-sur-Lys', 'Bren']);
	await expect(page.getByLabel('Type').locator('option')).toContainText([
		'Tous les Types (2)',
		'Personnage (0)',
		'Lieu (1)'
	]);
	await page.getByLabel('Type').selectOption({ label: 'Artisan (1)' });
	await expect(page.getByRole('heading', { level: 1, name: 'Fiches : Artisan' })).toBeVisible();
	await expect(entries).toHaveText(['Bren']);
});

test("une adresse de Fiche inexistante, ou d'un Monde dont on n'est pas Membre, donne une 404", async ({ page }) => {
	await signInAndCreateWorld(page, 'Léa', "L'Archipel de Léa");
	const worldUrl = page.url();
	const missing = await page.goto(`${worldUrl}/fiches/AAAAAAAAAAAAAAAAAAAAAA`);
	expect(missing?.status()).toBe(404);
	await expect(page.getByRole('heading', { name: 'Introuvable' })).toBeVisible();

	await page.goto(`${worldUrl}/fiches/nouvelle`);
	await page.getByLabel('Nom', { exact: true }).fill('Secret-7Q2X');
	await page.getByLabel('Type', { exact: true }).selectOption('Objet');
	await page.getByRole('button', { name: 'Créer la Fiche' }).click();
	await expect(page.getByRole('heading', { level: 1, name: 'Secret-7Q2X' })).toBeVisible();
	const entryUrl = page.url();

	await page.goto('/connexion');
	await page.getByRole('button', { name: 'Tom' }).click();
	const response = await page.goto(entryUrl);
	expect(response?.status()).toBe(404);
	await expect(page.getByText('Secret-7Q2X')).toHaveCount(0);
});
