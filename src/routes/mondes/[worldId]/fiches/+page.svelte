<script lang="ts">
	import { goto } from '$app/navigation';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const base = $derived(`/mondes/${data.world.id}/fiches`);
	const kindName = $derived(data.world.kinds.find((k) => k.id === data.kindId)?.name);
</script>

<svelte:head><title>Fiches · {data.world.name} · Entremondes</title></svelte:head>

<main>
	<h1>Fiches{#if kindName}&nbsp;: {kindName}{/if}</h1>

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
		<a href="{base}/nouvelle{data.kindId ? `?type=${encodeURIComponent(data.kindId)}` : ''}">Nouvelle Fiche</a>
	</p>

	{#if data.entries.length}
		<ul aria-label="Fiches">
			{#each data.entries as entry (entry.id)}
				<li>
					<a href="{base}/{entry.id}">{entry.name}</a>
					<small>{entry.kind.name}</small>
				</li>
			{/each}
		</ul>
	{:else}
		<p>Aucune Fiche{#if kindName}&nbsp;de ce Type{/if} pour l'instant.</p>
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
