<script lang="ts">
	import SearchHitView from '#lib/components/SearchHitView.svelte';
	import { hitHref } from '#lib/search.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const entries = $derived(data.results.hits.filter((hit) => hit.type === 'entry'));
	const notes = $derived(data.results.hits.filter((hit) => hit.type === 'note'));
	const query = $derived(data.query.trim());
</script>

<svelte:head><title>Recherche{query ? ` : ${query}` : ''} · {data.world.name} · Entremondes</title></svelte:head>

<main>
	<h1>Recherche</h1>

	{#if !query}
		<p>Tape ce que tu cherches dans le champ en haut de la page.</p>
	{:else if !data.results.total}
		<p>Rien trouvé pour «&nbsp;{query}&nbsp;»</p>
	{:else}
		<p>
			{data.results.total}
			{data.results.total > 1 ? 'résultats' : 'résultat'} pour «&nbsp;{query}&nbsp;»
		</p>

		{#if entries.length}
			<h2>Fiches</h2>
			<ul aria-label="Fiches trouvées">
				{#each entries as hit (hit.id)}
					<li><a href={hitHref(data.world.id, hit)}><SearchHitView {hit} /></a></li>
				{/each}
			</ul>
		{/if}

		{#if notes.length}
			<h2>Notes</h2>
			<ul aria-label="Notes trouvées">
				{#each notes as hit (hit.id)}
					<li><a href={hitHref(data.world.id, hit)}><SearchHitView {hit} /></a></li>
				{/each}
			</ul>
		{/if}
	{/if}
</main>

<style>
	main {
		max-width: 40rem;
		margin: 2rem auto;
		padding: 0 1rem;
	}
	ul {
		list-style: none;
		padding: 0;
	}
	li {
		margin-bottom: 0.75rem;
	}
	li a {
		color: inherit;
		text-decoration: none;
	}
	li a:hover :global(.title) {
		text-decoration: underline;
	}
</style>
