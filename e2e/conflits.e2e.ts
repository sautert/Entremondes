import { expect, test, type Browser, type Page } from '@playwright/test';

// L'écran de Conflit, à deux onglets : Léa et Tom modifient la même Fiche en même temps.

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

test("deux onglets modifient le texte : le second voit l'écran de Conflit, garde son brouillon, puis garde la sienne", async ({
	browser
}) => {
	const { lea, tom, entryUrl } = await givenEntry(browser);
	await openAndAppend(tom, entryUrl, ' Ancien soldat.');
	await openAndAppend(lea, entryUrl, ' Frère de Léa.');
	await lea.getByLabel('Nom', { exact: true }).fill('Bren le Forgeron');
	await lea.getByRole('button', { name: 'Enregistrer' }).click();
	await expect(lea.getByRole('heading', { level: 1, name: 'Bren le Forgeron' })).toBeVisible();

	await tom.getByRole('button', { name: 'Enregistrer' }).click();

	const conflict = tom.getByRole('complementary', { name: "Quelqu'un a enregistré entre-temps" });
	await expect(conflict).toBeVisible();
	await expect(conflict).toContainText('Vous avez modifié tous les deux : texte.');
	await expect(conflict.getByRole('list', { name: 'Son texte' }).getByRole('listitem')).toHaveText([
		'modifié Forgeron du village. Frère de Léa.'
	]);
	await expect(conflict.getByText('Bren le Forgeron')).toBeVisible();
	await expect(tom).toHaveURL(`${entryUrl}/modifier`);
	await expect(tom.getByRole('textbox', { name: 'Texte' })).toHaveText('Forgeron du village. Ancien soldat.');
	await expect(tom.getByRole('button', { name: 'Enregistrer' })).toHaveCount(0);

	await tom.getByRole('button', { name: 'Garder la mienne' }).click();

	await expect(tom).toHaveURL(entryUrl);
	await expect(tom.getByRole('heading', { level: 1, name: 'Bren le Forgeron' })).toBeVisible();
	await expect(tom.getByRole('article')).toHaveText('Forgeron du village. Ancien soldat.');
});

test('« Reprendre » laisse intégrer la version de l’autre dans son brouillon, puis réenregistrer', async ({
	browser
}) => {
	const { lea, tom, entryUrl } = await givenEntry(browser);
	await openAndAppend(tom, entryUrl, ' Ancien soldat.');
	await openAndAppend(lea, entryUrl, ' Frère de Léa.');
	await lea.getByRole('button', { name: 'Enregistrer' }).click();
	await expect(lea).toHaveURL(entryUrl);
	await tom.getByRole('button', { name: 'Enregistrer' }).click();
	await expect(tom.getByRole('complementary', { name: "Quelqu'un a enregistré entre-temps" })).toBeVisible();

	await tom.getByRole('button', { name: 'Reprendre' }).click();
	await tom.getByRole('textbox', { name: 'Texte' }).locator('p').last().click();
	await tom.keyboard.press('End');
	await tom.keyboard.type(' Frère de Léa.');
	await tom.getByRole('button', { name: 'Enregistrer' }).click();

	await expect(tom).toHaveURL(entryUrl);
	await expect(tom.getByRole('article')).toHaveText('Forgeron du village. Ancien soldat. Frère de Léa.');
});

test("un texte devenu invisible pendant qu'on écrit : le brouillon reste, avec un message qui ne dit pas qui y a accès", async ({
	browser
}) => {
	const { lea, tom, entryUrl } = await givenEntry(browser);
	await openAndAppend(tom, entryUrl, ' Ancien soldat.');
	await lea.goto(`${entryUrl}/modifier`);
	await lea.getByRole('radio', { name: 'moi et le MJ', exact: true }).check();
	await lea.getByRole('button', { name: 'Enregistrer' }).click();
	await expect(lea).toHaveURL(entryUrl);

	await tom.getByRole('button', { name: 'Enregistrer' }).click();

	await expect(tom.getByRole('alert')).toHaveText(
		"Tu ne peux plus enregistrer ici : la Fiche a été supprimée ou n'est plus visible pour toi. Ce que tu as écrit reste ci-dessous ; copie-le pour le garder."
	);
	await expect(tom.getByRole('textbox', { name: 'Texte' })).toHaveText('Forgeron du village. Ancien soldat.');
	await expect(tom.getByRole('button', { name: 'Enregistrer' })).toBeDisabled();
});
