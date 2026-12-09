import { expect, test, type Browser, type Page } from '@playwright/test';

// Retirer et réintégrer un Membre (ticket 17) : le geste du MJ, l'effet immédiat sur le
// Membre retiré (même dans un onglet ouvert), ses brouillons effacés, et son nom qui reste.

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

/** Un Monde de Camille (MJ) où Léa et Tom sont entrés par l'Invitation. */
async function givenWorld(browser: Browser, worldName: string) {
	const camille = await tabFor(browser, 'Camille');
	await camille.getByLabel('Nom du Monde').fill(worldName);
	await camille.getByRole('button', { name: 'Créer le Monde' }).click();
	const invite = await camille.getByLabel('Invitation').inputValue();
	const worldUrl = camille.url();

	const lea = await tabFor(browser, 'Léa');
	const tom = await tabFor(browser, 'Tom');
	for (const page of [lea, tom]) {
		await page.goto(invite);
		await page.getByRole('button', { name: 'Entrer dans le Monde' }).click();
		await expect(page).toHaveURL(worldUrl);
	}
	return { camille, lea, tom, invite, worldUrl };
}

const nav = (page: Page, link: string) =>
	page.getByRole('navigation', { name: 'Ce Monde' }).getByRole('link', { name: link }).click();

/** Le MJ retire ce Membre depuis la liste des Membres, en confirmant. */
async function removeMember(camille: Page, worldUrl: string, name: string) {
	await camille.goto(`${worldUrl}/membres`);
	await camille.getByRole('button', { name: `Retirer ${name}` }).click();
	const confirm = camille.getByRole('form', { name: `Retirer ${name}` });
	await expect(confirm).toContainText('restent');
	await expect(confirm).toContainText('ne verra plus rien');
	await confirm.getByRole('button', { name: 'Confirmer le retrait' }).click();
	await expect(camille.getByRole('list', { name: 'Membres', exact: true }).getByText(name)).toHaveCount(0);
}

test('le MJ retire un Membre : il perd le Monde dès sa requête suivante, puis le MJ le réintègre', async ({
	browser
}) => {
	const { camille, lea, invite, worldUrl } = await givenWorld(browser, 'Les Marches du Nord');

	// Le MJ ne peut pas se retirer lui-même ; une confirmation précède le retrait.
	await camille.goto(`${worldUrl}/membres`);
	await expect(camille.getByRole('button', { name: 'Retirer Camille' })).toHaveCount(0);
	await camille.getByRole('button', { name: 'Retirer Léa' }).click();
	await camille.getByRole('button', { name: 'Annuler' }).click();
	await expect(
		camille.getByRole('list', { name: 'Membres', exact: true }).getByRole('listitem').filter({ hasText: 'Léa' })
	).toHaveCount(1);
	await removeMember(camille, worldUrl, 'Léa');

	// L'onglet de Léa, resté ouvert : sa navigation suivante est une 404.
	await nav(lea, 'Notes');
	await expect(lea.getByRole('heading', { name: 'Introuvable' })).toBeVisible();
	expect((await lea.goto(worldUrl))?.status()).toBe(404);
	await lea.goto('/');
	await expect(lea.getByText('Les Marches du Nord')).toHaveCount(0);
	// L'Invitation : la même page qu'un lien invalide.
	expect((await lea.goto(invite))?.status()).toBe(404);
	await expect(lea.getByRole('heading', { name: 'Invitation invalide' })).toBeVisible();

	// Le MJ le voit dans la section repliée, et le réintègre.
	await camille.getByText('Membres retirés (1)').click();
	await camille.getByRole('button', { name: 'Réintégrer Léa' }).click();
	await expect(camille.getByText('Membres retirés')).toHaveCount(0);
	await expect(
		camille.getByRole('list', { name: 'Membres', exact: true }).getByRole('listitem').filter({ hasText: 'Léa' })
	).toHaveCount(1);

	await lea.goto(worldUrl);
	await expect(lea.getByRole('heading', { level: 1, name: 'Les Marches du Nord' })).toBeVisible();
});

test("l'enregistrement en cours d'un Membre retiré est refusé, et ses brouillons de ce Monde s'effacent", async ({
	browser
}) => {
	const { camille, lea, worldUrl } = await givenWorld(browser, 'Les Marches Grises');
	await nav(lea, 'Notes');
	await lea.getByRole('link', { name: 'Nouvelle Note' }).click();
	await lea.getByLabel('Titre').fill('Séance 1');
	await lea.getByLabel('Type', { exact: true }).selectOption('Séance');
	await lea.getByRole('textbox', { name: 'Texte' }).click();
	await lea.keyboard.type('Ce que Léa écrivait.');
	const worldId = new URL(worldUrl).pathname.split('/')[2];
	const drafts = () =>
		lea.evaluate(
			(id) => Object.keys(localStorage).filter((key) => key.startsWith(`entremondes:brouillon:${id}:`)),
			worldId
		);
	await expect.poll(drafts).toHaveLength(1);

	await removeMember(camille, worldUrl, 'Léa');
	await lea.getByRole('button', { name: 'Créer la Note' }).click();

	await expect(lea.getByRole('heading', { name: 'Introuvable' })).toBeVisible();
	await expect.poll(drafts).toHaveLength(0);
	await camille.goto(`${worldUrl}/notes`);
	await expect(camille.getByText('Séance 1')).toHaveCount(0);
});

test('son nom reste affiché « (retiré) », gardé dans les Membres choisis, jamais proposé', async ({ browser }) => {
	const { camille, tom, worldUrl } = await givenWorld(browser, 'Les Marches de l’Est');
	await nav(tom, 'Fiches');
	await tom.getByRole('link', { name: 'Nouvelle Fiche' }).click();
	await tom.getByLabel('Nom', { exact: true }).fill('Alia');
	await tom.getByLabel('Type', { exact: true }).selectOption('Personnage');
	await tom.getByLabel('Membres choisis et le MJ').check();
	await tom.getByRole('list', { name: 'Membres choisis' }).getByLabel('Léa').check();
	await tom.getByRole('button', { name: 'Créer la Fiche' }).click();
	await expect(tom.getByRole('heading', { level: 1, name: 'Alia' })).toBeVisible();
	const entryUrl = tom.url();

	await removeMember(camille, worldUrl, 'Léa');

	await tom.goto(entryUrl);
	await expect(tom.getByText('Léa (retiré)')).toBeVisible();
	await tom.goto(`${entryUrl}/modifier`);
	const chosen = tom.getByRole('list', { name: 'Membres choisis' });
	await expect(chosen.getByLabel('Léa (retiré)')).toBeChecked();
	await tom.getByLabel('Nom', { exact: true }).fill('Alia la Brune');
	await tom.getByRole('button', { name: 'Enregistrer' }).click();
	await expect(tom.getByRole('heading', { level: 1, name: 'Alia la Brune' })).toBeVisible();
	await expect(tom.getByText('Léa (retiré)')).toBeVisible();

	// Une nouvelle Fiche ne le propose pas.
	await nav(tom, 'Fiches');
	await tom.getByRole('link', { name: 'Nouvelle Fiche' }).click();
	await tom.getByLabel('Membres choisis et le MJ').check();
	await expect(tom.getByRole('list', { name: 'Membres choisis' }).getByText('Léa')).toHaveCount(0);
});
