import { expect, test, type Page } from '@playwright/test';

async function signInAs(page: Page, name: string) {
	await page.goto('/connexion');
	await page.getByRole('button', { name }).click();
	await expect(page.getByRole('heading', { name: 'Mes Mondes' })).toBeVisible();
}

async function createWorld(page: Page, name: string) {
	await page.getByLabel('Nom du Monde').fill(name);
	await page.getByRole('button', { name: 'Créer le Monde' }).click();
	await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
}

test("le MJ partage l'Invitation, une personne y entre sous son Nom de Membre et le change", async ({
	page,
	context
}) => {
	await context.grantPermissions(['clipboard-read', 'clipboard-write']);
	await signInAs(page, 'Camille');
	await createWorld(page, 'La Marche Grise');
	const worldUrl = page.url();

	const inviteField = page.getByLabel('Invitation');
	const invite = await inviteField.inputValue();
	expect(invite).toMatch(/\/invitation\/[A-Za-z0-9_-]{22}$/);
	await page.getByRole('button', { name: 'Copier' }).click();
	await expect(page.getByText('Lien copié')).toBeVisible();
	expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(invite);

	// Léa entre par l'Invitation, son nom de compte prérempli.
	await signInAs(page, 'Léa');
	await page.goto(invite);
	await expect(page.getByRole('heading', { name: 'Rejoindre La Marche Grise' })).toBeVisible();
	const memberName = page.getByLabel('Ton Nom de Membre dans ce Monde');
	await expect(memberName).toHaveValue('Léa');
	await memberName.fill('CAMILLE');
	await page.getByRole('button', { name: 'Entrer dans le Monde' }).click();
	await expect(page.getByRole('alert')).toHaveText('Ce Nom de Membre est déjà pris dans ce Monde.');
	await page.getByLabel('Ton Nom de Membre dans ce Monde').fill('Lili');
	await page.getByRole('button', { name: 'Entrer dans le Monde' }).click();
	await expect(page).toHaveURL(worldUrl);
	await expect(page.getByLabel('Invitation')).toHaveCount(0);

	// Rouvrir l'Invitation mène simplement au Monde.
	await page.goto(invite);
	await expect(page).toHaveURL(worldUrl);

	// La liste des Membres, puis le changement de Nom de Membre.
	await page.getByRole('link', { name: 'Membres' }).click();
	const members = page.getByRole('list', { name: 'Membres' }).getByRole('listitem');
	await expect(members).toHaveCount(2);
	await expect(members.filter({ hasText: 'Lili' })).toContainText('Léa');
	await expect(members.filter({ hasText: 'Camille' })).toContainText('MJ');
	await page.getByLabel('Mon Nom de Membre').fill('Léa la Rousse');
	await page.getByRole('button', { name: 'Changer' }).click();
	await expect(members.filter({ hasText: 'Léa la Rousse' })).toHaveCount(1);
	await expect(page.getByText('Lili')).toHaveCount(0);
});

test("remplacer l'Invitation rend l'ancien lien invalide", async ({ page }) => {
	await signInAs(page, 'Sam');
	await createWorld(page, 'Brume');
	const old = await page.getByLabel('Invitation').inputValue();

	page.once('dialog', (dialog) => dialog.accept());
	await page.getByRole('button', { name: "Remplacer l'Invitation" }).click();
	await expect(page.getByLabel('Invitation')).not.toHaveValue(old);
	const replaced = await page.getByLabel('Invitation').inputValue();

	await signInAs(page, 'Tom');
	const response = await page.goto(old);
	expect(response?.status()).toBe(404);
	await expect(page.getByRole('heading', { name: 'Invitation invalide' })).toBeVisible();
	await expect(page.getByText('Brume')).toHaveCount(0);

	await page.goto(replaced);
	await expect(page.getByRole('heading', { name: 'Rejoindre Brume' })).toBeVisible();
});

test("sans être connecté, l'Invitation passe par la connexion puis y revient", async ({ page }) => {
	await signInAs(page, 'Camille');
	await createWorld(page, 'Aube');
	const invite = await page.getByLabel('Invitation').inputValue();
	await page.context().clearCookies();

	await page.goto(invite);
	await expect(page).toHaveURL(/\/connexion\?/);
	await page.getByRole('button', { name: 'Tom' }).click();
	await expect(page.getByRole('heading', { name: 'Rejoindre Aube' })).toBeVisible();
});
