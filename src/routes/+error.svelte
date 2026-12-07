<script lang="ts">
	import { page } from '$app/state';
	import { clearWorldDrafts } from '#lib/local-drafts.ts';
	import { clearWorldRecentEntries } from '#lib/recent-entries.ts';

	// Un Monde fermé (un Membre retiré, dès que l'application le constate) : ses brouillons
	// locaux et ses Fiches vues récemment s'effacent.
	$effect(() => {
		if (!page.error?.worldClosed || !page.params.worldId) return;
		clearWorldDrafts(localStorage, page.params.worldId);
		clearWorldRecentEntries(localStorage, page.params.worldId);
	});
</script>

<svelte:head><title>{page.status === 404 ? 'Introuvable' : 'Erreur'} · Entremondes</title></svelte:head>

<main>
	<h1>{page.status === 404 ? 'Introuvable' : 'Une erreur est survenue'}</h1>
	<p><a href="/">Retour à mes Mondes</a></p>
</main>
