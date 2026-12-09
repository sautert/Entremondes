import { expect, test, type Page } from '@playwright/test';

// La page Frise (spec Frise) : les Fiches datées, de la plus ancienne en haut, par siècle.

const phone = { width: 390, height: 800 };

async function signInAndCreateWorld(page: Page, who: string, world: string) {
	await page.goto('/connexion');
	await page.getByRole('button', { name: who }).click();
	await page.getByLabel('Nom du Monde').fill(world);
	await page.getByRole('button', { name: 'Créer le Monde' }).click();
	await expect(page.getByRole('heading', { level: 1, name: world })).toBeVisible();
	return page.url();
}

/** Crée une Fiche « Événement », datée d'un instant (année, et mois facultatif). */
async function createDatedEntry(page: Page, worldUrl: string, name: string, year: number, month?: string) {
	await page.goto(`${worldUrl}/fiches/nouvelle`);
	await page.getByLabel('Nom', { exact: true }).fill(name);
	await page.getByLabel('Type', { exact: true }).selectOption('Événement');
	await page.getByLabel('Place sur la Frise').selectOption('Un instant');
	const date = page.getByRole('group', { name: 'Date' });
	await date.getByLabel('Année').fill(String(year));
	if (month) await date.getByLabel('Mois').selectOption(month);
	await page.getByRole('button', { name: 'Créer la Fiche' }).click();
	await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
}

test('la Frise : vide, puis les faits dans l’ordre, par siècle, avec un aller-retour vers la Fiche', async ({
	page
}) => {
	const worldUrl = await signInAndCreateWorld(page, 'Camille', 'Les Chroniques de Valmor');

	// Une Frise vide explique comment dater une Fiche.
	await page.getByRole('navigation', { name: 'Ce Monde' }).getByRole('link', { name: 'Frise' }).click();
	await expect(page).toHaveURL(`${worldUrl}/frise`);
	await expect(page.getByRole('heading', { level: 1, name: 'Frise' })).toBeVisible();
	await expect(page.getByText('Aucun fait sur la Frise pour l’instant.')).toBeVisible();

	await createDatedEntry(page, worldUrl, 'Le siège de Valmor', 312, 'mai');
	await createDatedEntry(page, worldUrl, 'La Chute de Valmor', 250);
	await createDatedEntry(page, worldUrl, 'La guerre des Cendres', 312);

	await page.goto(`${worldUrl}/frise`);
	// Chaque siècle est une région, titrée par son repère, avec la liste de ses faits.
	const facts = page.getByRole('main').getByRole('region').getByRole('listitem');
	await expect(facts).toHaveText([
		/250\s*La Chute de Valmor\s*Événement/,
		/312\s*La guerre des Cendres\s*Événement/,
		/mai 312\s*Le siège de Valmor\s*Événement/
	]);

	// Les repères de siècle, et la liste des siècles présents qui y saute.
	const centuries = page.getByRole('navigation', { name: 'Siècles' }).getByRole('link');
	await expect(centuries).toHaveText(['200 – 299', '300 – 399']);
	await centuries.last().click();
	await expect(page).toHaveURL(`${worldUrl}/frise#siecle-300`);
	await expect(page.getByRole('heading', { level: 2, name: '300 – 399' })).toBeInViewport();

	// De la Frise à la Fiche, et de la Fiche à son fait sur la Frise.
	await page.getByRole('link', { name: 'Le siège de Valmor' }).click();
	await expect(page.getByRole('heading', { level: 1, name: 'Le siège de Valmor' })).toBeVisible();
	const entryId = page.url().split('/').at(-1);
	await page.getByRole('link', { name: 'mai 312' }).click();
	await expect(page).toHaveURL(`${worldUrl}/frise#fait-${entryId}`);
	await expect(page.locator(`#fait-${entryId}`)).toContainText('Le siège de Valmor');

	// Sur téléphone, le raccourci « Frise » de l'accueil du Monde.
	await page.setViewportSize(phone);
	await page.goto(worldUrl);
	await page.getByRole('navigation', { name: 'Parcourir' }).getByRole('link', { name: 'Frise' }).click();
	await expect(page).toHaveURL(`${worldUrl}/frise`);
	await expect(facts).toHaveCount(3);
});

