import { expect, test, type Page } from '@playwright/test';

async function signInAndCreateWorld(page: Page, who: string, world: string) {
	await page.goto('/connexion');
	await page.getByRole('button', { name: who }).click();
	await page.getByLabel('Nom du Monde').fill(world);
	await page.getByRole('button', { name: 'Créer le Monde' }).click();
	await expect(page.getByRole('heading', { level: 1, name: world })).toBeVisible();
}

async function createEntry(page: Page, name: string, alias: string, body: string) {
	await page.getByRole('navigation', { name: 'Ce Monde' }).getByRole('link', { name: 'Fiches' }).click();
	await page.getByRole('link', { name: 'Nouvelle Fiche' }).click();
	await page.getByLabel('Nom', { exact: true }).fill(name);
	await page.getByLabel('Type', { exact: true }).selectOption('Personnage');
	await page.getByRole('button', { name: 'Ajouter un Alias' }).click();
	await page.keyboard.type(alias);
	await page.getByRole('textbox', { name: 'Texte' }).click();
	await page.keyboard.type(body);
	await page.getByRole('button', { name: 'Créer la Fiche' }).click();
	await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
}

test('chercher depuis l’en-tête : `/` et Ctrl+K, liste déroulante, page de résultats à son adresse, rien trouvé', async ({
	page
}) => {
	await signInAndCreateWorld(page, 'Camille', 'Les Forges Lointaines');
	await createEntry(page, 'Bren', 'le Forgeron', 'Il vit près du port.');
	await createEntry(page, 'Éléonore', 'la Capitaine', 'Elle commande le Forgeron des mers.');

	const search = page.getByRole('combobox', { name: 'Rechercher' });

	// `/` ouvre la recherche ; la liste paraît après une courte pause, mot surligné.
	await page.locator('body').press('/');
	await expect(search).toBeFocused();
	await page.keyboard.type('f');
	await expect(page.getByRole('listbox', { name: 'Résultats' })).toBeHidden();
	await page.keyboard.type('org');
	const options = page.getByRole('listbox', { name: 'Résultats' }).getByRole('option');
	await expect(options).toHaveCount(2);
	await expect(options.first()).toContainText('Bren');
	await expect(options.first()).toContainText('alias le Forgeron');
	await expect(options.first().locator('mark')).toHaveText('Forgeron');
	await expect(options.nth(1)).toContainText('Éléonore');
	await expect(options.nth(1)).toContainText('Elle commande le Forgeron des mers.');

	// Les flèches puis Entrée ouvrent un résultat.
	await page.keyboard.press('ArrowDown');
	await page.keyboard.press('Enter');
	await expect(page.getByRole('heading', { level: 1, name: 'Bren' })).toBeVisible();

	// Ctrl+K, même depuis le texte d'une Fiche en cours d'écriture ; Entrée ouvre la page de résultats.
	await page.getByRole('link', { name: 'Modifier' }).click();
	await page.getByRole('textbox', { name: 'Texte' }).click();
	await page.keyboard.press('Control+k');
	await expect(search).toBeFocused();
	await page.keyboard.type('eleo');
	await expect(options).toHaveCount(1);
	await page.keyboard.press('Enter');
	await expect(page).toHaveURL(/\/recherche\?q=eleo$/);
	await expect(page.getByRole('heading', { level: 1, name: 'Recherche' })).toBeVisible();
	await expect(page.getByText('1 résultat pour « eleo »')).toBeVisible();
	await expect(page.getByRole('list', { name: 'Fiches trouvées' }).getByRole('link')).toHaveText(/Éléonore/);
	await expect(search).toHaveValue('eleo');

	// La page de résultats a sa propre adresse : on peut y revenir directement.
	await page.goto(page.url().replace('eleo', 'zzz'));
	await expect(page.getByText('Rien trouvé pour « zzz »')).toBeVisible();

	// Dans la liste déroulante aussi.
	await search.fill('');
	await search.pressSequentially('zzz');
	await expect(page.getByText('Rien trouvé pour « zzz »')).toHaveCount(2);
});
