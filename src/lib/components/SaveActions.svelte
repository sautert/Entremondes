<script lang="ts">
	import type { SavedFrom } from '#lib/server/world-gateway.ts';

	interface Props {
		submitLabel: string;
		cancelHref: string;
		/** D'où part l'enregistrement d'un élément ouvert ; absent à la création. */
		savedFrom?: SavedFrom;
		/** Un Conflit attend le choix du Membre : « Reprendre » ou « Garder la mienne ». */
		conflictPending?: boolean;
		/** Le texte a disparu pour le Membre : il ne peut plus enregistrer ici. */
		gone?: boolean;
	}

	let { submitLabel, cancelHref, savedFrom, conflictPending = false, gone = false }: Props = $props();

	/** Le Membre a choisi de reprendre : il intègre la version de l'autre, puis enregistre. */
	let resumed = $state(false);
</script>

{#if savedFrom}
	<input type="hidden" name="baseRevisionId" value={savedFrom.baseRevisionId} />
	{#if savedFrom.overRevisionId}<input type="hidden" name="overRevisionId" value={savedFrom.overRevisionId} />{/if}
{/if}

<div class="actions">
	{#if conflictPending && !resumed}
		<button type="button" onclick={() => (resumed = true)}>Reprendre</button>
		<button>Garder la mienne</button>
	{:else}
		<button disabled={gone}>{submitLabel}</button>
	{/if}
	<a href={cancelHref} data-discard-draft>Annuler</a>
</div>

<style>
	.actions {
		display: flex;
		gap: 1rem;
		align-items: center;
	}
</style>
