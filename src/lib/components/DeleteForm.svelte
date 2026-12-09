<script lang="ts">
	interface Props {
		/** L'action du formulaire (`?/supprimer`). */
		action: string;
		/** Le texte du bouton : « Supprimer la Fiche ». */
		label: string;
		/** La question de confirmation : « Supprimer la Fiche « Bren » ? ». */
		question: string;
	}

	let { action, label, question }: Props = $props();

	/** Sans confirmation, rien n'est envoyé. */
	function confirmFirst(event: SubmitEvent) {
		if (!confirm(`${question}\nLe MJ pourra la retrouver dans la Corbeille.`)) event.preventDefault();
	}
</script>

<form method="post" {action} class="delete" onsubmit={confirmFirst}>
	<button>{label}</button>
</form>

<style>
	.delete {
		display: inline;
	}
	button {
		color: var(--danger);
	}
</style>
