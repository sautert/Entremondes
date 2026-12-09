import { expect, test, type Browser, type Page } from '@playwright/test';

// Corriger sur téléphone (spec, stories 94 à 98) : en fenêtre étroite.

const desktop = { width: 1280, height: 800 };
const phone = { width: 390, height: 800 };

async function signInAs(page: Page, name: string) {
	await page.goto('/connexion');
	await page.getByRole('button', { name }).click();
	await expect(page.getByRole('heading', { name: 'Mes Mondes' })).toBeVisible();
}

/** Un onglet à part (son propre cookie de session), connecté sous ce nom. */
async function tabFor(browser: Browser, name: string, viewport = desktop) {
	const page = await (await browser.newContext({ viewport })).newPage();
	await signInAs(page, name);
	return page;
}

async function createEntry(page: Page, worldUrl: string, name: string, visibility?: string) {
	await page.goto(`${worldUrl}/fiches/nouvelle`);
	await page.getByLabel('Nom', { exact: true }).fill(name);
	await page.getByLabel('Type', { exact: true }).selectOption('Personnage');
	if (visibility) await page.getByRole('radio', { name: visibility, exact: true }).check();
	await page.getByRole('button', { name: 'Créer la Fiche' }).click();
	await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
}

/** Sélectionne un paragraphe de l'éditeur et le restreint par la bulle. */
async function restrictInEditor(page: Page, paragraph: string, choice: string) {
	const editor = page.getByRole('textbox', { name: 'Texte' });
	await editor.getByText(paragraph).click({ clickCount: 3 });
	await page.getByRole('button', { name: '🔒 Restreindre' }).click();
	await page.getByRole('dialog', { name: 'Qui peut voir ce passage ?' }).getByRole('button', { name: choice }).click();
}

/** Un Monde de Camille (MJ) où Léa et Tom sont entrés, avec Alia pour tous et Ombre-4K pour le MJ seul. */
async function givenWorld(browser: Browser) {
	const camille = await tabFor(browser, 'Camille');
	await camille.getByLabel('Nom du Monde').fill('Les Hauts Fonds');
	await camille.getByRole('button', { name: 'Créer le Monde' }).click();
	const worldUrl = camille.url();
	const invite = await camille.getByLabel('Invitation').inputValue();
	await createEntry(camille, worldUrl, 'Alia');
	await createEntry(camille, worldUrl, 'Ombre-4K', 'le MJ seul');

	const lea = await tabFor(browser, 'Léa');
	const tom = await tabFor(browser, 'Tom');
	for (const page of [lea, tom]) {
		await page.goto(invite);
		await page.getByRole('button', { name: 'Entrer dans le Monde' }).click();
		await expect(page).toHaveURL(worldUrl);
	}
	return { lea, tom, worldUrl };
}

/**
 * Le Monde de `givenWorld`, avec Bren, écrit par Léa : un passage pour Léa, Tom et le MJ,
 * puis un passage de Tom pour Tom et le MJ seulement.
 */
async function givenWorldWithBren(browser: Browser) {
	const { lea, tom, worldUrl } = await givenWorld(browser);

	await lea.goto(`${worldUrl}/fiches/nouvelle`);
	await lea.getByLabel('Nom', { exact: true }).fill('Bren');
	await lea.getByLabel('Type', { exact: true }).selectOption('Personnage');
	await lea.getByRole('textbox', { name: 'Texte' }).click();
	await lea.keyboard.type('Forgeron du vilage.');
	await lea.keyboard.press('Enter');
	await lea.keyboard.type("Il doit de l'argent.");
	await lea.keyboard.press('Enter');
	await lea.keyboard.type('Il ferme le soir.');
	await restrictInEditor(lea, "Il doit de l'argent.", 'moi, Tom et le MJ');
	await lea.getByRole('button', { name: 'Créer la Fiche' }).click();
	await expect(lea.getByRole('heading', { level: 1, name: 'Bren' })).toBeVisible();
	const entryUrl = lea.url();

	await tom.goto(`${entryUrl}/modifier`);
	await tom.getByRole('textbox', { name: 'Texte' }).getByText('Il ferme le soir.').click();
	await tom.keyboard.press('End');
	await tom.keyboard.press('Enter');
	await tom.keyboard.type('Secret-de-Tom-3V.');
	await restrictInEditor(tom, 'Secret-de-Tom-3V.', 'moi et le MJ');
	await tom.getByRole('button', { name: 'Enregistrer' }).click();
	await expect(tom.getByRole('article')).toContainText('Secret-de-Tom-3V.');

	return { lea, tom, entryUrl };
}

