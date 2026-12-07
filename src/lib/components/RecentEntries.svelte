<script lang="ts">
	import { readRecentEntries, recentEntriesHref, recentEntriesKey } from '#lib/recent-entries.ts';

	interface Props {
		worldId: string;
		/** Le Membre lecteur : chacun ses Fiches vues récemment, même dans un navigateur partagé. */
		memberId: string;
	}

	let { worldId, memberId }: Props = $props();

	type RecentEntry = { id: string; name: string; kind: { id: string; name: string } };
	/** `null` tant que la porte n'a pas répondu. */
	let entries = $state<RecentEntry[] | null>(null);

	$effect(() => {
		const ids = readRecentEntries(localStorage, recentEntriesKey(worldId, memberId));
		if (!ids.length) {
			entries = [];
			return;
		}
		const pending = new AbortController();
		fetch(recentEntriesHref(worldId, ids), { signal: pending.signal })
			.then((response) => (response.ok ? response.json() : []))
			.then((found: RecentEntry[]) => (entries = found))
			.catch((e) => {
				if (!(e instanceof DOMException && e.name === 'AbortError')) throw e;
			});
		return () => pending.abort();
	});
</script>

{#if entries?.length}
	<ul aria-label="Fiches vues récemment">
		{#each entries as entry (entry.id)}
			<li>
				<a href="/mondes/{worldId}/fiches/{entry.id}">
					<span class="name">{entry.name}</span>
					<small>{entry.kind.name}</small>
				</a>
			</li>
		{/each}
	</ul>
{:else if entries}
	<p class="empty">Aucune Fiche vue récemment.</p>
{/if}

<style>
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	a {
		display: flex;
		flex-direction: column;
		justify-content: center;
		min-height: 3rem;
		padding: 0.25rem 0;
		border-bottom: 1px solid #eee;
		color: inherit;
		text-decoration: none;
	}
	.name {
		font-weight: bold;
	}
	small,
	.empty {
		color: #666;
	}
</style>
