<script lang="ts">
	import TrashedHeader from '#lib/components/TrashedHeader.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head><title>{data.entry.name} (Corbeille) · {data.world.name} · Entremondes</title></svelte:head>

<main>
	<header>
		<h1>{data.entry.name}</h1>
		<p>{data.entry.kind.name}</p>
		<TrashedHeader
			worldId={data.world.id}
			meId={data.world.myMemberId}
			item={{ sort: 'entry', id: data.entry.id }}
			itemName="la Fiche"
			deletion={data.entry}
			author={data.entry.author}
			visibility={data.entry.visibility}
		/>
	</header>

	{#if data.entry.aliases.length}
		<section aria-labelledby="alias">
			<h2 id="alias">Alias</h2>
			<ul aria-labelledby="alias">
				{#each data.entry.aliases as alias (alias)}
					<li>{alias}</li>
				{/each}
			</ul>
		</section>
	{/if}

	<!-- Rendu côté serveur depuis un texte validé par le schéma : tout y est échappé. -->
	<article>{@html data.html}</article>
</main>

<style>
	main {
		max-width: 48rem;
		margin: 2rem auto;
		padding: 0 1rem;
	}
	article :global(.restricted-passage) {
		margin: 0.75rem 0;
		padding: 0.25rem 0.75rem;
		border-left: 3px solid var(--restricted-line);
		background: var(--restricted-soft);
	}
	article :global(.passage-label) {
		margin: 0.25rem 0;
		font-size: 0.85em;
		color: var(--restricted);
	}
</style>
