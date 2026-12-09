<script lang="ts">
	import { enhance } from '$app/forms';
	import RecentEntries from '#lib/components/RecentEntries.svelte';
	import { MediaQuery } from 'svelte/reactivity';
	import { openPhoneSearch, phoneMedia } from '#lib/phone.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const home = $derived(`/mondes/${data.world.id}`);
	const phone = new MediaQuery(phoneMedia, false);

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
	{#if data.world.isGameMaster}<p class="game-master">Tu es le MJ de ce Monde.</p>{/if}

	<!-- Téléphone : chercher d'abord, puis les Fiches vues récemment, puis parcourir. -->
	<div class="phone">
		<h2 class="ask">Que cherches-tu&nbsp;?</h2>
		<a class="big-field" href="{home}/recherche" onclick={openPhoneSearch}>
			<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" /></svg>
			Fiche, Alias, Note…
		</a>
		<section aria-labelledby="recent">
			<h2 id="recent">Vues récemment</h2>
			{#if phone.current}<RecentEntries worldId={data.world.id} memberId={data.world.myMemberId} />{/if}
		</section>
		<section aria-labelledby="browse">
			<h2 id="browse">Parcourir</h2>
			<nav class="shortcuts" aria-labelledby="browse">
				{#each data.world.kinds as kind (kind.id)}
					<a href="{home}/fiches?type={encodeURIComponent(kind.id)}">{kind.name}</a>
				{/each}
				<a href="{home}/notes">Notes</a>
				<a href="{home}/frise">Frise</a>
			</nav>
		</section>
	</div>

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

	<section class="desktop">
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
	.phone {
		display: none;
	}
	.big-field svg {
		width: 1.3rem;
		height: 1.3rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
	}

	/* Téléphone (`phoneMedia`). */
	@media (max-width: 40rem) {
		main {
			margin-top: 1.25rem;
		}
		/* Le nom du Monde est déjà en haut de l'écran. */
		h1,
		.game-master {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
			white-space: nowrap;
		}
		.desktop {
			display: none;
		}
		.phone {
			display: block;
			margin-bottom: 2rem;
		}
		.ask {
			margin: 0 0 0.75rem;
			font-size: 1.6rem;
		}
		.big-field {
			display: flex;
			align-items: center;
			gap: 0.5rem;
			height: 3.5rem;
			padding: 0 0.75rem;
			border: 2px solid var(--border-strong);
			border-radius: 1rem;
			color: var(--text-muted);
			text-decoration: none;
		}
		.phone section h2 {
			margin: 1.5rem 0 0.25rem;
			font-size: 0.85rem;
			color: var(--text-muted);
		}
		.shortcuts {
			display: flex;
			flex-wrap: wrap;
			gap: 0.4rem;
		}
		.shortcuts a {
			display: inline-flex;
			align-items: center;
			min-height: 2.5rem;
			padding: 0 0.9rem;
			border: 1px solid var(--border);
			border-radius: 99px;
			background: var(--world-soft);
			color: inherit;
			text-decoration: none;
		}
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
