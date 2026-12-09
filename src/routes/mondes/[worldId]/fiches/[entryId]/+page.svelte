<script lang="ts">
	import { formatDate, formatDateTime } from '#lib/dates.ts';
	import { formatDating } from '#lib/dating.ts';
	import { factAnchor } from '#lib/timeline.ts';
	import { changedLabel, natureLabel } from '#lib/history.ts';
	import { visibilityLabel } from '#lib/visibility.ts';
	import ConflictView from '#lib/components/ConflictView.svelte';
	import RestoreForm from '#lib/components/RestoreForm.svelte';
	import DeleteForm from '#lib/components/DeleteForm.svelte';
	import { page } from '$app/state';
	import { recentEntriesKey, rememberRecentEntry } from '#lib/recent-entries.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const entryHref = $derived(`/mondes/${data.world.id}/fiches/${data.entry.id}`);
	const meId = $derived(data.world.myMemberId);
	const illustrationSrc = $derived(data.entry.illustration && `${entryHref}/illustration/${data.entry.illustration}`);

	type Tab = 'texte' | 'relations' | 'notes';
	const tabs = $derived([
		{ key: 'texte', label: 'Texte', count: null },
		{ key: 'relations', label: 'Relations', count: data.entry.relations.length },
		{ key: 'notes', label: 'Notes qui la mentionnent', short: 'Notes', count: data.entry.mentionedIn.length }
	] as { key: Tab; label: string; short?: string; count: number | null }[]);
	/**
	 * Chaque Fiche s'ouvre sur son Texte, ou sur l'onglet que demande l'adresse (`?onglet=`,
	 * au retour d'une Relation créée, modifiée ou supprimée), ou sur ses Relations quand
	 * l'historique de l'une d'elles est ouvert.
	 */
	let tab = $derived.by<Tab>(() => {
		if (data.relationHistory) return 'relations';
		const asked = page.url.searchParams.get('onglet');
		return tabs.find((t) => t.key === asked)?.key ?? 'texte';
	});
	let tabButtons: HTMLButtonElement[] = $state([]);

	/** Les flèches passent d'un onglet à l'autre, comme le veut le motif des onglets. */
	function onTabKey(event: KeyboardEvent, index: number) {
		const by = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
		if (!by) return;
		event.preventDefault();
		const next = (index + by + tabs.length) % tabs.length;
		tab = tabs[next].key;
		tabButtons[next]?.focus();
	}

	/** L'Illustration en entier, par-dessus la page : la bannière n'en montre qu'une bande. */
	let viewer = $state<HTMLDialogElement>();

	$effect(() => rememberRecentEntry(localStorage, recentEntriesKey(data.world.id, meId), data.entry.id));
</script>

<svelte:head><title>{data.entry.name} · {data.world.name} · Entremondes</title></svelte:head>

