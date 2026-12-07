<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import { formatDate } from '#lib/dates.ts';
	import { draftFormData, readDraft, removeDraft, type LocalDraft } from '#lib/local-drafts.ts';

	/**
	 * Avant le formulaire : un brouillon local retrouvé (après un plantage ou une coupure)
	 * est proposé, et le formulaire attend le choix du Membre. Repris, il est rendu au
	 * formulaire (`children`) comme s'il venait d'être envoyé : sa Version de départ part
	 * avec lui, et la détection de Conflit fait le reste.
	 */
	interface Props {
		draftKey: string;
		/** L'élément dans la phrase : « la Fiche ». */
		item: string;
		/** La Version courante de l'élément ouvert ; absente à la création. */
		revisionId?: string;
		/** Le formulaire montre déjà ce qui vient d'être envoyé : rien à proposer. */
		sent: boolean;
		children: Snippet<[restored: FormData | null]>;
	}

	let { draftKey, item, revisionId, sent, children }: Props = $props();

	let found = $state<LocalDraft | null>(null);
	let restored = $state<FormData | null>(null);

	onMount(() => {
		if (!sent) found = readDraft(localStorage, draftKey);
	});

	const changedSince = $derived(
		!!found && !!revisionId && draftFormData(found).get('baseRevisionId') !== revisionId
	);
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
		{#if changedSince}
			<p>
				{item[0].toUpperCase()}{item.slice(1)} a été modifiée depuis : si vous avez changé la même chose,
				tu verras sa version à l'enregistrement.
			</p>
		{/if}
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
		border: 1px solid #c9a227;
		border-radius: 4px;
		background: #fffbea;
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
