<script lang="ts">
	import { formatDateTime } from '#lib/dates.ts';
	import { visibilityLabel } from '#lib/visibility.ts';
	import type { Deletion, TrashRef } from '#lib/server/world-gateway.ts';
	import type { Author, ShownVisibility } from '#lib/visibility.ts';

	interface Props {
		worldId: string;
		meId: string;
		/** L'élément de la Corbeille : de quoi le restaurer. */
		item: TrashRef;
		/** « la Fiche », « la Note ». */
		itemName: string;
		deletion: Deletion;
		author: Author;
		visibility: ShownVisibility;
	}

	let { worldId, meId, item, itemName, deletion, author, visibility }: Props = $props();
</script>

<p class="trashed" role="note">
	Dans la Corbeille : {itemName} a été supprimée par {deletion.deletedBy.name} le
	<time datetime={deletion.deletedAt.toISOString()}>{formatDateTime(deletion.deletedAt)}</time>. Lecture seule.
</p>
<p class="visibility">Visible par&nbsp;: {visibilityLabel(visibility, author, meId)}</p>
<form method="post" action="/mondes/{worldId}/corbeille?/restaurer">
	<input type="hidden" name="sort" value={item.sort} />
	<input type="hidden" name="id" value={item.id} />
	<button>Restaurer</button>
	· <a href="/mondes/{worldId}/corbeille">Retour à la Corbeille</a>
</form>

<style>
	.trashed {
		padding: 0.5rem 0.75rem;
		border-left: 3px solid var(--warning-line);
		background: var(--warning-soft);
	}
</style>
