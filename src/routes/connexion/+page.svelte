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

	{#if data.refusal === 'invite-required'}
		<p class="problem" role="alert">
			Il faut une Invitation pour ouvrir un compte. Demande le lien au MJ de ton Monde, puis
			ouvre-le avant de te connecter.
		</p>
	{:else if data.refusal}
		<p class="problem" role="alert">La connexion par Discord n'a pas abouti. Réessaie.</p>
	{/if}

	{#if data.discord}
		<form method="post" action="?/discord">
			<input type="hidden" name="suite" value={data.returnTo} />
			<button>Se connecter avec Discord</button>
		</form>
	{:else}
		<p>La connexion par Discord n'est pas configurée.</p>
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
	.problem {
		color: var(--danger);
	}
</style>
