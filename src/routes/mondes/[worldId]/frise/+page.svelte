<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { compareBounds, formatBound, formatDating, monthNames } from '#lib/dating.ts';
	import { datingProblems } from '#lib/entry-problems.ts';
	import { byCentury, centuryLabel, currentDateWithin, factAnchor, withCurrentDate } from '#lib/timeline.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const base = $derived(`/mondes/${data.world.id}`);
	const eras = $derived(data.world.eraLabels);
	/** Les faits, et la Date en cours à son rang si elle est dans la période filtrée. */
	const rows = $derived(
		withCurrentDate(data.facts, (fact) => fact.dating.start, currentDateWithin(data.world.currentDate, data.period))
	);
	/** Les lignes sous leurs repères de siècle ; seuls les siècles qui en ont un figurent. */
	const sections = $derived(
		byCentury(rows, (row) => (row.kind === 'today' ? row.bound.year : row.fact.dating.start.year))
	);

	/** Les réglages tels qu'affichés : ce qui vient d'être refusé, sinon ceux du Monde. */
	const shown = $derived(
		form?.typed ?? {
			eraLabels: { positive: eras.positive ?? '', negative: eras.negative ?? '' },
			currentDate: {
				year: data.world.currentDate ? String(data.world.currentDate.year) : '',
				month: data.world.currentDate?.month ? String(data.world.currentDate.month) : '',
				day: data.world.currentDate?.day ? String(data.world.currentDate.day) : ''
			}
		}
	);

	/**
	 * Deux faits voisins au même rang : l'ordre manuel peut les échanger. La Date en cours n'en
	 * sépare jamais. Sous un filtre de période, un voisin de même rang peut être caché : pas de flèches.
	 */
	type Row = (typeof rows)[number];
	const sameRank = (a: Row | undefined, b: Row | undefined) =>
		!filtered &&
		a?.kind === 'fact' &&
		b?.kind === 'fact' &&
		compareBounds(a.fact.dating.start, b.fact.dating.start) === 0;

	// Le filtre de période. Sans JavaScript, le formulaire GET suffit (un champ vide est ignoré) ;
	// avec, un champ vide n'entre pas dans l'adresse.
	const filtered = $derived(data.period.from !== null || data.period.to !== null);

	function filter(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
		event.preventDefault();
		const params = new URLSearchParams();
		for (const [name, value] of new FormData(event.currentTarget)) {
			if (typeof value === 'string' && value.trim()) params.set(name, value.trim());
		}
		const query = params.toString();
		goto(`${base}/frise${query ? `?${query}` : ''}`, { reset: false });
	}
</script>

<svelte:head><title>Frise · {data.world.name} · Entremondes</title></svelte:head>

