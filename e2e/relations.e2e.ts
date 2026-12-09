import { expect, test, type Page } from '@playwright/test';

async function signInAs(page: Page, name: string) {
	await page.goto('/connexion');
	await page.getByRole('button', { name }).click();
	await expect(page.getByRole('heading', { name: 'Mes Mondes' })).toBeVisible();
}

async function createEntry(page: Page, worldUrl: string, name: string) {
	await page.goto(`${worldUrl}/fiches/nouvelle`);
	await page.getByLabel('Nom', { exact: true }).fill(name);
	await page.getByLabel('Type', { exact: true }).selectOption('Personnage');
	await page.getByRole('button', { name: 'Créer la Fiche' }).click();
	await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
	return page.url();
}

test('relier deux Fiches, lire la Relation dans les deux sens, la restreindre, la modifier et la supprimer', async ({
	page
}) => {
	await signInAs(page, 'Camille');
	await page.getByLabel('Nom du Monde').fill('Les Îles Sœurs');
	await page.getByRole('button', { name: 'Créer le Monde' }).click();
	const worldUrl = page.url();
	const invite = await page.getByLabel('Invitation').inputValue();
	await signInAs(page, 'Tom');
	await page.goto(invite);
	await page.getByRole('button', { name: 'Entrer dans le Monde' }).click();

	await signInAs(page, 'Léa');
	await page.goto(invite);
	await page.getByRole('button', { name: 'Entrer dans le Monde' }).click();
	const brenUrl = await createEntry(page, worldUrl, 'Bren');
	const aliaUrl = await createEntry(page, worldUrl, 'Alia');

	await page.getByRole('tab', { name: 'Relations (0)' }).click();
	await page.getByRole('link', { name: 'Relier à une autre Fiche' }).click();
	await page.getByLabel('Autre Fiche').selectOption({ label: 'Bren' });
	await page.getByLabel('Libellé', { exact: true }).fill('sœur de');
	await page.getByLabel('Libellé inverse (facultatif)').fill('frère de');
	await page.getByRole('button', { name: 'Créer la Relation' }).click();
	// De retour sur la Fiche, sur l'onglet des Relations.
	await expect(page).toHaveURL(`${aliaUrl}?onglet=relations`);
	await expect(page.getByRole('tab', { name: 'Relations (1)' })).toHaveAttribute('aria-selected', 'true');
	const relations = page.getByRole('list', { name: 'Relations' });
	await expect(relations.getByRole('listitem')).toContainText(['sœur de Bren']);

	await relations.getByRole('link', { name: 'Bren', exact: true }).click();
	await expect(page).toHaveURL(brenUrl);
	await page.getByRole('tab', { name: 'Relations (1)' }).click();
	await expect(relations.getByRole('listitem')).toContainText(['frère de Alia']);

	// Modifiée depuis la page de Bren : on y revient ; restreinte à Léa et le MJ.
	await page.getByRole('link', { name: 'Modifier la Relation avec Alia' }).click();
	await page.getByLabel('Libellé inverse (facultatif)').fill('');
	await page.getByLabel('Libellé', { exact: true }).fill('jumelle-K4P1 de');
	await page.getByRole('radio', { name: 'moi et le MJ', exact: true }).check();
	await page.getByRole('button', { name: 'Enregistrer' }).click();
	await expect(page).toHaveURL(`${brenUrl}?onglet=relations`);
	await expect(relations.getByRole('listitem')).toContainText(['Alia jumelle-K4P1 de Bren 🔒 moi et le MJ']);

	await signInAs(page, 'Tom');
	await page.goto(brenUrl);
	await page.getByRole('tab', { name: 'Relations (0)' }).click();
	await expect(page.getByText('Aucune Relation.')).toBeVisible();
	expect(await page.content()).not.toContain('K4P1');

	await signInAs(page, 'Camille');
	await page.goto(aliaUrl);
	await page.getByRole('tab', { name: 'Relations (1)' }).click();
	await expect(relations.getByRole('listitem')).toContainText(['jumelle-K4P1 de Bren 🔒 Léa et le MJ']);
	await page.getByRole('link', { name: 'Modifier la Relation avec Bren' }).click();
	page.once('dialog', (dialog) => dialog.accept());
	await page.getByRole('button', { name: 'Supprimer la Relation' }).click();
	await expect(page.getByRole('status')).toContainText('Supprimé');
	expect(page.url().split('?')[0]).toBe(aliaUrl);
	await expect(page.getByText('Aucune Relation.')).toBeVisible();
});
