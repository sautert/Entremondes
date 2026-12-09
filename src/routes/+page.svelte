<script lang="ts">
	import AccountBar from '#lib/components/AccountBar.svelte';
	import ThemeToggle from '#lib/components/ThemeToggle.svelte';
	import { memberNameProblems } from '#lib/member-name-problems.ts';
	import { worldColorStyle } from '#lib/world-colors.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const problems = {
		'world-name-required': 'Donne un nom au Monde.',
		...memberNameProblems
	};
</script>

<svelte:head><title>Mes Mondes · Entremondes</title></svelte:head>

<main>
	<div class="bar">
		<ThemeToggle />
		{#if data.account}<AccountBar account={data.account} />{/if}
	</div>
	<h1>Mes Mondes</h1>

	{#if data.worlds.length > 0}
		<ul class="worlds">
			{#each data.worlds as world (world.id)}
				<li style={worldColorStyle(world.color)}>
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
	.bar {
		display: flex;
		justify-content: flex-end;
		align-items: center;
		gap: 0.75rem;
		font-size: 0.9rem;
	}
	h1 {
		font-size: 2.6rem;
	}
	/* Chaque Monde en bannière de sa Couleur, comme l'en-tête d'une Fiche sans Illustration. */
	.worlds {
		list-style: none;
		padding: 0;
		display: grid;
		gap: 0.75rem;
	}
	.worlds li {
		position: relative;
		display: flex;
		align-items: center;
		gap: 0.75rem;
		min-height: 5rem;
		padding: 1rem 1.25rem;
		border-radius: var(--radius-lg);
		background:
			radial-gradient(circle at 90% 10%, color-mix(in srgb, var(--world) 40%, transparent), transparent 65%),
			linear-gradient(135deg, var(--world-soft), var(--surface-sunken));
		transition: transform 0.12s;
	}
	.worlds li:hover {
		transform: translateY(-2px);
	}
	.worlds a {
		color: var(--text);
		font-family: var(--font-display);
		font-size: 1.5rem;
		font-variant: small-caps;
		letter-spacing: 0.04em;
		text-decoration: none;
	}
	/* Toute la carte mène au Monde. */
	.worlds a::after {
		content: '';
		position: absolute;
		inset: 0;
	}
	.worlds li:hover a {
		text-decoration: underline;
	}
	.role {
		margin-left: auto;
		padding: 0.05rem 0.6rem;
		font-size: 0.8rem;
		font-weight: 650;
		color: var(--on-world);
		background: var(--world);
		border-radius: var(--radius-pill);
	}
	section {
		margin-top: 2.5rem;
	}
	.problem {
		color: var(--danger);
	}
</style>
