<script lang="ts">
	import favicon from '#lib/assets/favicon.svg';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

{@render children()}

<style>
	:global(body) {
		margin: 0;
		font-family: system-ui, sans-serif;
	}
	/*
	 * Sur téléphone (`phoneMedia`), l'écriture se limite à la correction : ce qui est réservé
	 * à l'ordinateur (`desktop-only`) y disparaît, et ce qui est propre au téléphone
	 * (`phone-only`) n'apparaît que là.
	 */
	:global(.phone-only) {
		display: none;
	}
	@media (max-width: 40rem) {
		:global(.desktop-only) {
			display: none !important;
		}
		:global(.phone-only) {
			display: revert;
		}
	}
</style>
