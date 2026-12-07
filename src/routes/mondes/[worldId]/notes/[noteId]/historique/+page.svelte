<script lang="ts">
	import HistoryList from '#lib/components/HistoryList.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const noteHref = $derived(`/mondes/${data.world.id}/notes/${data.note.id}`);
</script>

<svelte:head><title>Historique de {data.note.title} · {data.world.name} · Entremondes</title></svelte:head>

<main>
	<h1>Historique de {data.note.title}</h1>
	<p><a href={noteHref}>Retour à la Note</a></p>
	<HistoryList versions={data.versions} hrefOf={(version) => `${noteHref}/historique/${version.revisionId}`} />
</main>

<style>
	main {
		max-width: 48rem;
		margin: 2rem auto;
		padding: 0 1rem;
	}
</style>
