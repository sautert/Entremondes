<script lang="ts">
	import { onMount } from 'svelte';
	import { readTheme, toggleTheme, type Theme } from '#lib/theme.ts';

	const darkDevice = '(prefers-color-scheme: dark)';

	/** Le thème affiché ; inconnu côté serveur, le bouton n'apparaît qu'une fois la page chargée. */
	let shown = $state<Theme | null>(null);

	function deviceTheme(): Theme {
		return matchMedia(darkDevice).matches ? 'sombre' : 'clair';
	}

	onMount(() => {
		shown = readTheme(localStorage) ?? deviceTheme();
		// Sans choix gardé, le bouton suit l'appareil quand son réglage change.
		const media = matchMedia(darkDevice);
		const follow = () => {
			if (!readTheme(localStorage)) shown = deviceTheme();
		};
		media.addEventListener('change', follow);
		return () => media.removeEventListener('change', follow);
	});

	function toggle() {
		if (!shown) return;
		const chosen = toggleTheme(localStorage, shown, deviceTheme());
		if (chosen) document.documentElement.dataset.theme = chosen;
		else delete document.documentElement.dataset.theme;
		shown = chosen ?? deviceTheme();
	}
</script>

{#if shown}
	<button
		class="theme"
		onclick={toggle}
		aria-label={shown === 'sombre' ? 'Passer en thème clair' : 'Passer en thème sombre'}
		title={shown === 'sombre' ? 'Thème clair' : 'Thème sombre'}
	>
		<svg viewBox="0 0 24 24" aria-hidden="true">
			{#if shown === 'sombre'}
				<circle cx="12" cy="12" r="4.5" /><path
					d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"
				/>
			{:else}
				<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
			{/if}
		</svg>
	</button>
{/if}

<style>
	.theme {
		display: grid;
		place-items: center;
		width: 2.5rem;
		height: 2.5rem;
		padding: 0;
		border: 0;
		border-radius: 50%;
		background: none;
		color: var(--text-muted);
	}
	.theme:hover {
		background: var(--surface-sunken);
		color: var(--text);
	}
	svg {
		width: 1.25rem;
		height: 1.25rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
</style>
