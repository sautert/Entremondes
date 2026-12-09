<script lang="ts">
	import SearchBox from './SearchBox.svelte';
	import RecentEntries from './RecentEntries.svelte';

	interface Props {
		world: { id: string; name: string; myMemberId: string };
	}

	let { world }: Props = $props();

	/** Referme la recherche : elle a son entrée d'historique (`openPhoneSearch`), le retour la retire. */
	function close() {
		history.back();
	}
</script>

<div class="phone-search" role="dialog" aria-modal="true" aria-label="Rechercher dans {world.name}">
	<div class="bar">
		<button type="button" class="close" onclick={close} aria-label="Fermer la recherche">
			<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
		</button>
		<span>{world.name}</span>
	</div>
	<SearchBox worldId={world.id} fullScreen onclose={close}>
		{#snippet idle()}
			<h2>Vues récemment</h2>
			<RecentEntries worldId={world.id} memberId={world.myMemberId} />
		{/snippet}
	</SearchBox>
</div>

<style>
	.phone-search {
		position: fixed;
		inset: 0;
		z-index: 20;
		overflow-y: auto;
		padding: 0.5rem 1rem 2rem;
		background: var(--surface);
	}
	.bar {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		margin-bottom: 0.5rem;
		font-weight: bold;
	}
	.close {
		display: grid;
		place-items: center;
		width: 2.75rem;
		height: 2.75rem;
		border: 0;
		background: none;
		cursor: pointer;
	}
	svg {
		width: 1.4rem;
		height: 1.4rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
	}
	h2 {
		margin: 1.25rem 0 0.25rem;
		font-size: 0.85rem;
		color: var(--text-muted);
	}
</style>