test('corriger et restreindre sur téléphone : texte simple, `@Nom`, passage visible corrigé, passage caché gardé', async ({
	browser
}) => {
	// Trois sessions à préparer, sur ordinateur, avant le téléphone.
	test.slow();
	const { lea, tom, entryUrl } = await givenWorldWithBren(browser);
	await lea.setViewportSize(phone);
	await lea.goto(entryUrl);

	// Sur téléphone, la correction seulement.
	await expect(lea.getByRole('link', { name: 'Corriger' })).toBeVisible();
	for (const name of ['Modifier', 'Ajouter une Illustration', 'Relier à une autre Fiche']) {
		await expect(lea.getByRole('link', { name })).toBeHidden();
	}
	await expect(lea.getByRole('button', { name: 'Supprimer' })).toBeHidden();

	await lea.getByRole('link', { name: 'Corriger' }).click();
	await expect(lea.getByRole('heading', { level: 1, name: 'Corriger Bren' })).toBeVisible();
	expect(await lea.content()).not.toContain('Secret-de-Tom-3V');
	await expect(lea.getByRole('textbox', { name: 'Paragraphe 1' })).toHaveValue('Forgeron du vilage.');
	const shared = lea.getByRole('region', { name: 'Passage restreint : moi, Tom et le MJ' });
	await expect(shared.getByRole('textbox')).toHaveValue("Il doit de l'argent.");
	await expect(shared.getByRole('button', { name: 'Annuler la restriction' })).toHaveCount(0);

	await lea.getByRole('textbox', { name: 'Paragraphe 1' }).fill('Forgeron du village, ami de @alia et de @Ombre-4K.');
	await shared.getByRole('textbox').fill("Il doit de l'argent à @Alia.");

	// Restreindre le dernier paragraphe, l'annuler, puis le restreindre pour de bon.
	await lea.getByRole('button', { name: '🔒 Restreindre…' }).click();
	await lea.getByRole('checkbox', { name: 'Choisir le paragraphe 3' }).check();
	await lea
		.getByRole('group', { name: 'Qui peut voir ces paragraphes ?' })
		.getByRole('button', { name: 'moi et le MJ' })
		.click();
	const mine = lea.getByRole('region', { name: 'Passage restreint : moi et le MJ' });
	await expect(mine.getByRole('textbox')).toHaveValue('Il ferme le soir.');
	await mine.getByRole('button', { name: 'Annuler la restriction' }).click();
	await expect(mine).toHaveCount(0);
	await lea.getByRole('button', { name: '🔒 Restreindre…' }).click();
	await lea.getByRole('checkbox', { name: 'Choisir le paragraphe 3' }).check();
	await lea
		.getByRole('group', { name: 'Qui peut voir ces paragraphes ?' })
		.getByRole('button', { name: 'moi et le MJ' })
		.click();
	await lea.getByRole('button', { name: 'Enregistrer' }).click();

	await expect(lea).toHaveURL(entryUrl);
	const article = lea.getByRole('article');
	await expect(article).toContainText('Forgeron du village, ami de Alia et de @Ombre-4K.');
	await expect(article.getByRole('link', { name: 'Alia' })).toHaveCount(2);
	await expect(article.getByRole('link', { name: /Ombre/ })).toHaveCount(0);
	await expect(article).toContainText('🔒 moi et le MJ');

	// Le passage de Tom est toujours là, à sa place ; Tom ne voit pas celui que Léa vient de restreindre.
	await tom.goto(entryUrl);
	await expect(tom.getByRole('article')).toContainText("Il doit de l'argent à Alia.");
	await expect(tom.getByRole('article')).toContainText('Secret-de-Tom-3V.');
	await expect(tom.getByRole('article')).not.toContainText('Il ferme le soir.');

	// L'historique se consulte, sans restauration.
	await lea.goto(`${entryUrl}/historique`);
	await lea.getByRole('list', { name: 'Versions' }).getByRole('link').last().click();
	await expect(lea.getByText('La restauration se fait sur ordinateur.')).toBeVisible();
	await expect(lea.getByRole('button', { name: 'Restaurer cette version' })).toBeHidden();
});

