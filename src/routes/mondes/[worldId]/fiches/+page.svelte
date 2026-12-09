<script lang="ts">
	import { goto } from '$app/navigation';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const base = $derived(`/mondes/${data.world.id}/fiches`);
	const kindName = $derived(data.world.kinds.find((k) => k.id === data.kindId)?.name);
</script>

<svelte:head><title>Fiches · {data.world.name} · Entremondes</title></svelte:head>

<main>
	<h1>
		Fiches{#if kindName}&nbsp;: {kindName}{/if}
	</h1>

	<div class="toolbar">
		<form method="get" action={base}>
			<label for="kind-filter">Type</label>
			<select
				id="kind-filter"
				name="type"
				value={data.kindId ?? ''}
				onchange={(e) => {
					const type = e.currentTarget.value;
					goto(type ? `${base}?type=${encodeURIComponent(type)}` : base, { reset: false });
				}}
			>
				<option value="">Tous les Types ({data.counts.total})</option>
				{#each data.world.kinds as kind (kind.id)}
					<option value={kind.id}>{kind.name} ({data.counts.byKind[kind.id] ?? 0})</option>
				{/each}
			</select>
			<noscript><button>Filtrer</button></noscript>
		</form>

		<p class="desktop-only">
			<a class="new" href="{base}/nouvelle{data.kindId ? `?type=${encodeURIComponent(data.kindId)}` : ''}">
				Nouvelle Fiche
			</a>
		</p>
	</div>

	{#if data.entries.length}
		<ul aria-label="Fiches">
			{#each data.entries as entry (entry.id)}
				<li>
					<small>{entry.kind.name}</small>
					<a href="{base}/{entry.id}">{entry.name}</a>
				</li>
			{/each}
		</ul>
	{:else}
		<p>
			Aucune Fiche{#if kindName}&nbsp;de ce Type{/if} pour l'instant.
		</p>
	{/if}
</main>

<style>
	main {
		max-width: 64rem;
		margin: 2rem auto;
		padding: 0 1rem;
	}
	.toolbar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.75rem;
		margin-bottom: 1.5rem;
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
	.new {
		display: inline-block;
		padding: 0.4rem 1.1rem;
		border-radius: var(--radius-pill);
		background: var(--world);
		color: var(--on-world);
		font-weight: 600;
		text-decoration: none;
	}
	/* Chaque Fiche en carte ; toute la carte y mène. */
	ul {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(14rem, 1fr));
		gap: 0.75rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li {
		position: relative;
		display: grid;
		align-content: start;
		gap: 0.1rem;
		padding: 0.9rem 1rem;
		border: 1px solid var(--border);
		border-radius: var(--radius-lg);
		background: var(--surface);
		transition:
			border-color 0.12s,
			transform 0.12s;
	}
	li:hover {
		border-color: var(--world);
		transform: translateY(-2px);
	}
	li a {
		font-family: var(--font-display);
		font-size: 1.25rem;
		font-weight: 600;
		text-decoration: none;
	}
	li a::after {
		content: '';
		position: absolute;
		inset: 0;
	}
	small {
		color: var(--text-muted);
	}
</style>
