<script lang="ts">
	import AccountBar from '#lib/components/AccountBar.svelte';
	import { memberNameProblems } from '#lib/member-name-problems.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const problems = {
		'world-name-required': 'Donne un nom au Monde.',
		...memberNameProblems
	};
</script>

<svelte:head><title>Mes Mondes · Entremondes</title></svelte:head>

<main>
	{#if data.account}<AccountBar account={data.account} />{/if}
	<h1>Mes Mondes</h1>

	{#if data.worlds.length > 0}
		<ul>
			{#each data.worlds as world (world.id)}
				<li>
					<a href="/mondes/{world.id}">{world.name}</a>
					{#if world.isGameMaster}<span class="role">MJ</span>{/if}
				</li>
			{/each}
		</ul>
	{:else}
		<p>Tu n'es encore Membre d'aucun Monde.</p>
	{/if}

	<section>
		<h2>Créer un Monde</h2>
		<p>Tu en deviendras le MJ.</p>
		<form method="post" action="?/create">
			<label>
				Nom du Monde
				<input name="name" required value={form?.name ?? ''} />
			</label>
			<label>
				Ton Nom de Membre dans ce Monde
				<input name="memberName" required value={form?.memberName ?? data.accountName} />
			</label>
			{#if form?.problem}
				<p class="problem" role="alert">{problems[form.problem]}</p>
			{/if}
			<button>Créer le Monde</button>
		</form>
	</section>
</main>

<style>
	main {
		max-width: 40rem;
		margin: 2rem auto;
		padding: 0 1rem;
	}
	form {
		display: grid;
		gap: 0.75rem;
		max-width: 24rem;
	}
	label {
		display: grid;
		gap: 0.25rem;
	}
	.role {
		font-size: 0.8em;
		margin-left: 0.5em;
		opacity: 0.7;
	}
	.problem {
		color: #b00020;
	}
</style>
