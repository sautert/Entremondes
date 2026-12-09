<script lang="ts">
	import { formatDate } from '#lib/dates.ts';
	import TrashedHeader from '#lib/components/TrashedHeader.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head><title>{data.note.title} (Corbeille) · {data.world.name} · Entremondes</title></svelte:head>

<main>
	<header>
		<h1>{data.note.title}</h1>
		<p>
			{data.note.kind.name} ·
			<time datetime={data.note.createdAt.toISOString()}>{formatDate(data.note.createdAt)}</time>
		</p>
		<TrashedHeader
			worldId={data.world.id}
			meId={data.world.myMemberId}
			item={{ sort: 'note', id: data.note.id }}
			itemName="la Note"
			deletion={data.note}
			author={data.note.author}
			visibility={data.note.visibility}
		/>
	</header>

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
