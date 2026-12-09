import { expect, test, type Page } from '@playwright/test';
import sharp from 'sharp';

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

/** Une photo de plusieurs Mo (du bruit se compresse mal), comme en donne un téléphone. */
function photo() {
	return sharp({
		create: {
			width: 2000,
			height: 1400,
			channels: 3,
			background: '#808080',
			noise: { type: 'gaussian', mean: 128, sigma: 20 }
		}
	})
		.png()
		.toBuffer();
}

test('une Illustration réduite, servie en privé, et introuvable dès que sa Fiche devient invisible', async ({
	page
}) => {
	await signInAs(page, 'Camille');
	await page.getByLabel('Nom du Monde').fill('Les Monts Gris');
	await page.getByRole('button', { name: 'Créer le Monde' }).click();
	const worldUrl = page.url();
	const invite = await page.getByLabel('Invitation').inputValue();
	await join(page, invite, 'Tom');
	await join(page, invite, 'Léa');

	await page.goto(`${worldUrl}/fiches/nouvelle`);
	await page.getByLabel('Nom', { exact: true }).fill('Bren');
	await page.getByLabel('Type', { exact: true }).selectOption('Personnage');
	await page.getByRole('button', { name: 'Créer la Fiche' }).click();
	await expect(page).toHaveURL(/\/fiches\/[A-Za-z0-9_-]{22}$/);
	const entryUrl = page.url();

	const upload = await photo();
	expect(upload.byteLength).toBeGreaterThan(1024 * 1024);
	await page.getByRole('link', { name: 'Ajouter une Illustration' }).click();
	await page
		.getByLabel('Illustration', { exact: true })
		.setInputFiles({ name: 'bren.png', mimeType: 'image/png', buffer: upload });
	await page.getByRole('button', { name: "Envoyer l'Illustration" }).click();
	await expect(page).toHaveURL(entryUrl);
	const illustration = page.getByRole('img', { name: 'Illustration de Bren' });
	await expect(illustration).toBeVisible();
	const illustrationUrl = new URL((await illustration.getAttribute('src'))!, page.url()).href;

	const served = await page.request.get(illustrationUrl);
	expect(served.status()).toBe(200);
	expect(served.headers()['content-type']).toBe('image/webp');
	expect(served.headers()['cache-control']).toMatch(/^private\b/);
	expect((await served.body()).byteLength).toBeLessThan(upload.byteLength / 4);

	await signInAs(page, 'Tom');
	await page.goto(entryUrl);
	await expect(page.getByRole('img', { name: 'Illustration de Bren' })).toHaveAttribute(
		'src',
		new URL(illustrationUrl).pathname
	);

	// Léa restreint la Fiche : l'adresse change, et Tom ne trouve plus rien, ni à l'ancienne, ni à la nouvelle.
	await signInAs(page, 'Léa');
	await page.goto(`${entryUrl}/modifier`);
	await page.getByRole('radio', { name: 'moi et le MJ', exact: true }).check();
	await page.getByRole('button', { name: 'Enregistrer' }).click();
	const narrowedUrl = new URL(
		(await page.getByRole('img', { name: 'Illustration de Bren' }).getAttribute('src'))!,
		page.url()
	).href;
	expect(narrowedUrl).not.toBe(illustrationUrl);

	await signInAs(page, 'Tom');
	const missing = await page.request.get(`${entryUrl}/illustration/adresse-qui-n-existe-pas`);
	expect(missing.status()).toBe(404);
	for (const url of [illustrationUrl, narrowedUrl]) {
		const hidden = await page.request.get(url);
		expect(hidden.status(), url).toBe(404);
		expect(await hidden.text()).toBe(await missing.text());
	}
});
