<script lang="ts">
	import { afterNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import AccountBar from '#lib/components/AccountBar.svelte';
	import SearchBox from '#lib/components/SearchBox.svelte';
	import PhoneSearch from '#lib/components/PhoneSearch.svelte';
	import DeletedNotice from '#lib/components/DeletedNotice.svelte';
	import { openPhoneSearch } from '#lib/phone.ts';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();

	const otherWorlds = $derived(data.myWorlds.filter((w) => w.id !== data.world.id));
	const home = $derived(`/mondes/${data.world.id}`);
	const onHome = $derived(page.url.pathname === home);

	/**
	 * Combien d'écrans de l'application précèdent celui-ci dans l'historique : la flèche de
	 * retour y revient, et mène à l'accueil du Monde quand on est arrivé directement ici.
	 */
	let depth = 0;
	afterNavigate((navigation) => {
		if (navigation.type === 'enter') depth = 0;
		else if (navigation.type === 'popstate') depth = Math.max(0, depth + navigation.delta);
		else depth += 1;
	});

	function back(event: MouseEvent) {
		if (depth === 0) return;
		event.preventDefault();
		history.back();
	}
</script>

<header>
	{#if !onHome}
		<a class="back" href={home} onclick={back} aria-label="Retour">
			<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
		</a>
	{/if}
	<details class="worlds">
		<summary aria-label="Changer de Monde">{data.world.name}</summary>
		<nav aria-label="Mes Mondes">
			<ul>
				{#each otherWorlds as world (world.id)}
					<li><a href="/mondes/{world.id}">{world.name}</a></li>
				{/each}
				<li><a href="/">Tous mes Mondes</a></li>
			</ul>
		</nav>
	</details>
	{#if !onHome}
		<a class="home" href={home} aria-label="Accueil du Monde">
			<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11l8-7 8 7M6 9.5V20h12V9.5" /></svg>
		</a>
	{/if}
	<nav class="desktop" aria-label="Ce Monde">
		<a href={home}>Accueil</a>
		<a href="{home}/fiches">Fiches</a>
		<a href="{home}/notes">Notes</a>
		<a href="{home}/membres">Membres</a>
		{#if data.world.isGameMaster}<a href="{home}/corbeille">Corbeille</a>{/if}
	</nav>
	<div class="desktop search"><SearchBox worldId={data.world.id} /></div>
	{#if data.account}<div class="desktop account"><AccountBar account={data.account} /></div>{/if}
</header>

{@render children()}

{#if !onHome}
	<a class="fab" href="{home}/recherche" onclick={openPhoneSearch} aria-label="Rechercher">
		<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" /></svg>
	</a>
{/if}
{#if page.state.phoneSearch}<PhoneSearch world={data.world} />{/if}

<DeletedNotice worldId={data.world.id} />

<style>
	header {
		display: flex;
		gap: 1.5rem;
		align-items: start;
		padding: 0.5rem 1rem;
		border-bottom: 1px solid #ddd;
	}
	summary {
		cursor: pointer;
		font-weight: bold;
	}
	header > nav {
		display: flex;
		gap: 1rem;
	}
	nav ul {
		margin: 0.5rem 0 0;
		padding-left: 1rem;
	}
	.search {
		display: contents;
	}
	.account {
		margin-left: auto;
	}
	svg {
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.back,
	.home,
	.fab {
		display: none;
	}

	/* Téléphone (`phoneMedia`) : flèche de retour, nom du Monde, accueil, et le bouton rond de recherche. */
	@media (max-width: 40rem) {
		header {
			position: sticky;
			top: 0;
			z-index: 5;
			gap: 0.25rem;
			align-items: center;
			min-height: 3.25rem;
			padding: 0.25rem 0.5rem;
			background: white;
		}
		.desktop {
			display: none;
		}
		.back,
		.home {
			display: grid;
			place-items: center;
			width: 2.75rem;
			height: 2.75rem;
			color: inherit;
		}
		.back svg,
		.home svg {
			width: 1.4rem;
			height: 1.4rem;
		}
		.worlds {
			flex: 1;
			padding: 0.5rem;
		}
		.worlds nav {
			position: absolute;
			left: 0;
			right: 0;
			z-index: 6;
			padding: 0 1rem 0.5rem;
			background: white;
			border-bottom: 1px solid #ddd;
			box-shadow: 0 12px 24px -10px rgb(0 0 0 / 0.3);
		}
		.worlds nav a {
			display: block;
			padding: 0.6rem 0;
		}
		.fab {
			display: grid;
			place-items: center;
			position: fixed;
			right: 1rem;
			bottom: 1.25rem;
			z-index: 4;
			width: 3.75rem;
			height: 3.75rem;
			border-radius: 50%;
			background: #4a2a5e;
			color: white;
			box-shadow: 0 8px 20px -6px rgb(0 0 0 / 0.45);
		}
		.fab svg {
			width: 1.6rem;
			height: 1.6rem;
		}
	}
</style>
