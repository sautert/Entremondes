<script lang="ts">
	import { afterNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import AccountBar from '#lib/components/AccountBar.svelte';
	import SearchBox from '#lib/components/SearchBox.svelte';
	import PhoneSearch from '#lib/components/PhoneSearch.svelte';
	import DeletedNotice from '#lib/components/DeletedNotice.svelte';
	import ThemeToggle from '#lib/components/ThemeToggle.svelte';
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

	const sections = $derived([
		['Fiches', 'fiches'],
		['Notes', 'notes'],
		['Frise', 'frise'],
		['Membres', 'membres'],
		...(data.world.isGameMaster ? [['Corbeille', 'corbeille']] : [])
	]);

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
	<!--
		L'en-tête comme une page de titre : en haut, changer de Monde, chercher, le thème et le
		compte ; au centre, le nom du Monde ; dessous, ses parties.
	-->
	<header>
		<div class="bar">
			{#if !onHome}
				<a class="icon back" href={home} onclick={back} aria-label="Retour">
					<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
				</a>
			{/if}
			<details class="worlds">
				<summary aria-label="Changer de Monde">Mes Mondes <span class="caret" aria-hidden="true"></span></summary>
				<nav aria-label="Mes Mondes">
					<ul>
						{#each otherWorlds as world (world.id)}
							<li>
								<a href="/mondes/{world.id}" style={worldColorStyle(world.color)}>
									<span class="dot" aria-hidden="true"></span>{world.name}
								</a>
							</li>
						{/each}
						<li><a class="all" href="/">Tous mes Mondes</a></li>
					</ul>
				</nav>
			</details>
			<div class="end">
				{#if !onHome}
					<a class="icon home" href={home} aria-label="Accueil du Monde">
						<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11l8-7 8 7M6 9.5V20h12V9.5" /></svg>
					</a>
				{/if}
				<div class="desktop search"><SearchBox worldId={data.world.id} /></div>
				<ThemeToggle />
				{#if data.account}<div class="desktop"><AccountBar account={data.account} /></div>{/if}
			</div>
		</div>

		<a class="title" href={home}>{data.world.name}</a>

		<nav class="sections" aria-label="Ce Monde">
			<a href={home} aria-current={onHome ? 'page' : undefined}>Accueil</a>
			{#each sections as [label, section] (section)}
				<a href="{home}/{section}" aria-current={current(section)}>{label}</a>
			{/each}
		</nav>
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
		text-align: center;
		padding: 0.5rem 1rem 0;
		border-bottom: 1px solid var(--border);
	}
	.bar {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		min-height: 2.75rem;
		text-align: left;
		font-size: 0.9rem;
	}
	.end {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		margin-left: auto;
	}
	.worlds {
		position: relative;
	}
	summary {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		padding: 0.35rem 0.75rem;
		border-radius: var(--radius-pill);
		color: var(--text-muted);
		cursor: pointer;
		list-style: none;
	}
	summary::-webkit-details-marker {
		display: none;
	}
	summary:hover,
	.worlds[open] summary {
		background: var(--surface-sunken);
		color: var(--text);
	}
	.caret {
		width: 0.45rem;
		height: 0.45rem;
		border: solid currentColor;
		border-width: 0 1.5px 1.5px 0;
		transform: translateY(-0.15rem) rotate(45deg);
	}
	.worlds nav {
		position: absolute;
		z-index: 20;
		top: calc(100% + 0.4rem);
		left: 0;
		min-width: 16rem;
		padding: 0.5rem;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: var(--radius-lg);
		box-shadow: var(--shadow-pop);
	}
	.worlds ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.worlds a {
		display: flex;
		align-items: center;
		padding: 0.45rem 0.6rem;
		border-radius: var(--radius);
		color: var(--world);
		font-weight: 600;
		text-decoration: none;
	}
	.worlds a:hover {
		background: var(--world-soft);
	}
	.worlds .all {
		margin-top: 0.25rem;
		color: var(--text-muted);
		font-weight: normal;
		border-top: 1px solid var(--border);
		border-radius: 0 0 var(--radius) var(--radius);
	}
	.dot {
		flex: none;
		width: 0.65em;
		height: 0.65em;
		margin-right: 0.55em;
		border-radius: 50%;
		background: var(--world);
	}
	.title {
		display: block;
		margin: 0.75rem 0 0.6rem;
		font-family: var(--font-display);
		font-size: 2rem;
		font-variant: small-caps;
		letter-spacing: 0.06em;
		line-height: 1.2;
		color: var(--text);
		text-decoration: none;
		text-wrap: balance;
	}
	.sections {
		display: flex;
		justify-content: center;
		gap: 0 1.75rem;
		max-width: 40rem;
		margin: 0 auto;
		border-top: 1px solid var(--border);
	}
	.sections a {
		margin-bottom: -1px;
		padding: 0.55rem 0;
		color: var(--text-muted);
		font-variant: small-caps;
		letter-spacing: 0.08em;
		font-size: 1.05rem;
		text-decoration: none;
		white-space: nowrap;
		border-bottom: 2px solid transparent;
	}
	.sections a:hover,
	.sections a[aria-current='page'] {
		color: var(--world);
		border-bottom-color: var(--world);
	}
	.search {
		width: 16rem;
	}
	.search :global(input) {
		width: 100%;
		border-radius: var(--radius-pill);
		background: var(--surface-sunken);
		border-color: var(--border);
	}
	.icon {
		display: none;
		place-items: center;
		width: 2.75rem;
		height: 2.75rem;
		color: var(--text);
	}
	svg {
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.icon svg {
		width: 1.4rem;
		height: 1.4rem;
	}
	.fab {
		display: none;
	}

	/* Téléphone (`phoneMedia`) : flèche de retour, accueil, et le bouton rond de recherche. */
	@media (max-width: 40rem) {
		header {
			padding: 0.25rem 0.5rem 0;
		}
		.bar {
			gap: 0;
		}
		.end {
			gap: 0;
		}
		.desktop {
			display: none;
		}
		.icon {
			display: grid;
		}
		.worlds nav {
			position: fixed;
			left: 0.5rem;
			right: 0.5rem;
			top: 3.5rem;
		}
		.worlds a {
			padding: 0.7rem 0.6rem;
		}
		.title {
			margin: 0.25rem 0 0.4rem;
			font-size: 1.5rem;
		}
		.sections {
			justify-content: flex-start;
			gap: 1.1rem;
			max-width: none;
			margin: 0 -0.5rem;
			padding: 0 1rem;
			overflow-x: auto;
			scrollbar-width: none;
		}
		.sections a {
			font-size: 0.95rem;
			letter-spacing: 0.04em;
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
			color: var(--on-world);
			box-shadow: 0 8px 20px -6px rgb(0 0 0 / 0.45);
		}
		.fab svg {
			width: 1.6rem;
			height: 1.6rem;
		}
	}
</style>