<main>
	<header class="hero" class:illustrated={!!illustrationSrc}>
		{#if illustrationSrc}
			<img src={illustrationSrc} alt="Illustration de {data.entry.name}" />
			<button class="zoom" onclick={() => viewer?.showModal()} aria-label="Voir l'Illustration en entier">
				<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7" /></svg>
			</button>
		{:else}
			<span class="glyph" aria-hidden="true">{data.entry.name.slice(0, 1)}</span>
			<a class="add-illustration desktop-only" href="{entryHref}/illustration">Ajouter une Illustration</a>
		{/if}
		<div class="caption">
			<a class="kind" href="/mondes/{data.world.id}/fiches?type={encodeURIComponent(data.entry.kind.id)}">
				{data.entry.kind.name}
			</a>
			<h1>{data.entry.name}</h1>
			{#if data.entry.dating}
				<p class="dating">
					<a href="/mondes/{data.world.id}/frise#{factAnchor(data.entry.id)}" title="Voir sur la Frise">
						{formatDating(data.entry.dating, data.world.eraLabels)}
					</a>
				</p>
			{/if}
		</div>
	</header>

	<div class="chips">
		{#if data.entry.aliases.length}
			<ul class="aliases" aria-label="Alias">
				{#each data.entry.aliases as alias (alias)}
					<li>{alias}</li>
				{/each}
			</ul>
		{/if}
		<p class="visibility">
			Visible par&nbsp;: {visibilityLabel(data.entry.visibility, data.entry.author, data.world.myMemberId)}
		</p>
		<!-- Sur téléphone, la correction seulement ; le reste de l'écriture reste sur ordinateur. -->
		<div class="actions">
			<a class="phone-only" href="{entryHref}/corriger">Corriger</a>
			<a class="desktop-only" href="{entryHref}/modifier">Modifier</a>
			{#if illustrationSrc}
				<a class="desktop-only" href="{entryHref}/illustration">Changer l'Illustration</a>
			{/if}
			<a href="{entryHref}/historique">Historique</a>
			<span class="desktop-only delete">
				<DeleteForm action="?/supprimer" label="Supprimer" question="Supprimer la Fiche « {data.entry.name} » ?" />
			</span>
		</div>
	</div>

	<div class="tabs" role="tablist" aria-label="Contenu de la Fiche">
		{#each tabs as t, i (t.key)}
			<button
				bind:this={tabButtons[i]}
				role="tab"
				id="onglet-{t.key}"
				aria-controls="panneau-{t.key}"
				aria-selected={tab === t.key}
				aria-label={t.count === null ? t.label : `${t.label} (${t.count})`}
				tabindex={tab === t.key ? 0 : -1}
				onclick={() => (tab = t.key)}
				onkeydown={(event) => onTabKey(event, i)}
			>
				{t.short ?? t.label}{#if t.count !== null}<span class="count" aria-hidden="true">{t.count}</span>{/if}
			</button>
		{/each}
	</div>

	<div id="panneau-texte" role="tabpanel" aria-labelledby="onglet-texte" hidden={tab !== 'texte'}>
		<!-- Rendu côté serveur depuis un texte validé par le schéma : tout y est échappé. -->
		<article>{@html data.html}</article>
	</div>

	<div id="panneau-relations" role="tabpanel" aria-labelledby="onglet-relations" hidden={tab !== 'relations'}>
		<ul class="relations" aria-label="Relations">
			{#each data.entry.relations as relation (relation.id)}
				{@const other = `/mondes/${data.world.id}/fiches/${relation.other.id}`}
				<li>
					<p class="phrase">
						{#if relation.reversed}
							<a class="name" href={other}>{relation.other.name}</a>
							<span class="label">{relation.label} {data.entry.name}</span>
						{:else}
							<span class="label">{relation.label}</span>
							<a class="name" href={other}>{relation.other.name}</a>
						{/if}
					</p>
					{#if relation.visibility.level !== 'world'}
						<p class="restricted">🔒 {visibilityLabel(relation.visibility, relation.author, data.world.myMemberId)}</p>
					{/if}
					<p class="relation-links">
						<a
							class="desktop-only"
							href="/mondes/{data.world.id}/relations/{relation.id}/modifier?fiche={data.entry.id}"
							aria-label="Modifier la Relation avec {relation.other.name}"
						>
							Modifier
						</a>
						<a
							href="{entryHref}?historique={relation.id}#relation-{relation.id}"
							aria-label="Historique de la Relation avec {relation.other.name}"
						>
							Historique
						</a>
					</p>
				</li>
			{/each}
		</ul>
		{#if !data.entry.relations.length}<p class="empty">Aucune Relation.</p>{/if}
		<p class="new desktop-only"><a href="{entryHref}/relier">Relier à une autre Fiche</a></p>
		{#if data.relationHistory}
			{@const shown = data.entry.relations.find((r) => r.id === data.relationHistory!.relationId)}
			{#if shown}{@render relationHistory(data.relationHistory.versions, shown.other.name)}{/if}
		{/if}
	</div>

	<div id="panneau-notes" role="tabpanel" aria-labelledby="onglet-notes" hidden={tab !== 'notes'}>
		{#if data.entry.mentionedIn.length}
			<ol class="notes-by-date" aria-label="Notes qui la mentionnent">
				{#each data.entry.mentionedIn as note (note.id)}
					<li>
						<time datetime={note.createdAt.toISOString()}>{formatDate(note.createdAt)}</time>
						<a href="/mondes/{data.world.id}/notes/{note.id}">{note.title}</a>
					</li>
				{/each}
			</ol>
		{:else}
			<p class="empty">Aucune Note ne la mentionne.</p>
		{/if}
	</div>
</main>

{#if illustrationSrc}
	<!-- Un clic à côté de l'image la referme, comme Échap ou la croix. -->
	<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
	<dialog
		bind:this={viewer}
		class="viewer"
		aria-label="Illustration de {data.entry.name}"
		onclick={(event) => event.target === viewer && viewer?.close()}
	>
		<img src={illustrationSrc} alt="Illustration de {data.entry.name}, en entier" />
		<form method="dialog">
			<button aria-label="Fermer">
				<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
			</button>
		</form>
	</dialog>
{/if}

{#snippet relationHistory(versions: NonNullable<typeof data.relationHistory>['versions'], otherName: string)}
	{@const relationId = data.relationHistory!.relationId}
	<section id="relation-{relationId}" class="relation-history" aria-label="Historique de la Relation avec {otherName}">
		<p><a href="{entryHref}?onglet=relations">Fermer l'historique</a></p>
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
	main {
		max-width: 64rem;
		margin: 0 auto;
		padding: 1.25rem 1rem 3rem;
	}

	/* La bannière : l'Illustration, ou la Couleur du Monde quand il n'y en a pas. */
	.hero {
		position: relative;
		display: grid;
		min-height: 13rem;
		overflow: hidden;
		border-radius: var(--radius-lg);
		background:
			radial-gradient(circle at 85% 20%, color-mix(in srgb, var(--world) 45%, transparent), transparent 60%),
			linear-gradient(135deg, var(--world-soft), var(--surface-sunken));
	}
	.hero.illustrated {
		min-height: 22rem;
		background: #000;
	}
	.hero > img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	/* Le bas de l'image s'assombrit sous le titre, qui reste lisible sur n'importe quelle image. */
	.hero.illustrated::after {
		content: '';
		position: absolute;
		inset: 0;
		background: linear-gradient(to top, rgb(0 0 0 / 0.78), rgb(0 0 0 / 0.25) 35%, transparent 60%);
		pointer-events: none;
	}
	.glyph {
		position: absolute;
		right: 2rem;
		bottom: -2.5rem;
		font-family: var(--font-display);
		font-size: 14rem;
		line-height: 1;
		color: var(--world);
		opacity: 0.18;
	}
	.caption {
		position: relative;
		z-index: 1;
		align-self: end;
		padding: 1.5rem 1.75rem;
	}
	.kind {
		display: inline-block;
		padding: 0.15rem 0.75rem;
		border-radius: var(--radius-pill);
		background: var(--world);
		color: var(--on-world);
		font-size: 0.85rem;
		font-weight: 650;
		text-decoration: none;
	}
	.illustrated .kind {
		background: rgb(255 255 255 / 0.92);
		color: #1c1a1f;
	}
	h1 {
		margin: 0.4rem 0 0;
		font-size: 3.2rem;
		line-height: 1.05;
	}
	.illustrated h1 {
		color: #fff;
		text-shadow: 0 2px 12px rgb(0 0 0 / 0.5);
	}
	.dating {
		margin: 0.4rem 0 0;
		font-family: var(--font-display);
		font-size: 1.25rem;
		color: var(--text-muted);
	}
	.dating a {
		color: inherit;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.2em;
	}
	.illustrated .dating {
		color: #fff;
		text-shadow: 0 2px 12px rgb(0 0 0 / 0.5);
	}
	.zoom,
	.viewer button {
		display: grid;
		place-items: center;
		width: 2.5rem;
		height: 2.5rem;
		padding: 0;
		border: 0;
		border-radius: 50%;
	}
	.zoom {
		position: absolute;
		top: 0.75rem;
		right: 0.75rem;
		z-index: 2;
		background: rgb(0 0 0 / 0.55);
		color: #fff;
	}
	.zoom:hover {
		background: rgb(0 0 0 / 0.75);
	}
	.add-illustration {
		position: absolute;
		top: 1rem;
		right: 1rem;
		z-index: 2;
		padding: 0.3rem 0.85rem;
		border: 1px dashed var(--border-strong);
		border-radius: var(--radius-pill);
		background: var(--surface);
		color: var(--text);
		font-size: 0.9rem;
		text-decoration: none;
	}
	svg {
		width: 1.2rem;
		height: 1.2rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	/* L'Illustration en entier. */
	.viewer {
		max-width: min(92vw, 80rem);
		max-height: 92vh;
		padding: 0;
		overflow: visible;
		border: 0;
		background: transparent;
	}
	.viewer::backdrop {
		background: rgb(0 0 0 / 0.85);
	}
	.viewer img {
		display: block;
		max-width: 100%;
		max-height: 92vh;
		border-radius: var(--radius-lg);
	}
	.viewer form {
		position: absolute;
		top: -0.75rem;
		right: -0.75rem;
	}
	.viewer button {
		background: #fff;
		color: #1c1a1f;
		box-shadow: 0 4px 14px rgb(0 0 0 / 0.4);
	}

	/* Alias, Visibilité et actions, en pastilles. */
	.chips {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
		margin: 1rem 0;
	}
	.chips > p,
	.aliases {
		display: contents;
	}
	.aliases {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.aliases li,
	.visibility {
		padding: 0.2rem 0.75rem;
		border-radius: var(--radius-pill);
		background: var(--surface-sunken);
		font-size: 0.9rem;
	}
	.aliases li::before {
		content: '« ';
	}
	.aliases li::after {
		content: ' »';
	}
	.visibility {
		display: block;
		margin: 0;
		color: var(--text-muted);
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

	/* Les onglets. */
	.tabs {
		display: flex;
		gap: 0.25rem;
		margin-bottom: 1.5rem;
		border-bottom: 1px solid var(--border);
	}
	.tabs button {
		margin-bottom: -1px;
		padding: 0.6rem 1rem;
		border: 0;
		border-bottom: 3px solid transparent;
		border-radius: 0;
		background: none;
		color: var(--text-muted);
		font-weight: 600;
	}
	.tabs button:hover {
		color: var(--text);
	}
	.tabs [aria-selected='true'] {
		color: var(--world);
		border-bottom-color: var(--world);
	}
	.count {
		margin-left: 0.4rem;
		padding: 0 0.45rem;
		border-radius: var(--radius-pill);
		background: var(--surface-sunken);
		font-size: 0.8rem;
	}
	.empty {
		color: var(--text-muted);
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

	/* Les Relations, en cartes. */
	.relations {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr));
		gap: 0.75rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.relations li {
		display: grid;
		align-content: start;
		gap: 0.2rem;
		padding: 0.9rem 1rem;
		border: 1px solid var(--border);
		border-radius: var(--radius-lg);
		background: var(--surface);
	}
	.relations p {
		margin: 0;
	}
	.phrase {
		display: grid;
	}
	.label {
		font-size: 0.85rem;
		color: var(--text-muted);
	}
	.name {
		font-family: var(--font-display);
		font-size: 1.25rem;
		font-weight: 600;
		text-decoration: none;
	}
	.name:hover {
		text-decoration: underline;
	}
	.restricted {
		font-size: 0.85rem;
		color: var(--restricted);
	}
	.relation-links {
		display: flex;
		gap: 0.75rem;
		margin-top: 0.35rem !important;
		font-size: 0.85rem;
	}
	.relation-links a {
		color: var(--text-muted);
	}
	.new {
		margin: 1rem 0 0;
	}
	.new a {
		display: inline-block;
		padding: 0.4rem 1rem;
		border: 1px dashed var(--border-strong);
		border-radius: var(--radius-pill);
		color: var(--text);
		text-decoration: none;
	}
	.new a:hover {
		border-color: var(--world);
		color: var(--world);
	}

	/* Les Notes qui la mentionnent, par date, sur un fil. */
	.notes-by-date {
		margin: 0;
		padding: 0 0 0 1.25rem;
		border-left: 2px solid var(--world-soft);
		list-style: none;
	}
	.notes-by-date li {
		position: relative;
		padding: 0.4rem 0 0.9rem;
	}
	.notes-by-date li::before {
		content: '';
		position: absolute;
		left: -1.25rem;
		top: 0.85rem;
		width: 0.75rem;
		height: 0.75rem;
		margin-left: -0.45rem;
		border-radius: 50%;
		background: var(--world);
		box-shadow: 0 0 0 4px var(--bg);
	}
	.notes-by-date time {
		display: block;
		font-size: 0.85rem;
		color: var(--text-muted);
	}
	.notes-by-date a {
		font-size: 1.1rem;
		font-weight: 600;
	}

	/* L'historique d'une Relation, sous les cartes. */
	.relation-history {
		margin: 1.25rem 0 1rem;
		padding: 0.75rem 1.25rem;
		border: 1px solid var(--border);
		border-radius: var(--radius-lg);
		background: var(--surface);
	}
	.relation-history ol {
		display: grid;
		gap: 1rem;
		padding-left: 1rem;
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
		padding: 0 0.4rem;
		border-radius: var(--radius-pill);
		background: var(--world-soft);
		font-size: 0.8em;
	}

	/* Téléphone (`phoneMedia`) : la bannière sur toute la largeur, onglets collés sous l'en-tête. */
	@media (max-width: 40rem) {
		main {
			padding: 0 0 6rem;
		}
		.hero {
			border-radius: 0;
		}
		.hero.illustrated {
			min-height: 18rem;
		}
		.caption {
			padding: 1.25rem 1rem;
		}
		h1 {
			font-size: 2.3rem;
		}
		.chips,
		.tabs,
		[role='tabpanel'] {
			margin-left: 1rem;
			margin-right: 1rem;
		}
		.actions {
			margin-left: 0;
		}
		.tabs {
			position: sticky;
			top: 0;
			z-index: 2;
			background: var(--bg);
		}
		.tabs button {
			flex: 1;
			padding: 0.75rem 0.25rem;
		}
	}
</style>
