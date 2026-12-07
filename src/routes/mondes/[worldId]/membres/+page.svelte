<script lang="ts">
	import { enhance } from '$app/forms';
	import { memberNameProblems } from '#lib/member-name-problems.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const me = $derived(data.members.find((m) => m.isMe));
</script>

<svelte:head><title>Membres · {data.world.name} · Entremondes</title></svelte:head>

<main>
	<h1>Membres</h1>

	<ul aria-label="Membres">
		{#each data.members as member (member.id)}
			<li>
				{#if member.accountImage}
					<img class="avatar" src={member.accountImage} alt="" width="32" height="32" />
				{:else}
					<span class="avatar" aria-hidden="true">{member.accountName.slice(0, 1)}</span>
				{/if}
				<span>
					<strong>{member.name}</strong>
					{#if member.isGameMaster}<span class="role">MJ</span>{/if}
					{#if member.isMe}<span class="role">toi</span>{/if}
					<br /><small>{member.accountName}</small>
				</span>
			</li>
		{/each}
	</ul>

	{#if me}
		<section>
			<h2>Changer mon Nom de Membre</h2>
			<form method="post" action="?/rename" use:enhance>
				<label>
					Mon Nom de Membre
					<input name="memberName" required value={form?.memberName ?? me.name} />
				</label>
				{#if form?.problem}
					<p class="problem" role="alert">{memberNameProblems[form.problem]}</p>
				{/if}
				<button>Changer</button>
			</form>
		</section>
	{/if}
</main>

<style>
	main {
		max-width: 40rem;
		margin: 2rem auto;
		padding: 0 1rem;
	}
	ul {
		list-style: none;
		padding: 0;
		display: grid;
		gap: 0.75rem;
	}
	li {
		display: flex;
		gap: 0.75rem;
		align-items: center;
	}
	.avatar {
		width: 2rem;
		height: 2rem;
		border-radius: 50%;
		display: grid;
		place-items: center;
		background: #ddd;
		object-fit: cover;
	}
	.role {
		font-size: 0.8em;
		margin-left: 0.5em;
		opacity: 0.7;
	}
	form {
		display: flex;
		gap: 0.5rem;
		align-items: end;
		flex-wrap: wrap;
	}
	label {
		display: grid;
		gap: 0.25rem;
	}
	.problem {
		color: #b00020;
		flex-basis: 100%;
	}
</style>
