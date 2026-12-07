<script lang="ts">
	import { editableVisibility, visibilityLabel } from '#lib/visibility.ts';
	import ConflictView from '#lib/components/ConflictView.svelte';
	import NoteForm from '#lib/components/NoteForm.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const initial = $derived(
		form?.values
			? { ...form.values, text: form.values.text ?? data.note.text }
			: {
					title: data.note.title,
					text: data.note.text,
					visibility: editableVisibility(data.note.visibility)
				}
	);
	// La Version de départ reste celle ouverte ; après un Conflit, la Version courante vue s'y ajoute.
	const savedFrom = $derived({
		baseRevisionId: form?.values?.baseRevisionId || data.note.revisionId,
		overRevisionId: form?.conflict?.revisionId ?? form?.values?.overRevisionId
	});
	const conflict = $derived(form?.conflict);
</script>

<svelte:head><title>Modifier {data.note.title} · {data.world.name} · Entremondes</title></svelte:head>

<main class:with-conflict={conflict}>
	<h1>Modifier {data.note.title}</h1>
	<div class="columns">
		{#key form}
			<NoteForm
				members={data.members}
				author={data.note.author}
				{initial}
				problem={form?.problem}
				submitLabel="Enregistrer"
				cancelHref="/mondes/{data.world.id}/notes/{data.note.id}"
				{savedFrom}
				conflictPending={!!conflict}
			/>
		{/key}
		{#if conflict}
			{@const theirs = conflict.theirs}
			<ConflictView
				item="la Note"
				fields={[
					{
						label: 'Titre',
						value: theirs.title,
						changed: conflict.changed.includes('title'),
						conflicting: conflict.elements.includes('title')
					},
					{
						label: 'Visibilité',
						value: visibilityLabel(theirs.visibility, theirs.author, data.world.myMemberId),
						changed: conflict.changed.includes('visibility'),
						conflicting: conflict.elements.includes('visibility')
					}
				]}
				textChanges={theirs.textChanges}
				textConflicting={conflict.elements.includes('text')}
			/>
		{/if}
	</div>
</main>

<style>
	main {
		max-width: 48rem;
		margin: 2rem auto;
		padding: 0 1rem;
	}
	main.with-conflict {
		max-width: 96rem;
	}
	.with-conflict .columns {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 2rem;
		align-items: start;
	}
	@media (max-width: 60rem) {
		.with-conflict .columns {
			grid-template-columns: 1fr;
		}
	}
</style>
