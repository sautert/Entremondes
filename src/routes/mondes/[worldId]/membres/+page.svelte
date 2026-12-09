<script lang="ts">
	import { enhance } from '$app/forms';
	import { memberNameProblems } from '#lib/member-name-problems.ts';
	import { worldColors, type WorldColor } from '#lib/world-colors.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const me = $derived(data.members.find((m) => m.isMe));
	/** Le MJ seul retire et réintègre. */
	const isGameMaster = $derived(data.world.isGameMaster);
	/** Le Membre dont le MJ confirme le retrait. */
	let confirming = $state<string | null>(null);

	const colorChoices = Object.entries(worldColors) as [WorldColor, (typeof worldColors)[WorldColor]][];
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
						<button
							type="button"
							class="remove"
							aria-label="Retirer {member.name}"
							onclick={() => (confirming = member.id)}
						>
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
			<h2>Ma Couleur pour ce Monde</h2>
			<p class="hint">
				Elle n'est que pour toi : chacun choisit la sienne, pour reconnaître ses Mondes d'un coup d'œil.
			</p>
			<form
				class="colors"
				method="post"
				action="?/color"
				use:enhance={() =>
					async ({ update }) =>
						update({ reset: false })}
			>
				<fieldset>
					<legend class="visually-hidden">Couleur du Monde</legend>
					{#each colorChoices as [value, { label, strong, darkStrong }] (value)}
						<label class="swatch" style="--swatch: light-dark({strong}, {darkStrong})">
							<input
								type="radio"
								name="color"
								{value}
								checked={data.world.color === value}
								onchange={(event) => event.currentTarget.form?.requestSubmit()}
							/>
							<span class="chip" aria-hidden="true"></span>
							{label}
						</label>
					{/each}
				</fieldset>
				<noscript><button>Choisir</button></noscript>
				{#if form?.colorProblem}
					<p class="problem" role="alert">Choisis une Couleur de la liste.</p>
				{/if}
			</form>
		</section>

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
		border: 1px solid var(--danger);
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
		background: var(--border);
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
		color: var(--danger);
		flex-basis: 100%;
	}
	.hint {
		margin-top: -0.5rem;
		color: var(--text-muted);
	}
	fieldset {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(8.5rem, 1fr));
		gap: 0.5rem;
		width: 100%;
		margin: 0;
		padding: 0;
		border: none;
	}
	.swatch {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.45rem 0.6rem;
		border: 1px solid var(--border);
		border-radius: var(--radius);
		background: var(--surface);
		cursor: pointer;
	}
	.swatch:has(:checked) {
		border-color: var(--swatch);
		box-shadow: inset 0 0 0 1px var(--swatch);
		font-weight: 600;
	}
	.swatch:has(:focus-visible) {
		outline: 3px solid var(--swatch);
		outline-offset: 2px;
	}
	.swatch input {
		position: absolute;
		opacity: 0;
		pointer-events: none;
	}
	.chip {
		width: 1.25rem;
		height: 1.25rem;
		border-radius: 50%;
		background: var(--swatch);
		flex: none;
	}
	.swatch:has(:checked) .chip {
		box-shadow:
			0 0 0 2px var(--surface),
			0 0 0 4px var(--swatch);
	}
	.visually-hidden {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
