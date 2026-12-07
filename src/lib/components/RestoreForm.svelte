<script lang="ts">
	import type { Snippet } from 'svelte';
	import { restoreProblemMessage } from '#lib/history.ts';

	/** Une restauration refusée de cette Version, telle que l'action l'a rendue (`submitRestoreForm`). */
	interface Refused {
		conflict?: { revisionId: string };
		problem?: string;
		overRevisionId?: string;
	}

	interface Props {
		/** « la Fiche », « la Note », « la Relation ». */
		item: string;
		/** L'action du formulaire (`?/restaurer`). */
		action: string;
		revisionId: string;
		/** La Version courante quand la page a été ouverte : Version de départ, pour le Conflit. */
		baseRevisionId: string;
		/** La dernière restauration de cette Version, si elle a été refusée. */
		refused?: Refused | null;
		/** L'écran de Conflit, montré quand la restauration en rencontre un. */
		conflictView?: Snippet;
	}

	let { item, action, revisionId, baseRevisionId, refused = null, conflictView }: Props = $props();

	const overRevisionId = $derived(refused?.conflict?.revisionId ?? refused?.overRevisionId);
</script>

<!-- Sur téléphone, l’historique se consulte seulement : la restauration reste sur ordinateur. -->
<p class="phone-only">La restauration se fait sur ordinateur.</p>
<form method="POST" {action} class="restore desktop-only">
	<input type="hidden" name="revisionId" value={revisionId} />
	<input type="hidden" name="baseRevisionId" value={baseRevisionId} />
	{#if overRevisionId}<input type="hidden" name="overRevisionId" value={overRevisionId} />{/if}
	{#if refused?.conflict}
		{@render conflictView?.()}
		<button>Restaurer quand même</button>
	{:else}
		{#if refused?.problem}<p role="alert">{restoreProblemMessage(refused.problem, item)}</p>{/if}
		{#if refused?.problem === 'self-exclusion-unconfirmed'}
			<label><input type="checkbox" name="confirmSelfExclusion" required /> Je comprends, je confirme</label>
		{/if}
		<button disabled={refused?.problem === 'gone'}>Restaurer cette version</button>
	{/if}
</form>

<style>
	.restore {
		display: grid;
		gap: 0.75rem;
		justify-items: start;
	}
</style>
