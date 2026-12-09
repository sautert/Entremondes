<script lang="ts">
	import { formatDateTime } from '#lib/dates.ts';
	import { changedLabel, natureLabel } from '#lib/history.ts';
	import type { HistoryRevision } from '#lib/server/world-gateway.ts';

	interface Props {
		versions: HistoryRevision<string>[];
		/** L'adresse où ouvrir une Version. */
		hrefOf: (version: HistoryRevision<string>) => string;
	}

	let { versions, hrefOf }: Props = $props();
</script>

<ol class="history" aria-label="Versions">
	{#each versions as version, i (version.revisionId)}
		{@const nature = natureLabel(version.nature)}
		{@const changed = changedLabel(version.changed)}
		<li>
			<a href={hrefOf(version)}
				><time datetime={version.createdAt.toISOString()}>{formatDateTime(version.createdAt)}</time></a
			>
			· {version.savedBy.name}
			{#if nature}· <em>{nature}</em>{/if}
			{#if changed}· {changed}{/if}
			{#if i === 0}<span class="current">version actuelle</span>{/if}
		</li>
	{/each}
</ol>

<style>
	.history {
		list-style: none;
		padding: 0;
		display: grid;
		gap: 0.5rem;
	}
	.current {
		margin-left: 0.5rem;
		font-size: 0.8em;
		padding: 0 0.3rem;
		border-radius: 3px;
		background: var(--world-soft);
	}
</style>
