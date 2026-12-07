<script lang="ts">
	import { enhance } from '$app/forms';
	import { memberNameProblems } from '#lib/member-name-problems.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const me = $derived(data.members.find((m) => m.isMe));
	/** Le MJ seul reçoit les Membres retirés : lui seul retire et réintègre. */
	const isGameMaster = $derived(data.removedMembers !== null);
	/** Le Membre dont le MJ confirme le retrait. */
	let confirming = $state<string | null>(null);
</script>

{#snippet identity(member: (typeof data.members)[number])}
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
{/snippet}

<svelte:head><title>Membres · {data.world.name} · Entremondes</title></svelte:head>

<main>
	<h1>Membres</h1>

	<ul aria-label="Membres">
		{#each data.members as member (member.id)}
			<li>
				{@render identity(member)}
				{#if isGameMaster && !member.isGameMaster}
					{#if confirming === member.id}
						<form
							class="confirm"
							method="post"
							action="?/remove"
							aria-label="Retirer {member.name}"
							use:enhance={() =>
								async ({ update }) => {
									confirming = null;
									await update();
								}}
						>
							<input type="hidden" name="memberId" value={member.id} />
							<p>
								Retirer {member.name} du Monde ? Ses Fiches, Notes et Relations restent, mais
								{member.name} ne verra plus rien de ce Monde.
							</p>
							<button>Confirmer le retrait</button>
							<button type="button" onclick={() => (confirming = null)}>Annuler</button>
						</form>
					{:else}
						<button type="button" class="remove" aria-label="Retirer {member.name}" onclick={() => (confirming = member.id)}>
							Retirer
						</button>
					{/if}
				{/if}
			</li>
		{/each}
	</ul>

	{#if data.removedMembers?.length}
		<details>
			<summary>Membres retirés ({data.removedMembers.length})</summary>
			<ul aria-label="Membres retirés">
				{#each data.removedMembers as member (member.id)}
					<li>
						{@render identity(member)}
						<form class="reinstate" method="post" action="?/reinstate" use:enhance>
							<input type="hidden" name="memberId" value={member.id} />
							<button aria-label="Réintégrer {member.name}">Réintégrer</button>
						</form>
					</li>
				{/each}
			</ul>
		</details>
	{/if}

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
		flex-wrap: wrap;
	}
	.remove,
	.reinstate {
		margin-left: auto;
	}
	.confirm {
		flex-basis: 100%;
		padding: 0.5rem;
		border: 1px solid #b00020;
		border-radius: 4px;
	}
	.confirm p {
		margin: 0;
		flex-basis: 100%;
	}
	details {
		margin: 1.5rem 0;
	}
	summary {
		cursor: pointer;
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
