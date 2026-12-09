<script lang="ts">
	import Highlight from './Highlight.svelte';
	import { formatDate } from '#lib/dates.ts';
	import type { SearchHit } from '#lib/search.ts';

	interface Props {
		hit: SearchHit<Date | string>;
	}

	let { hit }: Props = $props();
</script>

{#if hit.type === 'entry'}
	<span class="title"><Highlight parts={hit.name} /></span>
	<small>{hit.kind.name}</small>
	{#if hit.found && 'alias' in hit.found}
		<span class="found">alias <Highlight parts={hit.found.alias} /></span>
	{:else if hit.found}
		<span class="found"><Highlight parts={hit.found.excerpt} /></span>
	{/if}
{:else}
	{@const date = new Date(hit.createdAt)}
	<span class="title"><Highlight parts={hit.title} /></span>
	<small>Note · {hit.kind.name} · <time datetime={date.toISOString()}>{formatDate(date)}</time></small>
	{#if hit.excerpt}
		<span class="found"><Highlight parts={hit.excerpt} /></span>
	{/if}
{/if}

<style>
	/* Le titre est le lien : de la Couleur du Monde, comme les autres liens. */
	.title {
		color: var(--world);
		font-weight: 600;
	}
	small {
		margin-left: 0.5em;
		color: var(--text-muted);
	}
	.found {
		display: block;
		font-size: 0.9em;
		color: var(--text-muted);
	}
</style>
