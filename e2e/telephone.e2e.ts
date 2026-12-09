import { expect, test, type Page } from '@playwright/test';
import sharp from 'sharp';

const desktop = { width: 1280, height: 800 };
const phone = { width: 390, height: 800 };

async function signInAs(page: Page, name: string) {
	await page.goto('/connexion');
	await page.getByRole('button', { name }).click();
	await expect(page.getByRole('heading', { name: 'Mes Mondes' })).toBeVisible();
}

async function createWorld(page: Page, name: string) {
	await page.getByLabel('Nom du Monde').fill(name);
	await page.getByRole('button', { name: 'Créer le Monde' }).click();
	await expect(page.getByRole('heading', { level: 1, name })).toBeAttached();
	return page.url();
}

async function createEntry(page: Page, worldUrl: string, name: string, alias?: string) {
	await page.goto(`${worldUrl}/fiches/nouvelle`);
	await page.getByLabel('Nom', { exact: true }).fill(name);
	await page.getByLabel('Type', { exact: true }).selectOption('Personnage');
	if (alias) {
		await page.getByRole('button', { name: 'Ajouter un Alias' }).click();
		await page.keyboard.type(alias);
	}
	await page.getByRole('button', { name: 'Créer la Fiche' }).click();
	await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
	return page.url();
}

async function relate(page: Page, entryUrl: string, other: string, label: string, visibility: string) {
	await page.goto(`${entryUrl}/relier`);
	await page.getByLabel('Autre Fiche').selectOption({ label: other });
	await page.getByLabel('Libellé', { exact: true }).fill(label);
	await page.getByRole('radio', { name: visibility, exact: true }).check();
	await page.getByRole('button', { name: 'Créer la Relation' }).click();
	await expect(page).toHaveURL(`${entryUrl}?onglet=relations`);
}

/** Camille (MJ) prépare un Monde où Léa est entrée : Bren, illustré, relié à Alia pour tous et au Port pour le MJ seul, et mentionné par une Note. */
async function givenWorldForTheSession(page: Page) {
	await page.setViewportSize(desktop);
	await signInAs(page, 'Léa');
	await createWorld(page, 'Le Val Second');
	await signInAs(page, 'Camille');
	const worldUrl = await createWorld(page, 'Les Rives Hautes');
	const invite = await page.getByLabel('Invitation').inputValue();

	const brenUrl = await createEntry(page, worldUrl, 'Bren', 'le Forgeron');
	await createEntry(page, worldUrl, 'Alia');
	await createEntry(page, worldUrl, 'Port-Secret-9Z');
	await relate(page, brenUrl, 'Alia', 'frère de', 'tout le Monde');
	await relate(page, brenUrl, 'Port-Secret-9Z', 'contrebandier de', 'le MJ seul');

	await page.goto(`${brenUrl}/illustration`);
	const picture = await sharp({ create: { width: 800, height: 500, channels: 3, background: '#4a2a5e' } })
		.png()
		.toBuffer();
	await page
		.getByLabel('Illustration', { exact: true })
		.setInputFiles({ name: 'bren.png', mimeType: 'image/png', buffer: picture });
	await page.getByRole('button', { name: "Envoyer l'Illustration" }).click();
	await expect(page).toHaveURL(brenUrl);

	await page.goto(`${worldUrl}/notes/nouvelle`);
	await page.getByLabel('Titre').fill('Séance 3');
	await page.getByLabel('Type', { exact: true }).selectOption('Séance');
	await page.getByRole('textbox', { name: 'Texte' }).click();
	await page.keyboard.type('On croise @forg');
	await expect(page.getByRole('listbox', { name: 'Mentionner une Fiche' }).getByRole('option')).toHaveCount(1);
	await page.keyboard.press('Enter');
	await page.getByRole('button', { name: 'Créer la Note' }).click();
	await expect(page.getByRole('heading', { level: 1, name: 'Séance 3' })).toBeVisible();

	await signInAs(page, 'Léa');
	await page.goto(invite);
	await page.getByRole('button', { name: 'Entrer dans le Monde' }).click();
	await expect(page).toHaveURL(worldUrl);
	return { worldUrl, brenUrl };
}

