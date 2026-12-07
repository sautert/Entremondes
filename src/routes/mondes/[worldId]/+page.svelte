<script lang="ts">
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head><title>{data.world.name} · Entremondes</title></svelte:head>

<main>
	<h1>{data.world.name}</h1>
	{#if data.world.isGameMaster}<p>Tu es le MJ de ce Monde.</p>{/if}

	<section>
		<h2>Types</h2>
		<ul>
			{#each data.world.kinds as kind (kind.id)}
				<li>{kind.name}</li>
			{/each}
		</ul>
	</section>
</main>

<style>
	main {
		max-width: 40rem;
		margin: 2rem auto;
		padding: 0 1rem;
	}
</style>
