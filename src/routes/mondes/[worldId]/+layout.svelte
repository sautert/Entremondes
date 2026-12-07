<script lang="ts">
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
</header>

{@render children()}

<style>
	header {
		padding: 0.5rem 1rem;
		border-bottom: 1px solid #ddd;
	}
	summary {
		cursor: pointer;
		font-weight: bold;
	}
	nav ul {
		margin: 0.5rem 0 0;
		padding-left: 1rem;
	}
</style>
