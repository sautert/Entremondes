<script lang="ts">
	import SearchHitView from '#lib/components/SearchHitView.svelte';
	import { hitHref, type SearchHit } from '#lib/search.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const entries = $derived(data.results.hits.filter((hit) => hit.type === 'entry'));
	const notes = $derived(data.results.hits.filter((hit) => hit.type === 'note'));
	const query = $derived(data.query.trim());
</script>

<svelte:head><title>Recherche{query ? ` : ${query}` : ''} · {data.world.name} · Entremondes</title></svelte:head>

{#snippet hitList(heading: string, label: string, hits: SearchHit[])}
	{#if hits.length}
		<h2>{heading}</h2>
		<ul aria-label={label}>
			{#each hits as hit (hit.id)}
				<li><a href={hitHref(data.world.id, hit)}><SearchHitView {hit} /></a></li>
			{/each}
		</ul>
	{/if}
{/snippet}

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

		{@render hitList('Fiches', 'Fiches trouvées', entries)}
		{@render hitList('Notes', 'Notes trouvées', notes)}
	{/if}
</main>

<style>
	main {
		max-width: 40rem;
		margin: 2rem auto;
		padding: 0 1rem;
	}
	/* Chaque résultat en carte, comme les Fiches de la liste. */
	ul {
		display: grid;
		gap: 0.6rem;
		list-style: none;
		padding: 0;
	}
	li a {
		display: block;
		padding: 0.75rem 1rem;
		border: 1px solid var(--border);
		border-radius: var(--radius-lg);
		background: var(--surface);
		color: inherit;
		text-decoration: none;
		transition: border-color 0.12s;
	}
	li a:hover {
		border-color: var(--world);
	}
	li a:hover :global(.title) {
		text-decoration: underline;
	}
</style>
