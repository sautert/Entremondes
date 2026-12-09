import { expect, test, type Browser, type Page } from '@playwright/test';

// L'historique : la liste des Versions, une Version ouverte en lecture seule, sa
// restauration, et le Conflit d'une restauration, à deux onglets.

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

/** Un Monde de Camille où Léa et Tom sont entrés, avec une Fiche « Bren » écrite par Léa. */
async function givenEntry(browser: Browser) {
	const camille = await tabFor(browser, 'Camille');
	await camille.getByLabel('Nom du Monde').fill('Les Marches Grises');
	await camille.getByRole('button', { name: 'Créer le Monde' }).click();
	const worldUrl = camille.url();
	const invite = await camille.getByLabel('Invitation').inputValue();

	const lea = await tabFor(browser, 'Léa');
	const tom = await tabFor(browser, 'Tom');
	for (const page of [lea, tom]) {
		await page.goto(invite);
		await page.getByRole('button', { name: 'Entrer dans le Monde' }).click();
	}
	await lea.goto(`${worldUrl}/fiches/nouvelle`);
	await lea.getByLabel('Nom', { exact: true }).fill('Bren');
	await lea.getByLabel('Type', { exact: true }).selectOption('Personnage');
	await lea.getByRole('textbox', { name: 'Texte' }).click();
	await lea.keyboard.type('Forgeron du village.');
	await lea.getByRole('button', { name: 'Créer la Fiche' }).click();
	await expect(lea.getByRole('heading', { level: 1, name: 'Bren' })).toBeVisible();
	return { lea, tom, worldUrl, entryUrl: lea.url() };
}

/** Renomme la Fiche et ajoute une phrase à son texte. */
async function renameAndAppend(page: Page, entryUrl: string, name: string, sentence: string) {
	await page.goto(`${entryUrl}/modifier`);
	await page.getByLabel('Nom', { exact: true }).fill(name);
	await page.getByRole('textbox', { name: 'Texte' }).locator('p').last().click();
	await page.keyboard.press('End');
	await page.keyboard.type(sentence);
	await page.getByRole('button', { name: 'Enregistrer' }).click();
	await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
}

test("l'historique d'une Fiche : lister, ouvrir une Version en lecture seule, la restaurer", async ({ browser }) => {
	const { lea, tom, entryUrl } = await givenEntry(browser);
	await renameAndAppend(lea, entryUrl, 'Bren le Forgeron', ' Frère de Léa.');

	await tom.goto(entryUrl);
	await tom.getByRole('link', { name: 'Historique', exact: true }).click();
	const versions = tom.getByRole('list', { name: 'Versions' }).getByRole('listitem');
	await expect(versions).toHaveCount(2);
	await expect(versions.first()).toContainText('Léa · nom, texte');
	await expect(versions.first()).toContainText('version actuelle');

	await versions.last().getByRole('link').click();
	await expect(tom.getByRole('heading', { level: 1, name: 'Bren' })).toBeVisible();
	await expect(tom.getByRole('article')).toHaveText('Forgeron du village.');
	await expect(tom.getByRole('textbox')).toHaveCount(0);
	await tom.getByRole('button', { name: 'Restaurer cette version' }).click();

	await expect(tom).toHaveURL(entryUrl);
	await expect(tom.getByRole('heading', { level: 1, name: 'Bren' })).toBeVisible();
	await expect(tom.getByRole('article')).toHaveText('Forgeron du village.');
	await tom.getByRole('link', { name: 'Historique', exact: true }).click();
	await expect(versions).toHaveCount(3);
	await expect(versions.first()).toContainText('Tom · restauration · nom, texte');
});

test("restaurer une Version après l'enregistrement d'un autre montre le Conflit, puis « Restaurer quand même »", async ({
	browser
}) => {
	const { lea, tom, entryUrl } = await givenEntry(browser);
	await renameAndAppend(lea, entryUrl, 'Bren le Forgeron', ' Frère de Léa.');
	await tom.goto(`${entryUrl}/historique`);
	await tom.getByRole('list', { name: 'Versions' }).getByRole('listitem').last().getByRole('link').click();
	await expect(tom.getByRole('heading', { level: 1, name: 'Bren' })).toBeVisible();

	await renameAndAppend(lea, entryUrl, 'Bren le Grand', ' Ancien soldat.');
	await tom.getByRole('button', { name: 'Restaurer cette version' }).click();

	const conflict = tom.getByRole('complementary', { name: "Quelqu'un a enregistré entre-temps" });
	await expect(conflict).toBeVisible();
	await expect(conflict).toContainText("Rien n'a été restauré.");
	await expect(conflict.getByText('Bren le Grand')).toBeVisible();
	await tom.getByRole('button', { name: 'Restaurer quand même' }).click();

	await expect(tom).toHaveURL(entryUrl);
	await expect(tom.getByRole('heading', { level: 1, name: 'Bren' })).toBeVisible();
});

test("l'historique d'une Relation se lit et se restaure sur la page de la Fiche", async ({ browser }) => {
	const { lea, worldUrl, entryUrl } = await givenEntry(browser);
	await lea.goto(`${worldUrl}/fiches/nouvelle`);
	await lea.getByLabel('Nom', { exact: true }).fill('Alia');
	await lea.getByLabel('Type', { exact: true }).selectOption('Personnage');
	await lea.getByRole('button', { name: 'Créer la Fiche' }).click();
	await lea.getByRole('tab', { name: 'Relations (0)' }).click();
	await lea.getByRole('link', { name: 'Relier à une autre Fiche' }).click();
	await lea.getByLabel('Autre Fiche').selectOption({ label: 'Bren' });
	await lea.getByLabel('Libellé', { exact: true }).fill('sœur de');
	await lea.getByRole('button', { name: 'Créer la Relation' }).click();
	await lea.goto(entryUrl);
	await lea.getByRole('tab', { name: 'Relations (1)' }).click();
	await lea.getByRole('link', { name: 'Modifier la Relation avec Alia' }).click();
	await lea.getByLabel('Libellé inverse (facultatif)').fill('frère de');
	await lea.getByRole('button', { name: 'Enregistrer' }).click();
	await expect(lea).toHaveURL(`${entryUrl}?onglet=relations`);

	await lea.getByRole('link', { name: 'Historique de la Relation avec Alia' }).click();
	const history = lea.getByRole('region', { name: 'Historique de la Relation avec Alia' });
	const versions = history.getByRole('list', { name: 'Versions' }).getByRole('listitem');
	await expect(versions).toHaveCount(2);
	await expect(versions.first()).toContainText('Léa · libellé inverse');
	await versions.last().getByRole('button', { name: 'Restaurer cette version' }).click();

	await expect(versions).toHaveCount(3);
	await expect(versions.first()).toContainText('Léa · restauration · libellé inverse');
	await lea.getByRole('link', { name: "Fermer l'historique" }).click();
	await expect(lea.getByRole('list', { name: 'Relations' })).toContainText('Alia sœur de Bren');
});
