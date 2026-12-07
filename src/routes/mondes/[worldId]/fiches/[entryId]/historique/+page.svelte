<script lang="ts">
	import HistoryList from '#lib/components/HistoryList.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const entryHref = $derived(`/mondes/${data.world.id}/fiches/${data.entry.id}`);
</script>

<svelte:head><title>Historique de {data.entry.name} · {data.world.name} · Entremondes</title></svelte:head>

<main>
	<h1>Historique de {data.entry.name}</h1>
	<p><a href={entryHref}>Retour à la Fiche</a></p>
	<HistoryList versions={data.versions} hrefOf={(version) => `${entryHref}/historique/${version.revisionId}`} />
</main>

<style>
	main {
		max-width: 48rem;
		margin: 2rem auto;
		padding: 0 1rem;
	}
</style>
