import { expect, test } from '@playwright/test';

test('on reste connecté en rouvrant le navigateur, puis on se déconnecte', async ({
	page,
	context
}) => {
	await page.goto('/connexion');
	await page.getByRole('button', { name: 'Sam' }).click();
	await expect(page.getByRole('heading', { name: 'Mes Mondes' })).toBeVisible();

	// Le cookie de session est persistant : il survit à la fermeture du navigateur.
	const sessionCookie = (await context.cookies()).find((c) => c.name.endsWith('session_token'));
	expect(sessionCookie?.expires).toBeGreaterThan(Date.now() / 1000 + 29 * 86_400);

	await page.getByRole('button', { name: 'Se déconnecter' }).click();
	await expect(page).toHaveURL(/\/connexion$/);
	await page.goto('/');
	await expect(page).toHaveURL(/\/connexion$/);
});

test("la page de connexion explique le refus d'ouvrir un compte sans Invitation", async ({
	page
}) => {
	await page.goto('/connexion?error=invitation_required');

	await expect(page.getByRole('alert')).toContainText(
		'Il faut une Invitation pour ouvrir un compte'
	);
});

test("« Se connecter avec Discord » part chez Discord, avec l'adresse de retour tirée d'ORIGIN", async ({
	page,
	baseURL
}) => {
	let authorize: URL | undefined;
	// On s'arrête au départ vers Discord : la redirection est lue, pas suivie.
	await page.route('**/connexion?/discord', async (route) => {
		const response = await route.fetch({ maxRedirects: 0 });
		authorize = new URL(response.headers()['location']);
		await route.fulfill({ body: 'Faux Discord' });
	});

	await page.goto('/connexion?suite=/invitation/un-jeton');
	await page.getByRole('button', { name: 'Se connecter avec Discord' }).click();

	await expect(page.getByText('Faux Discord')).toBeVisible();
	expect(authorize?.origin).toBe('https://discord.com');
	expect(authorize?.pathname).toBe('/api/oauth2/authorize');
	expect(authorize?.searchParams.get('client_id')).toBe('application-discord-des-parcours');
	expect(authorize?.searchParams.get('redirect_uri')).toBe(`${baseURL}/api/auth/callback/discord`);
});
