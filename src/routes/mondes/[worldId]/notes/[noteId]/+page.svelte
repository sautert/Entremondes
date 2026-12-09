<script lang="ts">
	import { formatDate } from '#lib/dates.ts';
	import { visibilityLabel } from '#lib/visibility.ts';
	import DeleteForm from '#lib/components/DeleteForm.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const noteHref = $derived(`/mondes/${data.world.id}/notes/${data.note.id}`);
</script>

<svelte:head><title>{data.note.title} · {data.world.name} · Entremondes</title></svelte:head>

<main>
	<!-- La même bannière qu'une Fiche sans Illustration : la Couleur du Monde. -->
	<header class="hero">
		<div class="caption">
			<p class="kind">
				Note · {data.note.kind.name} ·
				<time datetime={data.note.createdAt.toISOString()}>{formatDate(data.note.createdAt)}</time>
			</p>
			<h1>{data.note.title}</h1>
		</div>
	</header>

	<div class="chips">
		<p class="visibility">
			Visible par&nbsp;: {visibilityLabel(data.note.visibility, data.note.author, data.world.myMemberId)}
		</p>
		<!-- Sur téléphone, la correction seulement ; le reste de l’écriture reste sur ordinateur. -->
		<div class="actions">
			<a class="phone-only" href="{noteHref}/corriger">Corriger</a>
			<a class="desktop-only" href="{noteHref}/modifier">Modifier</a>
			<a href="{noteHref}/historique">Historique</a>
			<span class="desktop-only delete">
				<DeleteForm action="?/supprimer" label="Supprimer" question="Supprimer la Note « {data.note.title} » ?" />
			</span>
		</div>
	</div>

	<!-- Rendu côté serveur depuis un texte validé par le schéma : tout y est échappé. -->
	<article>{@html data.html}</article>
</main>

<style>
	main {
		max-width: 64rem;
		margin: 0 auto;
		padding: 1.25rem 1rem 3rem;
	}
	.hero {
		display: grid;
		min-height: 10rem;
		border-radius: var(--radius-lg);
		background:
			radial-gradient(circle at 85% 20%, color-mix(in srgb, var(--world) 45%, transparent), transparent 60%),
			linear-gradient(135deg, var(--world-soft), var(--surface-sunken));
	}
	.caption {
		align-self: end;
		padding: 1.5rem 1.75rem;
	}
	.kind {
		display: inline-block;
		margin: 0;
		padding: 0.15rem 0.75rem;
		border-radius: var(--radius-pill);
		background: var(--world);
		color: var(--on-world);
		font-size: 0.85rem;
		font-weight: 650;
	}
	h1 {
		margin: 0.4rem 0 0;
		font-size: 2.6rem;
		line-height: 1.1;
	}
	.chips {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
		margin: 1rem 0 1.5rem;
	}
	.visibility {
		margin: 0;
		padding: 0.2rem 0.75rem;
		border-radius: var(--radius-pill);
		background: var(--surface-sunken);
		color: var(--text-muted);
		font-size: 0.9rem;
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		margin: 0 0 0 auto;
	}
	.actions a,
	.delete :global(button) {
		padding: 0.3rem 0.85rem;
		border: 1px solid var(--border);
		border-radius: var(--radius-pill);
		background: none;
		color: var(--text);
		font-size: 0.9rem;
		text-decoration: none;
	}
	.actions a:hover {
		border-color: var(--world);
		color: var(--world);
	}
	.delete :global(button) {
		color: var(--danger);
	}
	article {
		max-width: 42rem;
		font-size: 1.08rem;
		line-height: 1.7;
	}
	article :global(.restricted-passage) {
		margin: 1rem 0;
		padding: 0.35rem 0.9rem;
		border-left: 3px solid var(--restricted-line);
		border-radius: 0 var(--radius) var(--radius) 0;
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

	/* Téléphone (`phoneMedia`) : la bannière sur toute la largeur. */
	@media (max-width: 40rem) {
		main {
			padding: 0 0 6rem;
		}
		.hero {
			border-radius: 0;
		}
		.caption {
			padding: 1.25rem 1rem;
		}
		h1 {
			font-size: 2rem;
		}
		.chips,
		article {
			margin-left: 1rem;
			margin-right: 1rem;
		}
		.actions {
			margin-left: 0;
		}
	}
</style>
