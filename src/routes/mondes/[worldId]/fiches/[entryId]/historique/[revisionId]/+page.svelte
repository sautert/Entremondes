<script lang="ts">
	import { formatDateTime } from '#lib/dates.ts';
	import { formatDating } from '#lib/dating.ts';
	import { natureLabel } from '#lib/history.ts';
	import { visibilityLabel } from '#lib/visibility.ts';
	import ConflictView from '#lib/components/ConflictView.svelte';
	import RestoreForm from '#lib/components/RestoreForm.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const revision = $derived(data.revision);
	const meId = $derived(data.world.myMemberId);
	const entryHref = $derived(`/mondes/${data.world.id}/fiches/${data.entryId}`);
	const nature = $derived(natureLabel(revision.nature));
</script>

<svelte:head><title>{revision.name} (ancienne version) · {data.world.name} · Entremondes</title></svelte:head>

<main>
	<p class="version">
		Version du <time datetime={revision.createdAt.toISOString()}>{formatDateTime(revision.createdAt)}</time>, par {revision
			.savedBy.name}{#if nature}&nbsp;({nature}){/if}
		{#if revision.latest}· version actuelle{/if}
		· <a href="{entryHref}/historique">Historique</a> · <a href={entryHref}>Retour à la Fiche</a>
	</p>

	{#if revision.hasIllustration}
		<img
			class="illustration"
			src="{entryHref}/historique/{revision.revisionId}/illustration"
			alt="Illustration de {revision.name}"
		/>
	{/if}
	<header>
		<h1>{revision.name}</h1>
		{#if revision.dating}<p class="dating">{formatDating(revision.dating, data.world.eraLabels)}</p>{/if}
		<p>{revision.kind.name}</p>
		<p class="visibility">Visible par&nbsp;: {visibilityLabel(revision.visibility, revision.author, meId)}</p>
	</header>

	{#if revision.aliases.length}
		<section aria-labelledby="alias">
			<h2 id="alias">Alias</h2>
			<ul aria-labelledby="alias">
				{#each revision.aliases as alias (alias)}
					<li>{alias}</li>
				{/each}
			</ul>
		</section>
	{/if}

	<!-- Rendu côté serveur depuis un texte validé par le schéma : tout y est échappé. -->
	<article>{@html data.html}</article>

	{#if !revision.latest}
		<RestoreForm
			item="la Fiche"
			action="?/restaurer"
			revisionId={revision.revisionId}
			baseRevisionId={revision.latestRevisionId}
			refused={form}
		>
			{#snippet conflictView()}
				{#if form?.conflict}
					{@const theirs = form.conflict.theirs}
					<ConflictView
						item="la Fiche"
						restoring
						conflict={form.conflict}
						fields={[
							{ element: 'name', label: 'Nom', value: theirs.name },
							{ element: 'kind', label: 'Type', value: theirs.kind.name },
							{
								element: 'dating',
								label: 'Datation',
								value: theirs.dating ? formatDating(theirs.dating, data.world.eraLabels) : 'aucune'
							},
							{ element: 'aliases', label: 'Alias', value: theirs.aliases.join(', ') },
							{ element: 'illustration', label: 'Illustration', value: theirs.illustration ? 'oui' : 'aucune' },
							{
								element: 'visibility',
								label: 'Visibilité',
								value: visibilityLabel(theirs.visibility, theirs.author, meId)
							}
						]}
						textChanges={theirs.textChanges}
					/>
				{/if}
			{/snippet}
		</RestoreForm>
	{/if}
</main>

<style>
	main {
		max-width: 48rem;
		margin: 2rem auto;
		padding: 0 1rem;
	}
	.version {
		padding: 0.5rem 0.75rem;
		border-radius: 4px;
		background: var(--surface-sunken);
	}
	.illustration {
		display: block;
		max-width: 100%;
		max-height: 24rem;
		margin-bottom: 1rem;
		border-radius: 4px;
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
