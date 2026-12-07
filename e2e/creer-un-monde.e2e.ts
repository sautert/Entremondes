import { expect, test } from '@playwright/test';

test('se connecter en test, créer un Monde et passer de l\'un à l\'autre', async ({ page }) => {
	await page.goto('/');
	await expect(page).toHaveURL(/\/connexion$/);

	await page.getByRole('button', { name: 'Camille' }).click();
	await expect(page.getByRole('heading', { name: 'Mes Mondes' })).toBeVisible();

	await page.getByLabel('Nom du Monde').fill('Les Terres Brisées');
	await expect(page.getByLabel('Ton Nom de Membre dans ce Monde')).toHaveValue('Camille');
	await page.getByRole('button', { name: 'Créer le Monde' }).click();

	await expect(page.getByRole('heading', { level: 1, name: 'Les Terres Brisées' })).toBeVisible();
	await expect(page.getByText('Tu es le MJ de ce Monde.')).toBeVisible();
	await expect(page.getByRole('listitem').filter({ hasText: 'Personnage' })).toBeVisible();
	const firstWorld = page.url();

	await page.goto('/');
	await page.getByLabel('Nom du Monde').fill('Brume');
	await page.getByRole('button', { name: 'Créer le Monde' }).click();
	await expect(page.getByRole('heading', { level: 1, name: 'Brume' })).toBeVisible();

	await page.getByText('Brume', { exact: true }).first().click();
	await page.getByRole('navigation', { name: 'Mes Mondes' }).getByRole('link', { name: 'Les Terres Brisées' }).click();
	await expect(page).toHaveURL(firstWorld);
	await expect(page.getByRole('heading', { level: 1, name: 'Les Terres Brisées' })).toBeVisible();
});

test("un Monde dont on n'est pas Membre donne une 404", async ({ page }) => {
	await page.goto('/connexion');
	await page.getByRole('button', { name: 'Léa' }).click();
	await page.getByLabel('Nom du Monde').fill('Le Monde de Léa');
	await page.getByRole('button', { name: 'Créer le Monde' }).click();
	await expect(page.getByRole('heading', { level: 1, name: 'Le Monde de Léa' })).toBeVisible();
	const leaWorld = page.url();

	await page.goto('/connexion');
	await page.getByRole('button', { name: 'Tom' }).click();
	const response = await page.goto(leaWorld);

	expect(response?.status()).toBe(404);
	await expect(page.getByRole('heading', { name: 'Introuvable' })).toBeVisible();
	await expect(page.getByText('Le Monde de Léa')).toHaveCount(0);
});
