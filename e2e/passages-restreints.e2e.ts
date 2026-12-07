import { expect, test, type Page } from '@playwright/test';

async function signInAs(page: Page, name: string) {
	await page.goto('/connexion');
	await page.getByRole('button', { name }).click();
	await expect(page.getByRole('heading', { name: 'Mes Mondes' })).toBeVisible();
}

async function join(page: Page, invite: string, who: string) {
	await signInAs(page, who);
	await page.goto(invite);
	await page.getByRole('button', { name: 'Entrer dans le Monde' }).click();
}

test("restreindre un paragraphe par la bulle : un autre Membre n'en voit rien, même en enregistrant", async ({
	page
}) => {
	await signInAs(page, 'Camille');
	await page.getByLabel('Nom du Monde').fill('Les Brumes');
	await page.getByRole('button', { name: 'Créer le Monde' }).click();
	const worldUrl = page.url();
	const invite = await page.getByLabel('Invitation').inputValue();
	await join(page, invite, 'Tom');
	await join(page, invite, 'Sam');
	await join(page, invite, 'Léa');

	// Léa écrit trois paragraphes et restreint celui du milieu à Tom et au MJ.
	await page.goto(`${worldUrl}/fiches/nouvelle`);
	await page.getByLabel('Nom', { exact: true }).fill('Bren');
	await page.getByLabel('Type', { exact: true }).selectOption('Personnage');
	const editor = page.getByRole('textbox', { name: 'Texte' });
	await editor.click();
	await page.keyboard.type('Bren tient la forge.');
	await page.keyboard.press('Enter');
	await page.keyboard.type('Secret-7Q2X : il porte la bague.');
	await page.keyboard.press('Enter');
	await page.keyboard.type('Il ferme le soir.');
	await editor.getByText('Secret-7Q2X').click({ clickCount: 3 });
	await page.getByRole('button', { name: '🔒 Restreindre' }).click();
	await page.getByRole('dialog', { name: 'Qui peut voir ce passage ?' }).getByRole('button', { name: 'moi, Tom et le MJ' }).click();
	await expect(editor.getByRole('button', { name: /Passage restreint : moi, Tom et le MJ/ })).toBeVisible();
	await page.getByRole('button', { name: 'Créer la Fiche' }).click();
	const entryUrl = page.url();
	await expect(page.getByRole('article')).toContainText('🔒 moi, Tom et le MJ');
	await expect(page.getByRole('article')).toContainText('Secret-7Q2X');

	await signInAs(page, 'Tom');
	await page.goto(entryUrl);
	await expect(page.getByRole('article')).toContainText('🔒 Léa, moi et le MJ');
	await expect(page.getByRole('article')).toContainText('Secret-7Q2X');

	// Sam ne voit rien, ni à l'écran ni dans la page reçue, et enregistre sans rien effacer.
	await signInAs(page, 'Sam');
	await page.goto(entryUrl);
	await expect(page.getByRole('article')).toContainText('Bren tient la forge.');
	expect(await page.content()).not.toContain('Secret-7Q2X');
	expect(await page.content()).not.toContain('🔒');
	await page.getByRole('link', { name: 'Modifier' }).click();
	await expect(page.getByRole('textbox', { name: 'Texte' })).toContainText('Il ferme le soir.');
	expect(await page.content()).not.toContain('Secret-7Q2X');
	await page.getByRole('textbox', { name: 'Texte' }).getByText('Il ferme le soir.').click();
	await page.keyboard.press('End');
	await page.keyboard.type(' Et ouvre à l’aube.');
	await page.getByRole('button', { name: 'Enregistrer' }).click();
	await expect(page.getByRole('article')).toContainText('Et ouvre à l’aube.');
	expect(await page.content()).not.toContain('Secret-7Q2X');

	// Léa retrouve son passage à sa place, puis en lève la restriction par l'étiquette.
	await signInAs(page, 'Léa');
	await page.goto(entryUrl);
	await expect(page.getByRole('article').locator('section')).toContainText('Secret-7Q2X');
	await expect(page.getByRole('article')).toContainText('Et ouvre à l’aube.');
	await page.getByRole('link', { name: 'Modifier' }).click();
	await page.getByRole('button', { name: /Passage restreint : moi, Tom et le MJ/ }).click();
	await page.getByRole('button', { name: 'Lever la restriction' }).click();
	await expect(page.getByRole('button', { name: /Passage restreint/ })).toHaveCount(0);
	await page.getByRole('button', { name: 'Enregistrer' }).click();
	await expect(page.getByRole('article')).not.toContainText('🔒');

	await signInAs(page, 'Sam');
	await page.goto(entryUrl);
	await expect(page.getByRole('article')).toContainText('Secret-7Q2X');
});
