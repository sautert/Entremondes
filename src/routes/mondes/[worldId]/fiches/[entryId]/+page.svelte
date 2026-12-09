<script lang="ts">
	import { formatDate, formatDateTime } from '#lib/dates.ts';
	import { changedLabel, natureLabel } from '#lib/history.ts';
	import { visibilityLabel } from '#lib/visibility.ts';
	import ConflictView from '#lib/components/ConflictView.svelte';
	import RestoreForm from '#lib/components/RestoreForm.svelte';
	import DeleteForm from '#lib/components/DeleteForm.svelte';
	import { untrack } from 'svelte';
	import { MediaQuery } from 'svelte/reactivity';
	import { phoneMedia } from '#lib/phone.ts';
	import { recentEntriesKey, rememberRecentEntry } from '#lib/recent-entries.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const entryHref = $derived(`/mondes/${data.world.id}/fiches/${data.entry.id}`);
	const meId = $derived(data.world.myMemberId);

	// Sur téléphone, les Notes qui la mentionnent s'ouvrent repliées ; sur ordinateur, ouvertes.
	// Le serveur ne connaît pas la largeur : il les envoie ouvertes, et le téléphone les replie.
	const phone = new MediaQuery(phoneMedia, false);
	/** Les blocs de chaque Fiche ouverte repartent de leur état de départ (`{#key}`), puis le lecteur décide. */
	let mentionedInOpen = $derived.by(() => {
		void data.entry.id;
		return untrack(() => !phone.current);
	});

	$effect(() => rememberRecentEntry(localStorage, recentEntriesKey(data.world.id, meId), data.entry.id));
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
		<p class="kind">
			<a href="/mondes/{data.world.id}/fiches?type={encodeURIComponent(data.entry.kind.id)}">{data.entry.kind.name}</a>
		</p>
		{#if data.entry.aliases.length}
			<div class="aliases">
				<span>aussi&nbsp;:</span>
				<ul aria-label="Alias">
					{#each data.entry.aliases as alias (alias)}
						<li>{alias}</li>
					{/each}
				</ul>
			</div>
		{/if}
		<p class="actions">
			<!-- Sur téléphone, la correction seulement ; le reste de l'écriture reste sur ordinateur. -->
			<span class="phone-only"><a href="{entryHref}/corriger">Corriger</a> ·</span>
			<span class="desktop-only">
				<a href="{entryHref}/modifier">Modifier</a>
				· <a href="{entryHref}/illustration"
					>{data.entry.illustration ? "Changer l'Illustration" : 'Ajouter une Illustration'}</a
				>
				·</span
			>
			<a href="{entryHref}/historique">Historique</a>
			<span class="desktop-only">
				· <DeleteForm action="?/supprimer" label="Supprimer" question="Supprimer la Fiche « {data.entry.name} » ?" />
			</span>
		</p>
		<p class="visibility">
			Visible par&nbsp;: {visibilityLabel(data.entry.visibility, data.entry.author, data.world.myMemberId)}
		</p>
	</header>

	{#key data.entry.id}
		<details class="block text" open>
			<summary><h2>Texte</h2></summary>
			<!-- Rendu côté serveur depuis un texte validé par le schéma : tout y est échappé. -->
			<article>{@html data.html}</article>
		</details>

		<details class="block" open>
			<summary><h2>Relations <span class="count">({data.entry.relations.length})</span></h2></summary>
			{#if data.entry.relations.length}
				<ul aria-label="Relations">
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
							<span class="desktop-only">
								·
								<a
									href="/mondes/{data.world.id}/relations/{relation.id}/modifier?fiche={data.entry.id}"
									aria-label="Modifier la Relation avec {relation.other.name}">Modifier</a
								>
							</span>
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
			<p class="desktop-only"><a href="{entryHref}/relier">Relier à une autre Fiche</a></p>
		</details>

		<details class="block" bind:open={mentionedInOpen}>
			<summary>
				<h2>Notes qui la mentionnent <span class="count">({data.entry.mentionedIn.length})</span></h2>
			</summary>
			{#if data.entry.mentionedIn.length}
				<ul aria-label="Notes qui la mentionnent">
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
		</details>
	{/key}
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
		border-left: 3px solid var(--border-strong);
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
		background: var(--world-soft);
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
	.aliases {
		display: flex;
		gap: 0.3em;
		margin: -0.5rem 0 1rem;
		opacity: 0.8;
	}
	.aliases ul {
		display: contents;
		list-style: none;
	}
	.aliases li:not(:last-child)::after {
		content: ',';
	}
	.block > summary {
		list-style: none;
		cursor: pointer;
	}
	.block > summary::-webkit-details-marker {
		display: none;
	}
	.block > summary h2 {
		display: inline;
	}
	.block > summary::after {
		content: '–';
		margin-left: 0.5rem;
		opacity: 0.5;
	}
	.block:not([open]) > summary::after {
		content: '+';
	}
	.block {
		margin: 1.25rem 0;
	}
	/* Sur ordinateur, le texte vient sans titre, comme avant. */
	.text > summary {
		display: none;
	}

	/* Téléphone (`phoneMedia`) : l'Illustration en grand en tête, puis des blocs repliables. */
	@media (max-width: 40rem) {
		main {
			margin-top: 0;
			padding-bottom: 6rem;
		}
		.illustration {
			width: calc(100% + 2rem);
			max-width: none;
			max-height: 18rem;
			margin: 0 -1rem 1rem;
			object-fit: cover;
			border-radius: 0;
		}
		.block {
			margin: 0;
			border-top: 1px solid var(--border);
		}
		.text > summary {
			display: block;
		}
		.block > summary {
			display: flex;
			justify-content: space-between;
			align-items: center;
			min-height: 3rem;
		}
		.block > summary h2 {
			font-size: 1rem;
		}
		.block > summary::after {
			font-size: 1.4rem;
		}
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
	.restricted {
		font-size: 0.85em;
		color: var(--restricted);
	}
	article :global(.mention.unlinked) {
		background: none;
	}
</style>
