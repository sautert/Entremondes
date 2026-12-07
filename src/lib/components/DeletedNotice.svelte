<script lang="ts">
	import { page } from '$app/state';
	import { deletedParam, readDeleted, undoNoticeDuration, undoRefusedParam } from '#lib/trash.ts';

	interface Props {
		worldId: string;
	}

	let { worldId }: Props = $props();

	/** L'élément tout juste supprimé, que l'adresse porte (`?supprime=`). */
	const deleted = $derived(readDeleted(page.url.searchParams.get(deletedParam)));
	const refused = $derived(page.url.searchParams.has(undoRefusedParam));
	/** La page où revenir après l'annulation : celle-ci, sans le message. */
	const back = $derived.by(() => {
		const params = new URLSearchParams(page.url.search);
		params.delete(deletedParam);
		params.delete(undoRefusedParam);
		const query = params.toString();
		return page.url.pathname + (query ? `?${query}` : '');
	});

	let expired = $state(false);
	$effect(() => {
		// Un nouveau message repart pour toute sa durée.
		void deleted;
		expired = false;
		const timer = setTimeout(() => (expired = true), undoNoticeDuration);
		return () => clearTimeout(timer);
	});
</script>

{#if deleted && !expired}
	<form class="notice" role="status" method="post" action="/mondes/{worldId}/annuler-la-suppression">
		<input type="hidden" name="sort" value={deleted.sort} />
		<input type="hidden" name="id" value={deleted.id} />
		<input type="hidden" name="back" value={back} />
		Supprimé · <button>Annuler</button>
	</form>
{:else if refused}
	<p class="notice" role="status">Trop tard pour annuler : seul le MJ peut encore le restaurer, depuis la Corbeille.</p>
{/if}

<style>
	.notice {
		position: fixed;
		bottom: 1.5rem;
		left: 50%;
		transform: translateX(-50%);
		margin: 0;
		padding: 0.6rem 1rem;
		border-radius: 6px;
		background: #222;
		color: #fff;
		box-shadow: 0 2px 8px rgb(0 0 0 / 0.25);
	}
	button {
		background: none;
		border: none;
		padding: 0;
		color: #9cf;
		font: inherit;
		text-decoration: underline;
		cursor: pointer;
	}
</style>
