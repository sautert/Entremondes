<script lang="ts">
	import { afterNavigate, goto } from '$app/navigation';
	import { page } from '$app/state';
	import type { Snippet } from 'svelte';
	import SearchHitView from './SearchHitView.svelte';
	import {
		hitHref,
		isSearchable,
		resultsHref,
		typingPause,
		type SearchResults
	} from '#lib/search.ts';

	interface Props {
		/** Le Monde courant : la recherche ne porte que sur lui. */
		worldId: string;
		/**
		 * La recherche plein écran du téléphone : le champ prend le focus, les résultats
		 * s'affichent en place, et ni `/` ni Ctrl+K ne la visent (le champ de l'en-tête s'en charge).
		 */
		fullScreen?: boolean;
		/** Ce qui s'affiche sous le champ avant la frappe (plein écran). */
		idle?: Snippet;
		/** Échap dans un champ sans liste ouverte (plein écran) : la recherche se referme. */
		onclose?: () => void;
	}

	let { worldId, fullScreen = false, idle, onclose }: Props = $props();

	let input = $state<HTMLInputElement>();
	let query = $state('');
	/** Les premiers résultats de `searched`, ou `null` tant qu'il n'y a rien à montrer. */
	let preview = $state<SearchResults<string> | null>(null);
	let searched = $state('');
	let open = $state(false);
	/** Le résultat choisi aux flèches, ou -1. */
	let active = $state(-1);

	let timer: ReturnType<typeof setTimeout> | undefined;
	let pending: AbortController | undefined;

	const uid = $props.id();
	const listId = `search-dropdown-${uid}`;
	const optionId = (i: number) => `search-option-${uid}-${i}`;

	$effect(() => {
		if (fullScreen) input?.focus();
	});

	// Sur la page de résultats, le champ garde ce qui a été cherché ; ailleurs, il se vide.
	afterNavigate(() => {
		close();
		query = page.url.pathname === `/mondes/${worldId}/recherche` ? (page.url.searchParams.get('q') ?? '') : '';
	});

	function close() {
		clearTimeout(timer);
		pending?.abort();
		open = false;
		active = -1;
	}

	function oninput() {
		close();
		if (!isSearchable(query)) {
			preview = null;
			return;
		}
		const typed = query;
		timer = setTimeout(async () => {
			pending = new AbortController();
			try {
				const response = await fetch(`/mondes/${worldId}/recherche/apercu?q=${encodeURIComponent(typed)}`, {
					signal: pending.signal
				});
				if (!response.ok) return;
				preview = await response.json();
				searched = typed;
				open = true;
			} catch (e) {
				if (!(e instanceof DOMException && e.name === 'AbortError')) throw e;
			}
		}, typingPause);
	}

	function onkeydown(event: KeyboardEvent) {
		const count = open ? (preview?.hits.length ?? 0) : 0;
		if (event.key === 'ArrowDown' && count) {
			event.preventDefault();
			active = (active + 1) % count;
		} else if (event.key === 'ArrowUp' && count) {
			event.preventDefault();
			active = (active - 1 + count) % count;
		} else if (event.key === 'Escape') {
			if (open) close();
			else if (onclose) onclose();
			else input?.blur();
		} else if (event.key === 'Enter' && open && active >= 0 && preview) {
			event.preventDefault();
			goto(hitHref(worldId, preview.hits[active]));
		}
	}

	function onsubmit(event: SubmitEvent) {
		event.preventDefault();
		if (!query.trim()) return;
		goto(resultsHref(worldId, query));
	}

	/** `/` ou Ctrl+K (⌘K) ouvre la recherche ; `/` laisse tranquille qui écrit dans un champ. */
	function onWindowKeydown(event: KeyboardEvent) {
		if (fullScreen) return;
		const target = event.target as HTMLElement | null;
		const typing =
			!!target && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));
		const slash = event.key === '/' && !typing && !event.ctrlKey && !event.metaKey && !event.altKey;
		const ctrlK = (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k';
		if (!slash && !ctrlK) return;
		event.preventDefault();
		input?.focus();
		input?.select();
	}

	function onfocusout(event: FocusEvent) {
		// En plein écran, les résultats sont l'écran lui-même : ranger le clavier ne les retire pas.
		if (fullScreen) return;
		const form = event.currentTarget as HTMLElement;
		if (!form.contains(event.relatedTarget as Node | null)) close();
	}
</script>

<svelte:window onkeydown={onWindowKeydown} />

<form class:full-screen={fullScreen} role="search" method="get" action="/mondes/{worldId}/recherche" {onsubmit} {onfocusout}>
	<input
		bind:this={input}
		bind:value={query}
		{oninput}
		{onkeydown}
		onfocus={() => preview && searched === query && (open = true)}
		type="search"
		name="q"
		autocomplete="off"
		placeholder="Rechercher…"
		aria-label="Rechercher"
		aria-keyshortcuts="/ Control+K"
		role="combobox"
		aria-autocomplete="list"
		aria-expanded={open}
		aria-controls={listId}
		aria-activedescendant={open && active >= 0 ? optionId(active) : undefined}
	/>
	{#if !fullScreen}<kbd aria-hidden="true">/</kbd>{/if}

	{#if open && preview}
		<div class="dropdown">
			{#if preview.hits.length}
				<ul id={listId} role="listbox" aria-label="Résultats">
					{#each preview.hits as hit, i (hit.id)}
						<li id={optionId(i)} role="option" aria-selected={i === active}>
							<a href={hitHref(worldId, hit)} tabindex="-1"><SearchHitView {hit} /></a>
						</li>
					{/each}
				</ul>
				<a class="all" href={resultsHref(worldId, searched)}>
					{preview.total > 1 ? `Voir les ${preview.total} résultats` : 'Voir le résultat'}
				</a>
			{:else}
				<p id={listId}>Rien trouvé pour «&nbsp;{searched.trim()}&nbsp;»</p>
			{/if}
		</div>
	{:else if idle && !isSearchable(query)}
		{@render idle()}
	{/if}
</form>

<style>
	form {
		position: relative;
		flex: 1;
		max-width: 24rem;
	}
	input {
		width: 100%;
		box-sizing: border-box;
		padding: 0.3rem 2rem 0.3rem 0.5rem;
	}
	kbd {
		position: absolute;
		right: 0.5rem;
		top: 0.35rem;
		font-size: 0.8em;
		opacity: 0.5;
		pointer-events: none;
	}
	.full-screen {
		max-width: none;
	}
	.full-screen input {
		padding: 0.75rem;
		font-size: 1rem;
		border-radius: 0.75rem;
		border: 2px solid var(--border-strong);
	}
	.full-screen .dropdown {
		position: static;
		margin-top: 0.5rem;
		border: 0;
		box-shadow: none;
	}
	.full-screen li a,
	.full-screen .all {
		min-height: 2.75rem;
		padding: 0.5rem 0;
	}
	.dropdown {
		position: absolute;
		z-index: 10;
		top: calc(100% + 0.25rem);
		left: 0;
		right: 0;
		background: var(--surface);
		border: 1px solid var(--border-strong);
		border-radius: 4px;
		box-shadow: 0 4px 12px rgb(0 0 0 / 0.12);
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	li a {
		display: block;
		padding: 0.4rem 0.6rem;
		color: inherit;
		text-decoration: none;
	}
	li[aria-selected='true'] a,
	li a:hover {
		background: var(--world-soft);
	}
	.all,
	p {
		display: block;
		margin: 0;
		padding: 0.4rem 0.6rem;
		border-top: 1px solid var(--border);
		font-size: 0.9em;
	}
</style>
