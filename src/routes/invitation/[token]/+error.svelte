<script lang="ts">
	import { page } from '$app/state';

	const invalid = $derived(page.status === 404);
</script>

<svelte:head><title>{invalid ? 'Invitation invalide' : 'Erreur'} · Entremondes</title></svelte:head>

<main>
	{#if invalid}
		<h1>Invitation invalide</h1>
		<p>Ce lien ne mène plus à aucun Monde. Demande au MJ le lien actuel.</p>
	{:else}
		<h1>Une erreur est survenue</h1>
	{/if}
	<p><a href="/">Retour à mes Mondes</a></p>
</main>
