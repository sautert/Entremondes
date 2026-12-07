// Configuration lue par la CLI de Better Auth (`npm run auth:schema`) pour générer
// ses tables Drizzle. Elle déclare les mêmes plugins que l'application, sans base réelle.
import { betterAuth } from 'better-auth/minimal';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { testLogin } from './test-login.ts';

export const auth = betterAuth({
	baseURL: 'http://localhost',
	database: drizzleAdapter({} as never, { provider: 'sqlite' }),
	plugins: [testLogin({ enabled: false, origin: 'http://localhost' })]
});