test('la Frise filtrée par période, à sa propre adresse, aussi sur téléphone', async ({ page }) => {
	const worldUrl = await signInAndCreateWorld(page, 'Camille', 'Les Chroniques du filtre');
	await createDatedEntry(page, worldUrl, 'La fondation', -120);
	await createDatedEntry(page, worldUrl, 'La Chute de Valmor', 250);
	await createDatedEntry(page, worldUrl, 'Le siège de Valmor', 312, 'mai');
	await createDatedEntry(page, worldUrl, 'Le couronnement', 612);

	await page.goto(`${worldUrl}/frise`);
	const facts = page.getByRole('main').getByRole('region').getByRole('listitem');
	const centuries = page.getByRole('navigation', { name: 'Siècles' }).getByRole('link');
	await expect(facts).toHaveCount(4);

	// « De l'an X à l'an Y » : le filtre a sa propre adresse.
	const filter = page.getByRole('search', { name: 'Période' });
	await filter.getByLabel('De l’an').fill('200');
	await filter.getByLabel('à l’an').fill('399');
	await filter.getByRole('button', { name: 'Filtrer' }).click();
	await expect(page).toHaveURL(`${worldUrl}/frise?de=200&a=399`);
	await expect(facts).toHaveText([/La Chute de Valmor/, /Le siège de Valmor/]);
	await expect(centuries).toHaveText(['200 – 299', '300 – 399']);

	// Une seule borne suffit ; une valeur non entière est ignorée.
	await page.goto(`${worldUrl}/frise?de=300&a=abc`);
	await expect(facts).toHaveText([/Le siège de Valmor/, /Le couronnement/]);
	await expect(page.getByRole('search', { name: 'Période' }).getByLabel('De l’an')).toHaveValue('300');

	// Un filtre sans résultat a son message.
	await page.goto(`${worldUrl}/frise?de=1000`);
	await expect(page.getByText('Aucun fait sur la Frise dans cette période.')).toBeVisible();
	await expect(centuries).toHaveCount(0);

	// Tout voir de nouveau.
	await page.getByRole('link', { name: 'Toute la Frise' }).click();
	await expect(page).toHaveURL(`${worldUrl}/frise`);
	await expect(facts).toHaveCount(4);

	// Sur téléphone aussi.
	await page.setViewportSize(phone);
	await filter.getByLabel('à l’an').fill('0');
	await filter.getByRole('button', { name: 'Filtrer' }).click();
	await expect(page).toHaveURL(`${worldUrl}/frise?a=0`);
	await expect(facts).toHaveText([/La fondation/]);
});

test('l’ordre manuel : monter et descendre un fait parmi ceux de son rang, sur ordinateur seulement', async ({
	page
}) => {
	const worldUrl = await signInAndCreateWorld(page, 'Camille', 'Les Annales de Port-Sel');
	await createDatedEntry(page, worldUrl, 'La fondation', 250);
	await createDatedEntry(page, worldUrl, 'Le traité', 312);
	await createDatedEntry(page, worldUrl, 'La révolte', 312);

	await page.goto(`${worldUrl}/frise`);
	const facts = page.getByRole('main').getByRole('region').getByRole('listitem');
	// Seulement là où un voisin de même rang le permet.
	await expect(facts.getByRole('button')).toHaveCount(2);
	await expect(page.getByRole('button', { name: 'Descendre « Le traité »' })).toBeVisible();
	await expect(page.getByRole('button', { name: 'Monter « La révolte »' })).toBeVisible();

	await page.getByRole('button', { name: 'Monter « La révolte »' }).click();
	await expect(facts).toHaveText([/La fondation/, /La révolte/, /Le traité/]);
	await expect(page).toHaveURL(new RegExp(`${worldUrl}/frise#fait-`));
	await page.getByRole('button', { name: 'Monter « Le traité »' }).click();
	await expect(facts).toHaveText([/La fondation/, /Le traité/, /La révolte/]);

	// Un filtre de période peut cacher un voisin de même rang : pas de flèches tant qu'il est actif.
	await page.goto(`${worldUrl}/frise?de=300`);
	await expect(facts).toHaveText([/Le traité/, /La révolte/]);
	await expect(page.getByRole('button', { name: /^Monter|^Descendre/ })).toHaveCount(0);
	await expect(page.getByText('Pour changer l’ordre des faits, affiche toute la Frise.')).toBeVisible();

	// Sur téléphone, on consulte seulement.
	await page.setViewportSize(phone);
	await page.goto(`${worldUrl}/frise`);
	await expect(facts).toHaveCount(3);
	await expect(page.getByRole('button', { name: /^Monter|^Descendre/ })).toHaveCount(0);
});
