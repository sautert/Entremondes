import { expect, test, type Page } from '@playwright/test';

// La Datation d'une Fiche (spec Frise) : réglée dans le formulaire, montrée sous le nom.

const phone = { width: 390, height: 800 };

async function signInAndCreateWorld(page: Page, who: string, world: string) {
	await page.goto('/connexion');
	await page.getByRole('button', { name: who }).click();
	await page.getByLabel('Nom du Monde').fill(world);
	await page.getByRole('button', { name: 'Créer le Monde' }).click();
	await expect(page.getByRole('heading', { level: 1, name: world })).toBeVisible();
}

test('dater une Fiche : aperçu, refus, affichage sous le nom, historique, et « Corriger » qui la garde', async ({
	page
}) => {
	await signInAndCreateWorld(page, 'Camille', 'Les Cendres de Valmor');
	await page.goto(`${page.url()}/fiches/nouvelle`);
	await page.getByLabel('Nom', { exact: true }).fill('La guerre des Cendres');
	await page.getByLabel('Type', { exact: true }).selectOption('Événement');

	// Une période, avec un aperçu qui suit la saisie, et un jour qui n'existe pas.
	await page.getByLabel('Place sur la Frise').selectOption('Une période');
	const start = page.getByRole('group', { name: 'Début' });
	const end = page.getByRole('group', { name: 'Fin' });
	await start.getByLabel('Année').fill('250');
	await start.getByLabel('vers').check();
	await end.getByLabel('Année').fill('312');
	await end.getByLabel('Mois').selectOption('avril');
	await end.getByLabel('Jour').fill('31');
	await expect(page.getByText("Ce jour n'existe pas dans ce mois.")).toBeVisible();
	await page.getByRole('button', { name: 'Créer la Fiche' }).click();
	await expect(page.getByRole('alert')).toHaveText("Ce jour n'existe pas dans ce mois.");

	// Le formulaire réaffiché garde la saisie ; on corrige.
	await expect(page.getByRole('group', { name: 'Fin' }).getByLabel('Jour')).toHaveValue('31');
	await page.getByRole('group', { name: 'Fin' }).getByLabel('Mois').selectOption('mai');
	await page.getByRole('group', { name: 'Fin' }).getByLabel('Jour').fill('3');
	await expect(page.getByTestId('apercu-datation')).toHaveText('vers 250 – 3 mai 312');
	await page.getByRole('button', { name: 'Créer la Fiche' }).click();

	await expect(page.getByRole('heading', { level: 1, name: 'La guerre des Cendres' })).toBeVisible();
	await expect(page.getByText('vers 250 – 3 mai 312')).toBeVisible();
	const entryUrl = page.url();

	// Une période en cours, puis l'historique.
	await page.getByRole('link', { name: 'Modifier' }).click();
	await expect(page.getByLabel('Place sur la Frise')).toHaveValue('period');
	await page.getByLabel('Place sur la Frise').selectOption('Une période en cours');
	await page.getByRole('group', { name: 'Début' }).getByLabel('vers').uncheck();
	await page.getByRole('group', { name: 'Début' }).getByLabel('Année').fill('312');
	await expect(page.getByTestId('apercu-datation')).toHaveText('depuis 312');
	await page.getByRole('button', { name: 'Enregistrer' }).click();
	await expect(page).toHaveURL(entryUrl);
	await expect(page.getByText('depuis 312')).toBeVisible();

	await page.goto(`${entryUrl}/historique`);
	await expect(page.getByRole('list', { name: 'Versions' }).getByRole('listitem').first()).toContainText('Datation');
	await page.getByRole('list', { name: 'Versions' }).getByRole('link').last().click();
	await expect(page.getByText('vers 250 – 3 mai 312')).toBeVisible();

	// Sur téléphone, « Corriger » ne touche pas la Datation.
	await page.setViewportSize(phone);
	await page.goto(`${entryUrl}/corriger`);
	await expect(page.getByLabel('Place sur la Frise')).toHaveCount(0);
	await page.getByRole('textbox', { name: 'Paragraphe 1' }).fill('Elle dure encore.');
	await page.getByRole('button', { name: 'Enregistrer' }).click();
	await expect(page).toHaveURL(entryUrl);
	await expect(page.getByRole('article')).toContainText('Elle dure encore.');
	await expect(page.getByText('depuis 312')).toBeVisible();
});

test('seules les Fiches « Personnage » et « Événement » ont une Datation', async ({ page }) => {
	await signInAndCreateWorld(page, 'Camille', 'Les Plaines de Sel');
	await page.goto(`${page.url()}/fiches/nouvelle`);
	const type = page.getByLabel('Type', { exact: true });
	const place = page.getByLabel('Place sur la Frise');

	// Le champ suit le Type choisi.
	await expect(place).toHaveCount(0);
	await type.selectOption('Lieu');
	await expect(place).toHaveCount(0);
	await type.selectOption('Personnage');
	await expect(place).toBeVisible();
	await type.selectOption('Nouveau Type…');
	await expect(place).toHaveCount(0);
	await type.selectOption('Événement');
	await page.getByLabel('Nom', { exact: true }).fill('La crue');
	await place.selectOption('Un instant');
	await page.getByRole('group', { name: 'Date' }).getByLabel('Année').fill('480');
	await page.getByRole('button', { name: 'Créer la Fiche' }).click();
	await expect(page.getByRole('heading', { level: 1, name: 'La crue' })).toBeVisible();
	await expect(page.getByText('480', { exact: true })).toBeVisible();
	const entryUrl = page.url();

	// Passée à un autre Type, la Fiche perd sa Datation.
	await page.goto(`${entryUrl}/modifier`);
	await expect(place).toHaveValue('instant');
	await type.selectOption('Lieu');
	await expect(place).toHaveCount(0);
	await page.getByRole('button', { name: 'Enregistrer' }).click();
	await expect(page).toHaveURL(entryUrl);
	await expect(page.getByRole('link', { name: 'Lieu', exact: true })).toBeVisible();
	await expect(page.getByText('480', { exact: true })).toHaveCount(0);
});
