import { expect, test, type Browser, type Page } from '@playwright/test';

// Le brouillon local : le texte en cours est gardé dans le navigateur, proposé à la
// réouverture, soumis à la détection de Conflit et effacé à l'enregistrement réussi.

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
	const invite = await camille.getByLabel('Invitation').inputValue();

	const lea = await tabFor(browser, 'Léa');
	const tom = await tabFor(browser, 'Tom');
	for (const page of [lea, tom]) {
		await page.goto(invite);
		await page.getByRole('button', { name: 'Entrer dans le Monde' }).click();
	}
	await lea.getByRole('navigation', { name: 'Ce Monde' }).getByRole('link', { name: 'Fiches' }).click();
	await lea.getByRole('link', { name: 'Nouvelle Fiche' }).click();
	await lea.getByLabel('Nom', { exact: true }).fill('Bren');
	await lea.getByLabel('Type', { exact: true }).selectOption('Personnage');
	await lea.getByRole('textbox', { name: 'Texte' }).click();
	await lea.keyboard.type('Forgeron du village.');
	await lea.getByRole('button', { name: 'Créer la Fiche' }).click();
	await expect(lea.getByRole('heading', { level: 1, name: 'Bren' })).toBeVisible();
	return { lea, tom, entryUrl: lea.url() };
}

/** Ouvre la modification de la Fiche et ajoute une phrase à la fin du texte. */
async function openAndAppend(page: Page, entryUrl: string, sentence: string) {
	await page.goto(`${entryUrl}/modifier`);
	await page.getByRole('textbox', { name: 'Texte' }).locator('p').last().click();
	await page.keyboard.press('End');
	await page.keyboard.type(sentence);
}

const found = (page: Page) => page.getByRole('region', { name: 'Brouillon retrouvé' });

test('le brouillon est retrouvé après un rechargement, sans rien publier, puis effacé à l’enregistrement', async ({
	browser
}) => {
	const { tom, entryUrl } = await givenEntry(browser);
	await openAndAppend(tom, entryUrl, ' Ancien soldat.');
	await tom.getByLabel('Nom', { exact: true }).fill('Bren le Vieux');

	await tom.reload();

	await expect(found(tom)).toBeVisible();
	await expect(tom.getByRole('textbox', { name: 'Texte' })).toHaveCount(0);
	await found(tom).getByRole('button', { name: 'Reprendre le brouillon' }).click();
	await expect(tom.getByRole('textbox', { name: 'Texte' })).toHaveText('Forgeron du village. Ancien soldat.');
	await expect(tom.getByLabel('Nom', { exact: true })).toHaveValue('Bren le Vieux');

	// Rien n'est publié tant que Tom n'a pas enregistré.
	const elsewhere = await tabFor(browser, 'Tom');
	await elsewhere.goto(entryUrl);
	await expect(elsewhere.getByRole('heading', { level: 1, name: 'Bren' })).toBeVisible();
	await expect(elsewhere.getByRole('article')).toHaveText('Forgeron du village.');

	await tom.getByRole('button', { name: 'Enregistrer' }).click();
	await expect(tom).toHaveURL(entryUrl);
	await expect(tom.getByRole('article')).toHaveText('Forgeron du village. Ancien soldat.');

	await tom.goto(`${entryUrl}/modifier`);
	await expect(tom.getByRole('textbox', { name: 'Texte' })).toHaveText('Forgeron du village. Ancien soldat.');
	await expect(found(tom)).toHaveCount(0);
});

test('un brouillon écarté ne revient plus', async ({ browser }) => {
	const { tom, entryUrl } = await givenEntry(browser);
	await openAndAppend(tom, entryUrl, ' Ancien soldat.');
	await tom.reload();

	await found(tom).getByRole('button', { name: 'Écarter le brouillon' }).click();
	await expect(tom.getByRole('textbox', { name: 'Texte' })).toHaveText('Forgeron du village.');

	await tom.reload();
	await expect(tom.getByRole('textbox', { name: 'Texte' })).toHaveText('Forgeron du village.');
	await expect(found(tom)).toHaveCount(0);
});

test('un brouillon retrouvé sur une Fiche modifiée depuis passe par l’écran de Conflit', async ({ browser }) => {
	const { lea, tom, entryUrl } = await givenEntry(browser);
	await openAndAppend(tom, entryUrl, ' Ancien soldat.');
	await openAndAppend(lea, entryUrl, ' Frère de Léa.');
	await lea.getByRole('button', { name: 'Enregistrer' }).click();
	await expect(lea).toHaveURL(entryUrl);

	await tom.reload();
	await found(tom).getByRole('button', { name: 'Reprendre le brouillon' }).click();
	await tom.getByRole('button', { name: 'Enregistrer' }).click();

	const conflict = tom.getByRole('complementary', { name: "Quelqu'un a enregistré entre-temps" });
	await expect(conflict).toBeVisible();
	await expect(conflict).toContainText('Vous avez modifié tous les deux : texte.');
	await expect(tom.getByRole('textbox', { name: 'Texte' })).toHaveText('Forgeron du village. Ancien soldat.');
});

test('un brouillon écrit après un Conflit montre de nouveau le Conflit, sans écraser en silence', async ({
	browser
}) => {
	const { lea, tom, entryUrl } = await givenEntry(browser);
	await openAndAppend(tom, entryUrl, ' Ancien soldat.');
	await openAndAppend(lea, entryUrl, ' Frère de Léa.');
	await lea.getByRole('button', { name: 'Enregistrer' }).click();
	await expect(lea).toHaveURL(entryUrl);
	await tom.getByRole('button', { name: 'Enregistrer' }).click();
	const conflict = tom.getByRole('complementary', { name: "Quelqu'un a enregistré entre-temps" });
	await expect(conflict).toBeVisible();
	await tom.getByRole('textbox', { name: 'Texte' }).locator('p').last().click();
	await tom.keyboard.press('End');
	await tom.keyboard.type(' Borgne.');

	await tom.reload();
	await found(tom).getByRole('button', { name: 'Reprendre le brouillon' }).click();
	await expect(tom.getByRole('textbox', { name: 'Texte' })).toHaveText('Forgeron du village. Ancien soldat. Borgne.');
	await tom.getByRole('button', { name: 'Enregistrer' }).click();

	await expect(conflict).toBeVisible();
	await expect(conflict).toContainText('Vous avez modifié tous les deux : texte.');
	await lea.reload();
	await expect(lea.getByRole('article')).toHaveText('Forgeron du village. Frère de Léa.');
});

test('le brouillon d’une nouvelle Note est retrouvé après un rechargement', async ({ browser }) => {
	const { tom } = await givenEntry(browser);
	await tom.getByRole('navigation', { name: 'Ce Monde' }).getByRole('link', { name: 'Notes' }).click();
	await tom.getByRole('link', { name: 'Nouvelle Note' }).click();
	await tom.getByLabel('Titre').fill('Séance 3');
	await tom.getByLabel('Type', { exact: true }).selectOption('Séance');
	await tom.getByRole('textbox', { name: 'Texte' }).click();
	await tom.keyboard.type('Le pont est tombé.');

	await tom.reload();
	await found(tom).getByRole('button', { name: 'Reprendre le brouillon' }).click();

	await expect(tom.getByLabel('Titre')).toHaveValue('Séance 3');
	await expect(tom.getByRole('textbox', { name: 'Texte' })).toHaveText('Le pont est tombé.');
	await tom.getByRole('button', { name: 'Créer la Note' }).click();
	await expect(tom.getByRole('heading', { level: 1, name: 'Séance 3' })).toBeVisible();
});
