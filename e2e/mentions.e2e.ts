import { expect, test, type Page } from '@playwright/test';

async function signInAndCreateWorld(page: Page, who: string, world: string) {
	await page.goto('/connexion');
	await page.getByRole('button', { name: who }).click();
	await page.getByLabel('Nom du Monde').fill(world);
	await page.getByRole('button', { name: 'Créer le Monde' }).click();
	await expect(page.getByRole('heading', { level: 1, name: world })).toBeVisible();
}

async function createEntry(page: Page, name: string, alias: string) {
	await page.getByRole('navigation', { name: 'Ce Monde' }).getByRole('link', { name: 'Fiches' }).click();
	await page.getByRole('link', { name: 'Nouvelle Fiche' }).click();
	await page.getByLabel('Nom', { exact: true }).fill(name);
	await page.getByLabel('Type', { exact: true }).selectOption('Personnage');
	await page.getByRole('button', { name: 'Ajouter un Alias' }).click();
	await page.keyboard.type(alias);
	await page.getByRole('button', { name: 'Créer la Fiche' }).click();
	await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
}

test('mentionner une Fiche par son Alias : `@forg` insère « Bren », un lien, et la Note paraît sur la page de Bren', async ({
	page
}) => {
	await signInAndCreateWorld(page, 'Camille', 'Les Forges Lointaines');
	await createEntry(page, 'Bren', 'le Forgeron');
	await createEntry(page, 'Aldric', 'le Capitaine');

	await page.getByRole('navigation', { name: 'Ce Monde' }).getByRole('link', { name: 'Notes' }).click();
	await page.getByRole('link', { name: 'Nouvelle Note' }).click();
	await page.getByLabel('Titre').fill('Séance 3');
	await page.getByLabel('Type', { exact: true }).selectOption('Séance');
	await page.getByRole('textbox', { name: 'Texte' }).click();
	await page.keyboard.type('On croise @forg');

	// Les suggestions : nom, Type et Alias trouvé ; Entrée insère le nom de la Fiche.
	const suggestions = page.getByRole('listbox', { name: 'Mentionner une Fiche' }).getByRole('option');
	await expect(suggestions).toHaveCount(1);
	await expect(suggestions.first()).toHaveText(/Bren\s*Personnage\s*alias le Forgeron/);
	await page.keyboard.press('Enter');
	await expect(page.getByRole('listbox', { name: 'Mentionner une Fiche' })).toBeHidden();
	await page.keyboard.type('au port.');
	await expect(page.getByRole('textbox', { name: 'Texte' })).toHaveText('On croise Bren au port.');

	// Rien ne correspond : aucune Fiche proposée.
	await page.keyboard.type(' @zzz');
	await expect(page.getByText('Aucune Fiche pour « zzz »')).toBeVisible();
	await page.keyboard.press('Escape');
	for (const _ of ' @zzz') await page.keyboard.press('Backspace');

	await page.getByRole('button', { name: 'Créer la Note' }).click();
	await expect(page.getByRole('heading', { level: 1, name: 'Séance 3' })).toBeVisible();

	// À la lecture, la Mention est un lien vers la Fiche.
	await expect(page.getByRole('article')).toHaveText('On croise Bren au port.');
	await page.getByRole('article').getByRole('link', { name: 'Bren' }).click();
	await expect(page.getByRole('heading', { level: 1, name: 'Bren' })).toBeVisible();

	// La page de la Fiche liste la Note qui la mentionne, dans son onglet.
	await page.getByRole('tab', { name: 'Notes qui la mentionnent (1)' }).click();
	const mentionedIn = page.getByRole('list', { name: 'Notes qui la mentionnent' });
	await expect(mentionedIn.getByRole('link')).toHaveText(['Séance 3']);
	await mentionedIn.getByRole('link', { name: 'Séance 3' }).click();
	await expect(page.getByRole('heading', { level: 1, name: 'Séance 3' })).toBeVisible();
});
