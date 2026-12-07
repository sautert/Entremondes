import type { User, Session } from 'better-auth';

// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	namespace App {
		interface Locals { user?: User; session?: Session }

		interface Error {
			message: string;
			/** Le Monde est fermé au compte (ou n'existe pas) : voir `world-closed.ts`. */
			worldClosed?: boolean;
		}
		// interface PageData {}
		// interface PageState {}
		// interface Platform {}
	}
}

export {};
