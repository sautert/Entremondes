<script lang="ts">
	import { formatDate } from '#lib/dates.ts';
	import { visibilityLabel } from '#lib/visibility.ts';
	import DeleteForm from '#lib/components/DeleteForm.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head><title>{data.note.title} · {data.world.name} · Entremondes</title></svelte:head>

<main>
	<header>
		<h1>{data.note.title}</h1>
		<p>
			<time datetime={data.note.createdAt.toISOString()}>{formatDate(data.note.createdAt)}</time>
			<!-- Sur téléphone, la correction seulement ; le reste de l’écriture reste sur ordinateur. -->
			<span class="phone-only">· <a href="/mondes/{data.world.id}/notes/{data.note.id}/corriger">Corriger</a></span>
			<span class="desktop-only">· <a href="/mondes/{data.world.id}/notes/{data.note.id}/modifier">Modifier</a></span>
			· <a href="/mondes/{data.world.id}/notes/{data.note.id}/historique">Historique</a>
			<span class="desktop-only">
				· <DeleteForm action="?/supprimer" label="Supprimer" question="Supprimer la Note « {data.note.title} » ?" />
			</span>
		</p>
		<p class="visibility">
			Visible par&nbsp;: {visibilityLabel(data.note.visibility, data.note.author, data.world.myMemberId)}
		</p>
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
	header p {
		margin-top: -0.5rem;
		opacity: 0.8;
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
	article :global(.mention) {
		padding: 0 0.15em;
		border-radius: 3px;
		background: var(--mention-soft);
	}
	article :global(.mention.unlinked) {
		background: none;
	}
</style>
