<script lang="ts">
	import AccountBar from '#lib/components/AccountBar.svelte';
	import SearchBox from '#lib/components/SearchBox.svelte';
	import DeletedNotice from '#lib/components/DeletedNotice.svelte';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();

	const otherWorlds = $derived(data.myWorlds.filter((w) => w.id !== data.world.id));
</script>

<header>
	<details>
		<summary aria-label="Changer de Monde">{data.world.name}</summary>
		<nav aria-label="Mes Mondes">
			<ul>
				{#each otherWorlds as world (world.id)}
					<li><a href="/mondes/{world.id}">{world.name}</a></li>
				{/each}
				<li><a href="/">Tous mes Mondes</a></li>
			</ul>
		</nav>
	</details>
	<nav aria-label="Ce Monde">
		<a href="/mondes/{data.world.id}">Accueil</a>
		<a href="/mondes/{data.world.id}/fiches">Fiches</a>
		<a href="/mondes/{data.world.id}/notes">Notes</a>
		<a href="/mondes/{data.world.id}/membres">Membres</a>
		{#if data.world.isGameMaster}<a href="/mondes/{data.world.id}/corbeille">Corbeille</a>{/if}
	</nav>
	<SearchBox worldId={data.world.id} />
	{#if data.account}<AccountBar account={data.account} />{/if}
</header>

{@render children()}

<DeletedNotice worldId={data.world.id} />

<style>
	header {
		display: flex;
		gap: 1.5rem;
		align-items: start;
		padding: 0.5rem 1rem;
		border-bottom: 1px solid #ddd;
	}
	summary {
		cursor: pointer;
		font-weight: bold;
	}
	header > nav {
		display: flex;
		gap: 1rem;
	}
	nav ul {
		margin: 0.5rem 0 0;
		padding-left: 1rem;
	}
</style>
