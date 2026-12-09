<script lang="ts">
	import { memberNameProblems } from '#lib/member-name-problems.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<svelte:head><title>Rejoindre {data.worldName} · Entremondes</title></svelte:head>

<main>
	<h1>Rejoindre {data.worldName}</h1>
	<p>Tu es invité dans ce Monde. Choisis le nom sous lequel les autres Membres te verront.</p>
	<form method="post" action="?/join">
		<label>
			Ton Nom de Membre dans ce Monde
			<input name="memberName" required value={form?.memberName ?? data.accountName} />
		</label>
		{#if form?.problem}
			<p class="problem" role="alert">{memberNameProblems[form.problem]}</p>
		{/if}
		<button>Entrer dans le Monde</button>
	</form>
</main>

<style>
	main {
		max-width: 32rem;
		margin: 4rem auto;
		padding: 0 1rem;
	}
	form {
		display: grid;
		gap: 0.75rem;
	}
	label {
		display: grid;
		gap: 0.25rem;
	}
	.problem {
		color: var(--danger);
	}
</style>