test('consulter sur téléphone : accueil de recherche, page de Fiche à onglets, bouton rond, retour et changement de Monde', async ({
	page
}) => {
	const { worldUrl, brenUrl } = await givenWorldForTheSession(page);
	await page.setViewportSize(phone);

	// L'accueil : un grand champ de recherche, les Fiches vues récemment, des raccourcis pour parcourir.
	await page.goto(worldUrl);
	await expect(page.getByRole('heading', { name: /Que cherches-tu/ })).toBeVisible();
	await expect(page.getByText('Aucune Fiche vue récemment.')).toBeVisible();
	await expect(page.getByRole('combobox', { name: 'Rechercher' })).toBeHidden();
	await expect(page.getByRole('link', { name: 'Rechercher' })).toBeHidden();
	const browse = page.getByRole('navigation', { name: 'Parcourir' });
	await expect(browse.getByRole('link')).toHaveText([
		'Personnage',
		'Lieu',
		'Faction',
		'Objet',
		'Événement',
		'Notes',
		'Frise'
	]);

	// Par Type, puis la page de Bren : Illustration en tête, nom, Type, Alias, puis les blocs.
	await browse.getByRole('link', { name: 'Personnage' }).click();
	await page.getByRole('link', { name: 'Bren', exact: true }).click();
	await expect(page).toHaveURL(brenUrl);
	const illustration = page.getByRole('img', { name: 'Illustration de Bren' });
	const name = page.getByRole('heading', { level: 1, name: 'Bren' });
	await expect(illustration).toBeVisible();
	expect((await illustration.boundingBox())!.width).toBe(phone.width);
	expect((await illustration.boundingBox())!.y).toBeLessThan((await name.boundingBox())!.y);
	await expect(page.getByRole('list', { name: 'Alias' })).toHaveText('le Forgeron');

	// Le Texte d'abord, Relations et Notes dans leurs onglets. Les nombres ne comptent que ce que Léa voit.
	await expect(page.getByRole('tab', { name: 'Texte' })).toHaveAttribute('aria-selected', 'true');
	const relations = page.getByRole('list', { name: 'Relations' });
	await expect(relations).toBeHidden();
	await page.getByRole('tab', { name: 'Relations (1)' }).click();
	await expect(relations.getByRole('listitem')).toHaveCount(1);
	await expect(relations).toContainText('frère de Alia');
	const mentionedIn = page.getByRole('list', { name: 'Notes qui la mentionnent' });
	await expect(mentionedIn).toBeHidden();
	await page.getByRole('tab', { name: 'Notes qui la mentionnent (1)' }).click();
	await expect(mentionedIn.getByRole('link')).toHaveText(['Séance 3']);
	expect(await page.content()).not.toContain('Port-Secret-9Z');

	// La flèche revient à l'écran précédent.
	await page.getByRole('link', { name: 'Retour' }).click();
	await expect(page.getByRole('heading', { level: 1, name: 'Fiches : Personnage' })).toBeVisible();

	// Le bouton rond ouvre la recherche plein écran : avant la frappe, les Fiches vues récemment.
	await page.getByRole('link', { name: 'Rechercher' }).click();
	const search = page.getByRole('dialog', { name: 'Rechercher dans Les Rives Hautes' });
	await expect(search).toBeVisible();
	await expect(search.getByRole('combobox', { name: 'Rechercher' })).toBeFocused();
	await expect(search.getByRole('list', { name: 'Fiches vues récemment' }).getByRole('link')).toHaveText([/Bren/]);
	// Le retour la referme, sans quitter la page.
	await page.goBack();
	await expect(search).toBeHidden();
	await expect(page.getByRole('heading', { level: 1, name: 'Fiches : Personnage' })).toBeVisible();

	// Pendant la frappe, les résultats ; en toucher un ouvre la Fiche.
	await page.getByRole('link', { name: 'Rechercher' }).click();
	await page.keyboard.type('ali');
	const options = search.getByRole('listbox', { name: 'Résultats' }).getByRole('option');
	await expect(options).toHaveCount(1);
	await expect(search.getByRole('list', { name: 'Fiches vues récemment' })).toBeHidden();
	// Ranger le clavier ne retire pas les résultats.
	await search.getByRole('combobox', { name: 'Rechercher' }).blur();
	await expect(options).toHaveCount(1);
	await options.first().click();
	await expect(page.getByRole('heading', { level: 1, name: 'Alia' })).toBeVisible();
	await expect(search).toBeHidden();
	await expect(page.getByRole('tab', { name: 'Relations (1)' })).toBeVisible();
	await expect(page.getByRole('tab', { name: 'Notes qui la mentionnent (0)' })).toBeVisible();

	// Fermer la recherche par sa croix.
	await page.getByRole('link', { name: 'Rechercher' }).click();
	await search.getByRole('button', { name: 'Fermer la recherche' }).click();
	await expect(search).toBeHidden();

	// À l'accueil (bouton en haut), les Fiches vues récemment, la dernière d'abord, gardées par Monde.
	await page.getByRole('link', { name: 'Accueil du Monde' }).click();
	await expect(page).toHaveURL(worldUrl);
	await expect(page.getByRole('list', { name: 'Fiches vues récemment' }).getByRole('link')).toHaveText([
		/Alia/,
		/Bren/
	]);

	// Changer de Monde en touchant son nom en haut.
	await page.getByLabel('Changer de Monde').click();
	await page.getByRole('navigation', { name: 'Mes Mondes' }).getByRole('link', { name: 'Le Val Second' }).click();
	await expect(page.getByRole('heading', { level: 1, name: 'Le Val Second' })).toBeAttached();
	await expect(page.getByText('Aucune Fiche vue récemment.')).toBeVisible();

	// Le MJ voit aussi la Relation réservée au MJ, et la compte.
	await signInAs(page, 'Camille');
	await page.goto(brenUrl);
	await expect(page.getByRole('tab', { name: 'Relations (2)' })).toBeVisible();
});

test('sur ordinateur, la page de Fiche a ses Notes dans un onglet et le bouton rond reste caché', async ({ page }) => {
	const { brenUrl } = await givenWorldForTheSession(page);
	await page.goto(brenUrl);
	await page.getByRole('tab', { name: 'Notes qui la mentionnent (1)' }).click();
	await expect(page.getByRole('list', { name: 'Notes qui la mentionnent' }).getByRole('link')).toHaveText(['Séance 3']);
	await expect(page.getByRole('link', { name: 'Rechercher' })).toBeHidden();
	await expect(page.getByRole('combobox', { name: 'Rechercher' })).toBeVisible();
});
