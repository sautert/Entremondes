import { expect, test, type Page } from '@playwright/test';

async function signInAs(page: Page, name: string) {
	await page.goto('/connexion');
	await page.getByRole('button', { name }).click();
	await expect(page.getByRole('heading', { name: 'Mes Mondes' })).toBeVisible();
}

async function join(page: Page, invite: string, who: string) {
	await signInAs(page, who);
	await page.goto(invite);
	await page.getByRole('button', { name: 'Entrer dans le Monde' }).click();
}

async function createEntry(page: Page, worldUrl: string, name: string, visibility: string) {
	await page.goto(`${worldUrl}/fiches/nouvelle`);
	await page.getByLabel('Nom', { exact: true }).fill(name);
	await page.getByLabel('Type', { exact: true }).selectOption('Personnage');
	await page.getByRole('radio', { name: visibility, exact: true }).check();
	await page.getByRole('button', { name: 'Créer la Fiche' }).click();
	await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
	return page.url();
}

test("une Fiche « moi et le MJ » : affichée par rapport à l'Auteure, 404 pour les autres, absente de leur liste", async ({
	page
}) => {
	await signInAs(page, 'Camille');
	await page.getByLabel('Nom du Monde').fill('Les Îles Voilées');
	await page.getByRole('button', { name: 'Créer le Monde' }).click();
	const worldUrl = page.url();
	const invite = await page.getByLabel('Invitation').inputValue();
	await join(page, invite, 'Tom');
	await join(page, invite, 'Léa');

	// Par défaut, tout le Monde.
	await page.goto(`${worldUrl}/fiches/nouvelle`);
	await expect(page.getByRole('radio', { name: 'tout le Monde' })).toBeChecked();
	await expect(page.getByRole('radio', { name: 'moi et le MJ' })).toBeVisible();

	const secretUrl = await createEntry(page, worldUrl, 'Secret-7Q2X', 'moi et le MJ');
	await expect(page.getByText('Visible par : moi et le MJ')).toBeVisible();

	await signInAs(page, 'Camille');
	await page.goto(secretUrl);
	await expect(page.getByText('Visible par : Léa et le MJ')).toBeVisible();

	// Quand l'Auteur est le MJ, il se confond avec « le MJ ».
	await page.goto(`${worldUrl}/fiches/nouvelle`);
	await expect(page.getByRole('radio', { name: 'moi et le MJ' })).toHaveCount(0);
	await createEntry(page, worldUrl, 'Plan-du-MJ', 'le MJ seul');
	await expect(page.getByText('Visible par : le MJ seul')).toBeVisible();
	await page.getByRole('link', { name: 'Modifier' }).click();
	await page.getByRole('radio', { name: 'Membres choisis et le MJ' }).check();
	await page.getByRole('list', { name: 'Membres choisis' }).getByRole('checkbox', { name: 'Léa' }).check();
	await page.getByRole('button', { name: 'Enregistrer' }).click();
	await expect(page.getByText('Visible par : Léa et le MJ')).toBeVisible();

	await signInAs(page, 'Tom');
	const response = await page.goto(secretUrl);
	expect(response?.status()).toBe(404);
	await expect(page.getByRole('heading', { name: 'Introuvable' })).toBeVisible();
	await expect(page.getByText('Secret-7Q2X')).toHaveCount(0);
	await page.goto(`${worldUrl}/fiches`);
	await expect(page.getByText('Aucune Fiche')).toBeVisible();
	await expect(page.getByLabel('Type').locator('option').first()).toHaveText('Tous les Types (0)');
	expect(await page.content()).not.toContain('Secret-7Q2X');
});

test("s'exclure d'une Fiche demande de confirmer l'avertissement, puis mène à la liste", async ({ page }) => {
	await signInAs(page, 'Camille');
	await page.getByLabel('Nom du Monde').fill('Le Val Clos');
	await page.getByRole('button', { name: 'Créer le Monde' }).click();
	const worldUrl = page.url();
	const invite = await page.getByLabel('Invitation').inputValue();
	await join(page, invite, 'Tom');
	await join(page, invite, 'Léa');
	const entryUrl = await createEntry(page, worldUrl, 'Bren', 'tout le Monde');

	await signInAs(page, 'Tom');
	await page.goto(`${entryUrl}/modifier`);
	await expect(page.getByRole('radio', { name: 'Léa et le MJ' })).toBeVisible();
	await page.getByRole('radio', { name: 'Membres choisis et le MJ' }).check();
	const chosen = page.getByRole('list', { name: 'Membres choisis' });
	await expect(chosen.getByRole('checkbox', { name: 'Léa (Auteur)' })).toBeDisabled();
	await expect(chosen.getByRole('checkbox', { name: 'Camille' })).toHaveCount(0);
	await expect(page.getByRole('alert')).toContainText('tu ne verras plus la Fiche');
	await chosen.getByRole('checkbox', { name: 'moi (Tom)' }).check();
	await expect(page.getByRole('alert')).toHaveCount(0);
	await page.getByRole('button', { name: 'Enregistrer' }).click();
	await expect(page).toHaveURL(entryUrl);
	await expect(page.getByText('Visible par : Léa, moi et le MJ')).toBeVisible();

	// S'exclure : l'avertissement bloque l'envoi tant qu'il n'est pas confirmé.
	await page.getByRole('link', { name: 'Modifier' }).click();
	await page.getByRole('radio', { name: 'Léa et le MJ' }).check();
	await expect(page.getByRole('alert')).toContainText('tu ne verras plus la Fiche');
	await page.getByRole('button', { name: 'Enregistrer' }).click();
	await expect(page).toHaveURL(`${entryUrl}/modifier`);
	await page.getByRole('checkbox', { name: 'Je comprends, je confirme' }).check();
	await page.getByRole('button', { name: 'Enregistrer' }).click();
	await expect(page).toHaveURL(`${worldUrl}/fiches`);
	await expect(page.getByRole('list', { name: 'Fiches' })).toHaveCount(0);
	expect((await page.goto(entryUrl))?.status()).toBe(404);
});

test("modifier une Fiche invisible avec un nouveau Type donne une 404 et n'ajoute aucun Type", async ({ page }) => {
	await signInAs(page, 'Camille');
	await page.getByLabel('Nom du Monde').fill('Le Gué Sombre');
	await page.getByRole('button', { name: 'Créer le Monde' }).click();
	const worldUrl = page.url();
	const invite = await page.getByLabel('Invitation').inputValue();
	await join(page, invite, 'Tom');
	await join(page, invite, 'Léa');
	const secretUrl = await createEntry(page, worldUrl, 'Secret-7Q2X', 'moi et le MJ');

	await signInAs(page, 'Tom');
	await page.goto(`${worldUrl}/fiches`);
	const response = await page.request.post(`${secretUrl}/modifier`, {
		form: { name: 'x', kindId: 'nouveau', newKind: 'Type-9K4P', text: '{"type":"doc"}' },
		headers: { origin: new URL(worldUrl).origin }
	});
	expect(response.status()).toBe(404);
	await page.goto(`${worldUrl}/fiches`);
	await expect(page.getByLabel('Type').locator('option', { hasText: 'Type-9K4P' })).toHaveCount(0);
});
