<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import { formatDate } from '#lib/dates.ts';
	import { draftFormData, readDraft, removeDraft, type LocalDraft } from '#lib/local-drafts.ts';

	/**
	 * Avant le formulaire : un brouillon local retrouvé (après un plantage ou une coupure)
	 * est proposé, et le formulaire attend le choix du Membre. Repris, il est rendu au
	 * formulaire (`children`) comme s'il venait d'être envoyé : sa Version de départ part
	 * avec lui, et la détection de Conflit fait le reste. (Rien ne dit ici si l'élément a
	 * changé depuis : ce changement pourrait être dans un passage que le Membre ne voit pas.)
	 */
	interface Props {
		draftKey: string;
		/** Le formulaire montre déjà ce qui vient d'être envoyé : rien à proposer. */
		sent: boolean;
		children: Snippet<[restored: FormData | null]>;
	}

	let { draftKey, sent, children }: Props = $props();

	let found = $state<LocalDraft | null>(null);
	let restored = $state<FormData | null>(null);

	onMount(() => {
		if (!sent) found = readDraft(localStorage, draftKey);
	});

	const savedAt = $derived(found ? new Date(found.savedAt) : null);

	function resume() {
		restored = found && draftFormData(found);
		found = null;
	}

	function discard() {
		removeDraft(localStorage, draftKey);
		found = null;
	}
</script>

{#if found && savedAt}
	<section class="found" aria-labelledby="draft-found">
		<h2 id="draft-found">Brouillon retrouvé</h2>
		<p>
			Ce navigateur a gardé ce que tu écrivais le {formatDate(savedAt)} à
			{savedAt.toLocaleTimeString('fr', { hour: '2-digit', minute: '2-digit' })}, sans l'enregistrer.
		</p>
		<div class="actions">
			<button type="button" onclick={resume}>Reprendre le brouillon</button>
			<button type="button" onclick={discard}>Écarter le brouillon</button>
		</div>
	</section>
{:else}
	{@render children(restored)}
{/if}

<style>
	.found {
		padding: 1rem;
		border: 1px solid var(--warning-line);
		border-radius: 4px;
		background: var(--warning-soft);
	}
	h2 {
		margin-top: 0;
		font-size: 1.1rem;
	}
	.actions {
		display: flex;
		gap: 1rem;
	}
</style>
