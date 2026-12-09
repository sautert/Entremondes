<script lang="ts">
	import { afterNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import AccountBar from '#lib/components/AccountBar.svelte';
	import SearchBox from '#lib/components/SearchBox.svelte';
	import PhoneSearch from '#lib/components/PhoneSearch.svelte';
	import DeletedNotice from '#lib/components/DeletedNotice.svelte';
	import { openPhoneSearch } from '#lib/phone.ts';
	import { worldColorStyle } from '#lib/world-colors.ts';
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

	/** Marque le lien de la partie du Monde où l'on se trouve. */
	function current(section: string) {
		const path = page.url.pathname;
		return path === `${home}/${section}` || path.startsWith(`${home}/${section}/`) ? ('page' as const) : undefined;
	}

	function back(event: MouseEvent) {
		if (depth === 0) return;
		event.preventDefault();
		history.back();
	}
</script>

<!-- La Couleur que la personne a choisie pour ce Monde teinte tout ce qu'il contient. -->
<div class="world" style={worldColorStyle(data.world.color)}>
<header>
	{#if !onHome}
		<a class="back" href={home} onclick={back} aria-label="Retour">
			<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
		</a>
	{/if}
	<details class="worlds">
		<summary aria-label="Changer de Monde"><span class="dot" aria-hidden="true"></span>{data.world.name}</summary>
		<nav aria-label="Mes Mondes">
			<ul>
				{#each otherWorlds as world (world.id)}
					<li>
						<a href="/mondes/{world.id}" style={worldColorStyle(world.color)}>
							<span class="dot" aria-hidden="true"></span>{world.name}
						</a>
					</li>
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
		<a href={home} aria-current={onHome ? 'page' : undefined}>Accueil</a>
		<a href="{home}/fiches" aria-current={current('fiches')}>Fiches</a>
		<a href="{home}/notes" aria-current={current('notes')}>Notes</a>
		<a href="{home}/membres" aria-current={current('membres')}>Membres</a>
		{#if data.world.isGameMaster}<a href="{home}/corbeille" aria-current={current('corbeille')}>Corbeille</a>{/if}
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
</div>

<style>
	.world {
		display: contents;
	}
	header {
		display: flex;
		gap: 1.5rem;
		align-items: center;
		padding: 0.5rem 1rem;
		background: var(--surface);
		border-top: 4px solid var(--world);
		border-bottom: 1px solid var(--border);
	}
	summary {
		cursor: pointer;
		font-weight: bold;
		color: var(--world);
	}
	.dot {
		display: inline-block;
		width: 0.7em;
		height: 0.7em;
		margin-right: 0.45em;
		border-radius: 50%;
		background: var(--world);
		vertical-align: 0.02em;
	}
	header > nav a {
		color: var(--text);
		text-decoration: none;
		padding-bottom: 0.1rem;
		border-bottom: 2px solid transparent;
	}
	header > nav a:hover {
		border-bottom-color: var(--world);
	}
	header > nav a[aria-current='page'] {
		color: var(--world);
		font-weight: 600;
		border-bottom-color: var(--world);
	}
	header > nav {
		display: flex;
		gap: 1rem;
	}
	nav ul {
		margin: 0.5rem 0 0;
		padding-left: 0;
		list-style: none;
	}
	nav ul a {
		display: inline-block;
		padding: 0.15rem 0;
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
			background: var(--surface);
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
			background: var(--surface);
			border-bottom: 1px solid var(--border);
			box-shadow: 0 12px 24px -10px rgb(0 0 0 / 0.3);
		}
		.worlds nav a {
			display: block;
			padding: 0.6rem 0;
		}
		/* Le bouton rond ne cache jamais le bas de la page. */
		.world :global(main) {
			padding-bottom: 6rem;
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
			background: var(--world);
			color: white;
			box-shadow: 0 8px 20px -6px rgb(0 0 0 / 0.45);
		}
		.fab svg {
			width: 1.6rem;
			height: 1.6rem;
		}
	}
</style>
