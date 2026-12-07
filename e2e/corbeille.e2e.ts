import { expect, test, type Browser, type Page } from '@playwright/test';

// La suppression et la Corbeille : supprimer après confirmation, « Supprimé · Annuler »,
// puis la Corbeille du MJ, d'où il consulte et restaure.

async function signInAs(page: Page, name: string) {
	await page.goto('/connexion');
	await page.getByRole('button', { name }).click();
	await expect(page.getByRole('heading', { name: 'Mes Mondes' })).toBeVisible();
}

/** Un onglet à part (son propre cookie de session), connecté sous ce nom. */
async function tabFor(browser: Browser, name: string) {
	const page = await (await browser.newContext()).newPage();
	await signInAs(page, name);
	return page;
}

/** Un Monde de Camille (MJ) où Tom est entré, avec une Fiche « Bren » écrite par Tom. */
async function givenEntry(browser: Browser) {
	const camille = await tabFor(browser, 'Camille');
	await camille.getByLabel('Nom du Monde').fill('Les Marches Grises');
	await camille.getByRole('button', { name: 'Créer le Monde' }).click();
	const worldUrl = camille.url();
	const invite = await camille.getByLabel('Invitation').inputValue();

	const tom = await tabFor(browser, 'Tom');
	await tom.goto(invite);
	await tom.getByRole('button', { name: 'Entrer dans le Monde' }).click();
	await tom.goto(`${worldUrl}/fiches/nouvelle`);
	await tom.getByLabel('Nom', { exact: true }).fill('Bren');
	await tom.getByLabel('Type', { exact: true }).selectOption('Personnage');
	await tom.getByRole('textbox', { name: 'Texte' }).click();
	await tom.keyboard.type('Forgeron du village.');
	await tom.getByRole('button', { name: 'Créer la Fiche' }).click();
	await expect(tom.getByRole('heading', { level: 1, name: 'Bren' })).toBeVisible();
	return { camille, tom, worldUrl, entryUrl: tom.url() };
}

test('supprimer une Fiche après confirmation, puis se rattraper avec « Annuler »', async ({ browser }) => {
	const { tom, entryUrl } = await givenEntry(browser);

	// Refuser la confirmation ne supprime rien.
	tom.once('dialog', (dialog) => dialog.dismiss());
	await tom.getByRole('button', { name: 'Supprimer' }).click();
	await expect(tom.getByRole('heading', { level: 1, name: 'Bren' })).toBeVisible();

	tom.once('dialog', (dialog) => dialog.accept());
	await tom.getByRole('button', { name: 'Supprimer' }).click();
	await expect(tom.getByRole('heading', { level: 1, name: 'Fiches' })).toBeVisible();
	await expect(tom.getByRole('link', { name: 'Bren' })).toHaveCount(0);
	await expect(tom.getByRole('status')).toContainText('Supprimé');

	await tom.getByRole('button', { name: 'Annuler' }).click();
	await expect(tom.getByRole('heading', { level: 1, name: 'Bren' })).toBeVisible();
	expect(tom.url()).toBe(entryUrl);
});

test('le MJ retrouve la Fiche dans la Corbeille, la consulte, puis la restaure ; les autres ne la voient pas', async ({
	browser
}) => {
	const { camille, tom, worldUrl, entryUrl } = await givenEntry(browser);
	tom.once('dialog', (dialog) => dialog.accept());
	await tom.getByRole('button', { name: 'Supprimer' }).click();
	await expect(tom.getByRole('status')).toContainText('Supprimé');

	const gone = await tom.goto(entryUrl);
	expect(gone?.status()).toBe(404);
	expect((await tom.goto(`${worldUrl}/corbeille`))?.status()).toBe(404);
	await tom.goto(worldUrl);
	await expect(tom.getByRole('link', { name: 'Corbeille' })).toHaveCount(0);

	await camille.goto(worldUrl);
	await camille.getByRole('link', { name: 'Corbeille' }).click();
	const row = camille.getByRole('row', { name: /Bren/ });
	await expect(row).toContainText('Fiche');
	await expect(row).toContainText('Personnage');
	await expect(row).toContainText('Tom');
	await camille.getByRole('link', { name: 'Notes' }).last().click();
	await expect(camille.getByText('La Corbeille est vide.')).toBeVisible();
	await camille.goto(`${worldUrl}/corbeille`);

	await camille.getByRole('link', { name: 'Bren' }).click();
	await expect(camille.getByRole('heading', { level: 1, name: 'Bren' })).toBeVisible();
	await expect(camille.getByRole('article')).toHaveText('Forgeron du village.');
	await expect(camille.getByRole('note')).toContainText('supprimée par Tom');
	await camille.getByRole('button', { name: 'Restaurer' }).click();

	await expect(camille.getByRole('heading', { level: 1, name: 'Bren' })).toBeVisible();
	expect(camille.url()).toBe(entryUrl);
	await camille.getByRole('link', { name: 'Historique', exact: true }).click();
	const versions = camille.getByRole('list', { name: 'Versions' }).getByRole('listitem');
	await expect(versions.nth(0)).toContainText('Camille · retour de la Corbeille');
	await expect(versions.nth(1)).toContainText('Tom · suppression');

	await tom.goto(entryUrl);
	await expect(tom.getByRole('heading', { level: 1, name: 'Bren' })).toBeVisible();
});