<!-- L'ordre manuel, sur ordinateur : seulement vers un voisin visible de même rang. -->
{#snippet reorder(fact: { id: string; name: string }, up: boolean, down: boolean)}
	{#if up || down}
		<form method="POST" action="{base}/frise/deplacer{page.url.search}" class="reorder desktop-only">
			<input type="hidden" name="entryId" value={fact.id} />
			{#if up}
				<button name="direction" value="monter" aria-label="Monter « {fact.name} »" title="Monter">↑</button>
			{/if}
			{#if down}
				<button name="direction" value="descendre" aria-label="Descendre « {fact.name} »" title="Descendre">↓</button>
			{/if}
		</form>
	{/if}
{/snippet}

<main>
	<h1>Frise</h1>

	{#if data.world.isGameMaster}
		<details class="settings desktop-only" open={!!form?.problem}>
			<summary>Réglages de la Frise</summary>
			<form method="post" action="?/reglages">
				<fieldset>
					<legend>Libellés d’ère</legend>
					<label>
						Années à partir de 0
						<input name="ereApres" size="10" placeholder="ap. C." value={shown.eraLabels.positive} />
					</label>
					<label>
						Années avant 0
						<input name="ereAvant" size="10" placeholder="av. C." value={shown.eraLabels.negative} />
					</label>
				</fieldset>
				<fieldset>
					<legend>Date en cours</legend>
					<label>
						Année
						<input name="dateAnnee" inputmode="numeric" size="6" value={shown.currentDate.year} />
					</label>
					<label>
						Mois
						<select name="dateMois" value={shown.currentDate.month}>
							<option value="">—</option>
							{#each monthNames as month, i (month)}
								<option value={String(i + 1)}>{month}</option>
							{/each}
						</select>
					</label>
					<label>
						Jour
						<input name="dateJour" inputmode="numeric" size="2" value={shown.currentDate.day} />
					</label>
				</fieldset>
				{#if form?.problem}
					<p class="problem" role="alert">{datingProblems[form.problem]}</p>
				{/if}
				<div class="actions">
					<button type="submit">Enregistrer les réglages</button>
					{#if data.world.currentDate}
						<button type="submit" formaction="?/effacerDate">Effacer la Date en cours</button>
					{/if}
				</div>
			</form>
		</details>
	{/if}

	<form class="period" role="search" aria-label="Période" method="GET" onsubmit={filter}>
		<label>De l’an <input type="number" step="1" name="de" value={data.period.from ?? ''} /></label>
		<label>à l’an <input type="number" step="1" name="a" value={data.period.to ?? ''} /></label>
		<button type="submit">Filtrer</button>
		{#if filtered}<a href="{base}/frise">Toute la Frise</a>{/if}
	</form>
	{#if filtered && sections.length}
		<p class="hint desktop-only">Pour changer l’ordre des faits, affiche toute la Frise.</p>
	{/if}

	{#if sections.length}
		<nav class="centuries" aria-label="Siècles">
			{#each sections as { century } (century.anchor)}
				<a href="#{century.anchor}">{centuryLabel(century, eras)}</a>
			{/each}
		</nav>

		{#each sections as { century, rows } (century.anchor)}
			<section aria-labelledby={century.anchor}>
				<h2 id={century.anchor}>{centuryLabel(century, eras)}</h2>
				<ol>
					{#each rows as row, i (row.kind === 'today' ? 'aujourd-hui' : row.fact.id)}
						{#if row.kind === 'today'}
							<li class="today">Aujourd’hui · {formatBound(row.bound, eras)}</li>
						{:else}
							{@const fact = row.fact}
							<li id={factAnchor(fact.id)}>
								<span class="date">{formatDating(fact.dating, eras)}</span>
								<a href="{base}/fiches/{fact.id}">{fact.name}</a>
								<span class="kind">{fact.kind.name}</span>
								{@render reorder(fact, sameRank(rows[i - 1], row), sameRank(row, rows[i + 1]))}
							</li>
						{/if}
					{/each}
				</ol>
			</section>
		{/each}
	{:else}
		<p>{filtered ? 'Aucun fait sur la Frise dans cette période.' : 'Aucun fait sur la Frise pour l’instant.'}</p>
		<p class="hint">
			Pour y placer une Fiche, donne-lui une date&nbsp;: «&nbsp;Place sur la Frise&nbsp;», dans le formulaire de la
			Fiche.
		</p>
	{/if}
</main>

<style>
	main {
		max-width: 40rem;
		margin: 2rem auto;
		padding: 0 1rem;
	}
	.period {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem 0.75rem;
		margin-bottom: 1.25rem;
	}
	.period input {
		width: 6rem;
	}
	.hint {
		color: var(--text-muted);
	}
	.settings {
		margin-bottom: 1.5rem;
		padding: 0.5rem 0.75rem;
		border: 1px solid var(--border);
		border-radius: 4px;
	}
	.settings summary {
		cursor: pointer;
		font-weight: 600;
	}
	.settings form {
		display: grid;
		gap: 0.75rem;
		margin-top: 0.75rem;
	}
	.settings fieldset {
		display: flex;
		flex-wrap: wrap;
		align-items: end;
		gap: 0.5rem;
		border: 1px solid var(--border);
		border-radius: 4px;
	}
	.settings label {
		display: grid;
		gap: 0.25rem;
	}
	.settings .actions {
		display: flex;
		gap: 0.5rem;
	}
	.problem {
		margin: 0;
		color: var(--danger);
	}
	/* La Date en cours : un repère, pas un fait. */
	li.today {
		font-weight: 650;
		color: var(--world);
	}
	li.today::before {
		border-radius: 2px;
		transform: rotate(45deg);
	}
	.centuries {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
		margin-bottom: 1.5rem;
	}
	.centuries a {
		padding: 0.15rem 0.75rem;
		border: 1px solid var(--border);
		border-radius: var(--radius-pill);
		color: inherit;
		font-size: 0.9rem;
		text-decoration: none;
		white-space: nowrap;
	}
	.centuries a:hover {
		border-color: var(--world);
		color: var(--world);
	}
	/* Un repère de siècle coupe le fil de la Frise. */
	h2 {
		margin: 1.5rem 0 0.25rem;
		font-family: var(--font-display);
		font-size: 1.1rem;
		font-variant: small-caps;
		letter-spacing: 0.06em;
		color: var(--text-muted);
		scroll-margin-top: 1rem;
	}
	ol {
		margin: 0;
		padding: 0 0 0 1.25rem;
		border-left: 2px solid var(--world-soft);
		list-style: none;
	}
	li {
		position: relative;
		padding: 0.4rem 0 0.9rem;
		scroll-margin-top: 1rem;
	}
	li::before {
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
	/* Le fait qu'une Fiche vient de désigner. */
	li:target a {
		background: var(--world-soft);
	}
	.date {
		display: block;
		font-size: 0.85rem;
		color: var(--text-muted);
	}
	li a {
		font-size: 1.1rem;
		font-weight: 600;
	}
	.reorder {
		display: inline-flex;
		gap: 0.2rem;
		margin-left: 0.4rem;
		vertical-align: 0.15em;
	}
	.reorder button {
		padding: 0 0.45rem;
		border: 1px solid var(--border);
		border-radius: var(--radius-pill);
		background: none;
		color: var(--text-muted);
		font-size: 0.8rem;
		line-height: 1.4;
		cursor: pointer;
	}
	.reorder button:hover {
		border-color: var(--world);
		color: var(--world);
	}
	.kind {
		display: inline-block;
		margin-left: 0.4rem;
		padding: 0.05rem 0.6rem;
		border-radius: var(--radius-pill);
		background: var(--world-soft);
		color: var(--text);
		font-size: 0.8rem;
		font-weight: 650;
		vertical-align: 0.15em;
	}
</style>
