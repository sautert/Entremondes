<script lang="ts">
	import { formatDate } from '#lib/dates.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const base = $derived(`/mondes/${data.world.id}/notes`);
</script>

<svelte:head><title>Notes · {data.world.name} · Entremondes</title></svelte:head>

<main>
	<h1>Notes ({data.counts.total})</h1>

	<p class="desktop-only"><a class="new" href="{base}/nouvelle">Nouvelle Note</a></p>

	{#if data.notes.length}
		<ol aria-label="Notes">
			{#each data.notes as note (note.id)}
				<li>
					<time datetime={note.createdAt.toISOString()}>{formatDate(note.createdAt)}</time>
					<a href="{base}/{note.id}">{note.title}</a>
				</li>
			{/each}
		</ol>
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
	.new {
		display: inline-block;
		padding: 0.4rem 1.1rem;
		border-radius: var(--radius-pill);
		background: var(--world);
		color: var(--on-world);
		font-weight: 600;
		text-decoration: none;
	}
	/* Les Notes en frise, la plus récente en haut. */
	ol {
		margin: 1.5rem 0 0;
		padding: 0 0 0 1.25rem;
		border-left: 2px solid var(--world-soft);
		list-style: none;
	}
	li {
		position: relative;
		padding: 0.4rem 0 0.9rem;
	}
	li::before {
		content: '';
		position: absolute;
		left: -1.25rem;
		top: 0.85rem;
		width: 0.75rem;
		height: 0.75rem;
		margin-left: -0.45rem;
		border-radius: 50%;
		background: var(--world);
		box-shadow: 0 0 0 4px var(--bg);
	}
	time {
		display: block;
		font-size: 0.85rem;
		color: var(--text-muted);
	}
	li a {
		font-size: 1.1rem;
		font-weight: 600;
	}
</style>
