<script lang="ts">
	import { formatDating } from '#lib/dating.ts';
	import { byCentury, centuryLabel, factAnchor } from '#lib/timeline.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const base = $derived(`/mondes/${data.world.id}`);
	/** Les faits sous leurs repères de siècle ; seuls les siècles qui en ont un figurent. */
	const sections = $derived(byCentury(data.facts, (fact) => fact.dating.start.year));
</script>

<svelte:head><title>Frise · {data.world.name} · Entremondes</title></svelte:head>

<main>
	<h1>Frise</h1>

	{#if sections.length}
		<nav class="centuries" aria-label="Siècles">
			{#each sections as { century } (century.anchor)}
				<a href="#{century.anchor}">{centuryLabel(century)}</a>
			{/each}
		</nav>

		{#each sections as { century, rows } (century.anchor)}
			<section aria-labelledby={century.anchor}>
				<h2 id={century.anchor}>{centuryLabel(century)}</h2>
				<ol>
					{#each rows as fact (fact.id)}
						<li id={factAnchor(fact.id)}>
							<span class="date">{formatDating(fact.dating)}</span>
							<a href="{base}/fiches/{fact.id}">{fact.name}</a>
							<span class="kind">{fact.kind.name}</span>
						</li>
					{/each}
				</ol>
			</section>
		{/each}
	{:else}
		<p>Aucun fait sur la Frise pour l’instant.</p>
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
	.hint {
		color: var(--text-muted);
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
