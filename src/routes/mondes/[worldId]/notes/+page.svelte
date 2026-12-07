<script lang="ts">
	import { formatDate } from '#lib/dates.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const base = $derived(`/mondes/${data.world.id}/notes`);
</script>

<svelte:head><title>Notes · {data.world.name} · Entremondes</title></svelte:head>

<main>
	<h1>Notes ({data.counts.total})</h1>

	<p class="desktop-only"><a href="{base}/nouvelle">Nouvelle Note</a></p>

	{#if data.notes.length}
		<ul aria-label="Notes">
			{#each data.notes as note (note.id)}
				<li>
					<a href="{base}/{note.id}">{note.title}</a>
					<small><time datetime={note.createdAt.toISOString()}>{formatDate(note.createdAt)}</time></small>
				</li>
			{/each}
		</ul>
	{:else}
		<p>Aucune Note pour l'instant.</p>
	{/if}
</main>

<style>
	main {
		max-width: 40rem;
		margin: 2rem auto;
		padding: 0 1rem;
	}
	ul {
		padding-left: 1.25rem;
	}
	small {
		margin-left: 0.5em;
		opacity: 0.7;
	}
</style>
