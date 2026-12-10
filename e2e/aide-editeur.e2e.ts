import { expect, test, type Page } from '@playwright/test';

// L'aide de l'éditeur (spec aide-editeur) : les boutons « @ Mentionner » et « 🔒 Passage
// restreint » de la barre d'outils, et la mention qui dit comment sortir d'un passage.

async function signInAndCreateWorld(page: Page, who: string, world: string) {
	await page.goto('/connexion');
	await page.getByRole('button', { name: who }).click();
	await page.getByLabel('Nom du Monde').fill(world);
	await page.getByRole('button', { name: 'Créer le Monde' }).click();
	await expect(page.getByRole('heading', { level: 1, name: world })).toBeVisible();
}

async function newNote(page: Page, title: string) {
	await page.getByRole('navigation', { name: 'Ce Monde' }).getByRole('link', { name: 'Notes' }).click();
	await page.getByRole('link', { name: 'Nouvelle Note' }).click();
	await page.getByLabel('Titre').fill(title);
	await page.getByLabel('Type', { exact: true }).selectOption('Séance');
	return page.getByRole('textbox', { name: 'Texte' });
}

test('« @ Mentionner » tape `@` au curseur : quelques lettres proposent une Fiche, le choix insère la Mention', async ({
	page
}) => {
	await signInAndCreateWorld(page, 'Camille', 'Les Hautes Terres');
	await page.getByRole('navigation', { name: 'Ce Monde' }).getByRole('link', { name: 'Fiches' }).click();
	await page.getByRole('link', { name: 'Nouvelle Fiche' }).click();
	await page.getByLabel('Nom', { exact: true }).fill('Bren');
	await page.getByLabel('Type', { exact: true }).selectOption('Personnage');
	await page.getByRole('button', { name: 'Créer la Fiche' }).click();
	await expect(page.getByRole('heading', { level: 1, name: 'Bren' })).toBeVisible();

	const editor = await newNote(page, 'Séance 1');
	await editor.click();
	await page.keyboard.type('On croise');
	await page.getByRole('button', { name: '@ Mentionner' }).click();
	// Collé à un mot, le `@` vient après une espace ; le curseur reste dans le texte.
	await expect(editor).toHaveText('On croise @');
	await page.keyboard.type('bre');
	const suggestions = page.getByRole('listbox', { name: 'Mentionner une Fiche' }).getByRole('option');
	await expect(suggestions).toHaveCount(1);
	await suggestions.first().click();
	await page.keyboard.type('au port.');
	await expect(editor).toHaveText('On croise Bren au port.');

	await page.getByRole('button', { name: 'Créer la Note' }).click();
	await expect(page.getByRole('article').getByRole('link', { name: 'Bren' })).toBeVisible();
});

test('« 🔒 Passage restreint » sans sélection, sur une ligne remplie : le passage s’ouvre en dessous, la ligne reste intacte', async ({
	page
}) => {
	await signInAndCreateWorld(page, 'Camille', 'Les Basses Terres');
	const editor = await newNote(page, 'Séance 2');
	await editor.click();
	await page.keyboard.type('La caravane arrive au col.');
	await page.keyboard.press('Enter');
	await page.keyboard.type('La neige tombe.');
	await editor.getByText('La caravane arrive au col.').click();

	const button = page.getByRole('button', { name: '🔒 Passage restreint' });
	await expect(button).toContainText('/');
	await expect(button).toHaveAttribute('aria-keyshortcuts', /Shift\+H/);
	await button.click();
	await page
		.getByRole('dialog', { name: 'Qui peut voir ce passage ?' })
		.getByRole('button', { name: 'le MJ seul' })
		.click();
	await page.keyboard.type('Secret-3F8Z : le guide ment.');

	const passage = editor.locator('section.restricted-passage');
	await expect(passage).toHaveCount(1);
	await expect(passage.getByRole('button', { name: /Passage restreint : le MJ seul/ })).toBeVisible();
	await expect(passage).toContainText('Secret-3F8Z : le guide ment.');
	await expect(passage).not.toContainText('La caravane');
	await expect(editor.locator('p').first()).toHaveText('La caravane arrive au col.');
	await expect(editor.locator('p').last()).toHaveText('La neige tombe.');
});

test('« 🔒 Passage restreint » avec des paragraphes sélectionnés : ils sont restreints comme par la bulle', async ({
	page
}) => {
	await signInAndCreateWorld(page, 'Camille', 'Les Terres Grises');
	const editor = await newNote(page, 'Séance 3');
	await editor.click();
	await page.keyboard.type('La caravane arrive au col.');
	await page.keyboard.press('Enter');
	await page.keyboard.type('Secret-5R1D : le guide ment.');
	await page.keyboard.press('Enter');
	await page.keyboard.type('La neige tombe.');
	await editor.getByText('Secret-5R1D').click({ clickCount: 3 });

	await page.getByRole('button', { name: '🔒 Passage restreint' }).click();
	await page
		.getByRole('dialog', { name: 'Qui peut voir ce passage ?' })
		.getByRole('button', { name: 'le MJ seul' })
		.click();

	const passage = editor.locator('section.restricted-passage');
	await expect(passage).toHaveCount(1);
	await expect(passage).toContainText('Secret-5R1D : le guide ment.');
	await expect(passage).not.toContainText('La caravane');
	await expect(passage).not.toContainText('La neige');
});

test('dans un passage, le bouton est désactivé et une mention dit comment en sortir ; elle disparaît dehors et à la lecture', async ({
	page
}) => {
	await signInAndCreateWorld(page, 'Camille', 'Les Terres Noires');
	const editor = await newNote(page, 'Séance 4');
	await editor.click();
	await page.keyboard.type('La caravane arrive au col.');
	await page.keyboard.press('Enter');
	await page.keyboard.type('/');
	await page.keyboard.press('Enter');
	await page.keyboard.type('Secret-8W6T : le guide ment.');

	const button = page.getByRole('button', { name: '🔒 Passage restreint' });
	const hint = 'Entrée sur une ligne vide pour sortir du passage';
	const passage = editor.locator('section.restricted-passage');
	await expect(button).toBeDisabled();
	await expect(passage.getByText(hint)).toBeVisible();

	await page.keyboard.press('Enter');
	await page.keyboard.press('Enter');
	await page.keyboard.type('La neige tombe.');
	await expect(passage).not.toContainText('La neige');
	await expect(page.getByText(hint)).toBeHidden();
	await expect(button).toBeEnabled();

	// De retour dans le passage, la mention revient ; elle ne part pas avec le texte.
	await editor.getByText('Secret-8W6T').click();
	await expect(passage.getByText(hint)).toBeVisible();
	// Hors de l'éditeur, elle s'efface.
	await page.getByLabel('Titre').click();
	await expect(passage.getByText(hint)).toBeHidden();
	await page.getByRole('button', { name: 'Créer la Note' }).click();
	await expect(page.getByRole('article')).toContainText('Secret-8W6T');
	await expect(page.getByText(hint)).toHaveCount(0);
});
