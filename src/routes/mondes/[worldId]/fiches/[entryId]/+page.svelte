<script lang="ts">
	import { visibilityLabel } from '#lib/visibility.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head><title>{data.entry.name} · {data.world.name} · Entremondes</title></svelte:head>

<main>
	<header>
		<h1>{data.entry.name}</h1>
		<p>
			<a href="/mondes/{data.world.id}/fiches?type={encodeURIComponent(data.entry.kind.id)}">{data.entry.kind.name}</a>
			· <a href="/mondes/{data.world.id}/fiches/{data.entry.id}/modifier">Modifier</a>
		</p>
		<p class="visibility">
			Visible par&nbsp;: {visibilityLabel(data.entry.visibility, data.entry.author, data.world.myMemberId)}
		</p>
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
	header p {
		margin-top: -0.5rem;
		opacity: 0.8;
	}
	article :global(.restricted-passage) {
		margin: 0.75rem 0;
		padding: 0.25rem 0.75rem;
		border-left: 3px solid #8a5cc2;
		background: #f6f1fb;
	}
	article :global(.passage-label) {
		margin: 0.25rem 0;
		font-size: 0.85em;
		color: #5b3a85;
	}
</style>
