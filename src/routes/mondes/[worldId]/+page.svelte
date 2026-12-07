<script lang="ts">
	import { enhance } from '$app/forms';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let copied = $state(false);

	async function copyInvite() {
		if (!data.inviteUrl) return;
		await navigator.clipboard.writeText(data.inviteUrl);
		copied = true;
	}
</script>

<svelte:head><title>{data.world.name} · Entremondes</title></svelte:head>

<main>
	<h1>{data.world.name}</h1>
	{#if data.world.isGameMaster}<p>Tu es le MJ de ce Monde.</p>{/if}

	{#if data.inviteUrl}
		<section>
			<h2>Invitation</h2>
			<p>Partage ce lien : qui l'ouvre entre dans le Monde, sans validation.</p>
			<div class="invite">
				<label>
					<span class="visually-hidden">Invitation</span>
					<input readonly value={data.inviteUrl} onfocus={(e) => e.currentTarget.select()} />
				</label>
				<button type="button" onclick={copyInvite}>Copier</button>
			</div>
			{#if copied}<p role="status">Lien copié.</p>{/if}
			<form
				method="post"
				action="?/replaceInvite"
				use:enhance={({ cancel }) => {
					if (!confirm("L'ancien lien cessera de fonctionner. Remplacer l'Invitation ?")) return cancel();
					copied = false;
				}}
			>
				<button>Remplacer l'Invitation</button>
			</form>
		</section>
	{/if}

	<section>
		<h2>Types</h2>
		<ul>
			{#each data.world.kinds as kind (kind.id)}
				<li><a href="/mondes/{data.world.id}/fiches?type={encodeURIComponent(kind.id)}">{kind.name}</a></li>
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
	.invite {
		display: flex;
		gap: 0.5rem;
	}
	.invite label,
	.invite input {
		flex: 1;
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
