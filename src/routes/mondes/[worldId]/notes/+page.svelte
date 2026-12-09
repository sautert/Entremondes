<script lang="ts">
	import { goto } from '$app/navigation';
	import { formatDate } from '#lib/dates.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const base = $derived(`/mondes/${data.world.id}/notes`);
	/** Le paramètre d'adresse d'un Type (`?type=`), pour filtrer ou le proposer ; rien sans Type. */
	const typeQuery = (kindId: string | undefined) => (kindId ? `?type=${encodeURIComponent(kindId)}` : '');
	const kindName = $derived(data.world.noteKinds.find((k) => k.id === data.kindId)?.name);
	const shown = $derived(kindName ? (data.counts.byKind[data.kindId!] ?? 0) : data.counts.total);
</script>

<svelte:head><title>Notes · {data.world.name} · Entremondes</title></svelte:head>

<main>
	<h1>
		Notes{#if kindName}&nbsp;: {kindName}{/if} ({shown})
	</h1>

	<div class="toolbar">
		<form method="get" action={base}>
			<label for="kind-filter">Type</label>
			<select
				id="kind-filter"
				name="type"
				value={data.kindId ?? ''}
				onchange={(e) => goto(`${base}${typeQuery(e.currentTarget.value)}`, { reset: false })}
			>
				<option value="">Tous les Types ({data.counts.total})</option>
				{#each data.world.noteKinds as kind (kind.id)}
					<option value={kind.id}>{kind.name} ({data.counts.byKind[kind.id] ?? 0})</option>
				{/each}
			</select>
			<noscript><button>Filtrer</button></noscript>
		</form>

		<p class="desktop-only">
			<a class="new" href="{base}/nouvelle{typeQuery(data.kindId)}">Nouvelle Note</a>
		</p>
	</div>

	{#if data.notes.length}
		<ol class="notes-by-date" aria-label="Notes">
			{#each data.notes as note (note.id)}
				<li>
					<time datetime={note.createdAt.toISOString()}>{formatDate(note.createdAt)}</time>
					{#if !kindName}<span class="kind">{note.kind.name}</span>{/if}
					<a href="{base}/{note.id}">{note.title}</a>
				</li>
			{/each}
		</ol>
	{:else}
		<p>
			Aucune Note{#if kindName}&nbsp;de ce Type{/if} pour l'instant.
		</p>
	{/if}
</main>

<style>
	main {
		max-width: 40rem;
		margin: 2rem auto;
		padding: 0 1rem;
	}
	.toolbar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.75rem;
	}
	.toolbar p {
		margin: 0 0 0 auto;
	}
	form {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}
	select {
		border-radius: var(--radius-pill);
		padding-inline: 0.9em;
	}
	.kind {
		display: inline-block;
		margin-right: 0.4rem;
		padding: 0.05rem 0.6rem;
		border-radius: var(--radius-pill);
		background: var(--world-soft);
		color: var(--text);
		font-size: 0.8rem;
		font-weight: 650;
		vertical-align: 0.15em;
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
	/* Les Notes par date, sur un fil, la plus récente en haut. */
	.notes-by-date {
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
