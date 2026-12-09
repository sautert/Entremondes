import { defineConfig } from 'vitest/config';
import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';

export default defineConfig({
	plugins: [
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) => (filename.split(/[/\\]/).includes('node_modules') ? undefined : true)
			},
			adapter: adapter()
		})
	],
	server: {
		// IPv4 : sous WSL2, Windows relaie `localhost` vers 127.0.0.1 ; Vite écouterait sinon sur ::1 seulement.
		host: '127.0.0.1'
	},
	test: {
		expect: { requireAssertions: true },
		// Au-delà de la moitié des cœurs, des tests du gateway dépassent leurs 5 s sous la charge.
		maxWorkers: '50%',
		projects: [
			{
				extends: './vite.config.ts',
				test: {
					name: 'server',
					environment: 'node',
					include: ['src/**/*.{test,spec}.{js,ts}', 'ops/**/*.{test,spec}.ts'],
					exclude: ['src/**/*.svelte.{test,spec}.{js,ts}']
				}
			}
		]
	}
});