test('corriger une Note sur téléphone, avec le même Conflit que sur ordinateur', async ({ browser }) => {
	test.slow();
	const { lea, tom, worldUrl } = await givenWorld(browser);
	await lea.goto(`${worldUrl}/notes/nouvelle`);
	await lea.getByLabel('Titre').fill('Séance 4');
	await lea.getByLabel('Type', { exact: true }).selectOption('Séance');
	await lea.getByRole('textbox', { name: 'Texte' }).click();
	await lea.keyboard.type('On a vu Alia.');
	await lea.getByRole('button', { name: 'Créer la Note' }).click();
	await expect(lea.getByRole('heading', { level: 1, name: 'Séance 4' })).toBeVisible();
	const noteUrl = lea.url();

	await tom.setViewportSize(phone);
	await tom.goto(noteUrl);
	await tom.getByRole('link', { name: 'Corriger' }).click();
	await tom.getByLabel('Titre').fill('Séance 4 (à Brumeval)');
	await tom.getByRole('textbox', { name: 'Paragraphe 1' }).fill('On a vu @Alia à la forge.');
	await tom.getByRole('button', { name: '🔒 Restreindre…' }).click();
	await tom.getByRole('checkbox', { name: 'Choisir le paragraphe 1' }).check();
	await tom
		.getByRole('group', { name: 'Qui peut voir ces paragraphes ?' })
		.getByRole('button', { name: 'moi et le MJ' })
		.click();

	// Entre-temps, Léa modifie le texte sur ordinateur.
	await lea.goto(`${noteUrl}/modifier`);
	await lea.getByRole('textbox', { name: 'Texte' }).getByText('On a vu Alia.').click();
	await lea.keyboard.press('End');
	await lea.keyboard.type(' Il boitait.');
	await lea.getByRole('button', { name: 'Enregistrer' }).click();
	await expect(lea.getByRole('article')).toContainText('Il boitait.');

	await tom.getByRole('button', { name: 'Enregistrer' }).click();
	await expect(tom.getByRole('heading', { name: "Quelqu'un a enregistré entre-temps" })).toBeVisible();
	await expect(tom.getByRole('list', { name: 'Son texte' })).toContainText('Il boitait.');
	await expect(tom.getByRole('textbox', { name: 'Paragraphe 1' })).toHaveValue('On a vu @Alia à la forge.');
	await expect(tom.getByLabel('Titre')).toHaveValue('Séance 4 (à Brumeval)');
	// La restriction ajoutée avant le Conflit reste la sienne : toujours annulable.
	await expect(
		tom
			.getByRole('region', { name: 'Passage restreint : moi et le MJ' })
			.getByRole('button', { name: 'Annuler la restriction' })
	).toBeVisible();

	await tom.getByRole('button', { name: 'Garder la mienne' }).click();
	await expect(tom).toHaveURL(noteUrl);
	await expect(tom.getByRole('heading', { level: 1, name: 'Séance 4 (à Brumeval)' })).toBeVisible();
	await expect(tom.getByRole('article')).toContainText('On a vu Alia à la forge.');
	await expect(tom.getByRole('article').getByRole('link', { name: 'Alia' })).toBeVisible();
	await expect(tom.getByRole('article')).toContainText('🔒 moi et le MJ');
});
