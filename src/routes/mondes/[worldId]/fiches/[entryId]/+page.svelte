<script lang="ts">
	import { formatDate, formatDateTime } from '#lib/dates.ts';
	import { changedLabel, natureLabel } from '#lib/history.ts';
	import { visibilityLabel } from '#lib/visibility.ts';
	import ConflictView from '#lib/components/ConflictView.svelte';
	import RestoreForm from '#lib/components/RestoreForm.svelte';
	import DeleteForm from '#lib/components/DeleteForm.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const entryHref = $derived(`/mondes/${data.world.id}/fiches/${data.entry.id}`);
	const meId = $derived(data.world.myMemberId);
</script>

<svelte:head><title>{data.entry.name} · {data.world.name} · Entremondes</title></svelte:head>

<main>
	{#if data.entry.illustration}
		<img
			class="illustration"
			src="/mondes/{data.world.id}/fiches/{data.entry.id}/illustration/{data.entry.illustration}"
			alt="Illustration de {data.entry.name}"
		/>
	{/if}
	<header>
		<h1>{data.entry.name}</h1>
		<p>
			<a href="/mondes/{data.world.id}/fiches?type={encodeURIComponent(data.entry.kind.id)}">{data.entry.kind.name}</a>
			· <a href="/mondes/{data.world.id}/fiches/{data.entry.id}/modifier">Modifier</a>
			· <a href="/mondes/{data.world.id}/fiches/{data.entry.id}/illustration"
				>{data.entry.illustration ? "Changer l'Illustration" : 'Ajouter une Illustration'}</a
			>
			· <a href="{entryHref}/historique">Historique</a>
			· <DeleteForm action="?/supprimer" label="Supprimer" question="Supprimer la Fiche « {data.entry.name} » ?" />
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

	<section aria-labelledby="relations">
		<h2 id="relations">Relations</h2>
		{#if data.entry.relations.length}
			<ul aria-labelledby="relations">
				{#each data.entry.relations as relation (relation.id)}
					{@const other = `/mondes/${data.world.id}/fiches/${relation.other.id}`}
					<li>
						{#if relation.reversed}
							<a href={other}>{relation.other.name}</a> {relation.label} {data.entry.name}
						{:else}
							{relation.label} <a href={other}>{relation.other.name}</a>
						{/if}
						{#if relation.visibility.level !== 'world'}
							<span class="restricted">
								🔒 {visibilityLabel(relation.visibility, relation.author, data.world.myMemberId)}
							</span>
						{/if}
						·
						<a
							href="/mondes/{data.world.id}/relations/{relation.id}/modifier?fiche={data.entry.id}"
							aria-label="Modifier la Relation avec {relation.other.name}">Modifier</a
						>
						·
						<a
							href="{entryHref}?historique={relation.id}#relation-{relation.id}"
							aria-label="Historique de la Relation avec {relation.other.name}">Historique</a
						>
						{#if data.relationHistory?.relationId === relation.id}
							{@render relationHistory(data.relationHistory.versions, relation.other.name)}
						{/if}
					</li>
				{/each}
			</ul>
		{:else}
			<p>Aucune Relation.</p>
		{/if}
		<p><a href="/mondes/{data.world.id}/fiches/{data.entry.id}/relier">Relier à une autre Fiche</a></p>
	</section>

	<section aria-labelledby="mentioned-in">
		<h2 id="mentioned-in">Notes qui la mentionnent</h2>
		{#if data.entry.mentionedIn.length}
			<ul aria-labelledby="mentioned-in">
				{#each data.entry.mentionedIn as note (note.id)}
					<li>
						<a href="/mondes/{data.world.id}/notes/{note.id}">{note.title}</a>
						· <time datetime={note.createdAt.toISOString()}>{formatDate(note.createdAt)}</time>
					</li>
				{/each}
			</ul>
		{:else}
			<p>Aucune Note ne la mentionne.</p>
		{/if}
	</section>
</main>

{#snippet relationHistory(versions: NonNullable<typeof data.relationHistory>['versions'], otherName: string)}
	{@const relationId = data.relationHistory!.relationId}
	<section id="relation-{relationId}" class="relation-history" aria-label="Historique de la Relation avec {otherName}">
		<p><a href={entryHref}>Fermer l'historique</a></p>
		<ol aria-label="Versions">
			{#each versions as version (version.revisionId)}
				{@const nature = natureLabel(version.nature)}
				{@const changed = changedLabel(version.changed)}
				<li>
					<p>
						<time datetime={version.createdAt.toISOString()}>{formatDateTime(version.createdAt)}</time>
						· {version.savedBy.name}
						{#if nature}· <em>{nature}</em>{/if}
						{#if changed}· {changed}{/if}
						{#if version.latest}<span class="current">version actuelle</span>{/if}
					</p>
					<dl>
						<dt>Libellé</dt>
						<dd>{version.label}</dd>
						<dt>Libellé inverse</dt>
						<dd>{version.inverseLabel ?? '—'}</dd>
						<dt>Visible par</dt>
						<dd>{visibilityLabel(version.visibility, version.author, meId)}</dd>
					</dl>
					{#if !version.latest}
						<RestoreForm
							item="la Relation"
							action="?historique={encodeURIComponent(relationId)}&/restaurerRelation"
							revisionId={version.revisionId}
							baseRevisionId={versions[0].revisionId}
							refused={form?.revisionId === version.revisionId ? form : null}
						>
							{#snippet conflictView()}
								{#if form?.conflict}
									{@const theirs = form.conflict.theirs}
									<ConflictView
										item="la Relation"
										restoring
										conflict={form.conflict}
										fields={[
											{ element: 'label', label: 'Libellé', value: theirs.label },
											{ element: 'inverseLabel', label: 'Libellé inverse', value: theirs.inverseLabel ?? '' },
											{
												element: 'visibility',
												label: 'Visibilité',
												value: visibilityLabel(theirs.visibility, theirs.author, meId)
											}
										]}
									/>
								{/if}
							{/snippet}
						</RestoreForm>
					{/if}
				</li>
			{/each}
		</ol>
	</section>
{/snippet}

<style>
	.relation-history {
		margin: 0.5rem 0 1rem 1rem;
		padding: 0.5rem 1rem;
		border-left: 3px solid #ccc;
	}
	.relation-history ol {
		padding-left: 1rem;
		display: grid;
		gap: 1rem;
	}
	.relation-history dl {
		display: grid;
		grid-template-columns: auto 1fr;
		gap: 0.25rem 1rem;
		margin: 0.25rem 0 0.5rem;
	}
	.relation-history dd {
		margin: 0;
	}
	.current {
		margin-left: 0.5rem;
		font-size: 0.8em;
		padding: 0 0.3rem;
		border-radius: 3px;
		background: #eef2ff;
	}
	main {
		max-width: 48rem;
		margin: 2rem auto;
		padding: 0 1rem;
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
		border-left: 3px solid #8a5cc2;
		background: #f6f1fb;
	}
	article :global(.passage-label) {
		margin: 0.25rem 0;
		font-size: 0.85em;
		color: #5b3a85;
	}
	article :global(.mention) {
		padding: 0 0.15em;
		border-radius: 3px;
		background: #eef2ff;
	}
	.restricted {
		font-size: 0.85em;
		color: #5b3a85;
	}
	article :global(.mention.unlinked) {
		background: none;
	}
</style>
