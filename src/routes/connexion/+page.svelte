<script lang="ts">
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head><title>Connexion · Entremondes</title></svelte:head>

<main>
	<h1>Entremondes</h1>

	{#if data.currentName}
		<p>Connecté sous le nom de {data.currentName}. <a href="/">Mes Mondes</a></p>
	{/if}

	{#if data.testPersonas.length > 0}
		<section>
			<h2>Connexion de test</h2>
			<p>Se connecter sous une personne fictive :</p>
			<form method="post" action="?/test">
				<input type="hidden" name="suite" value={data.returnTo} />
				{#each data.testPersonas as persona (persona.key)}
					<button name="persona" value={persona.key}>{persona.name}</button>
				{/each}
			</form>
		</section>
	{:else}
		<p>La connexion par Discord arrive bientôt.</p>
	{/if}
</main>

<style>
	main {
		max-width: 32rem;
		margin: 4rem auto;
		padding: 0 1rem;
	}
	form {
		display: flex;
		gap: 0.5rem;
		flex-wrap: wrap;
	}
</style>
