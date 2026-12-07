<script lang="ts">
	import { page } from '$app/state';
</script>

<svelte:head><title>{page.status === 404 ? 'Introuvable' : 'Erreur'} · Entremondes</title></svelte:head>

<main>
	<h1>{page.status === 404 ? 'Introuvable' : 'Une erreur est survenue'}</h1>
	<p><a href="/">Retour à mes Mondes</a></p>
</main>
