<script lang="ts">
	import { knownMembers } from '#lib/members.ts';
	import { editableVisibility, visibilityLabel } from '#lib/visibility.ts';
	import ConflictView from '#lib/components/ConflictView.svelte';
	import NoteForm from '#lib/components/NoteForm.svelte';
	import LocalDraftGate from '#lib/components/LocalDraftGate.svelte';
	import { readNoteForm, shownValues } from '#lib/form-values.ts';
	import { draftKey as keyFor } from '#lib/local-drafts.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const draftKey = $derived(keyFor(data.world.id, data.world.myMemberId, `note/${data.note.id}`));
	/** Ce qui vient d'être envoyé, sinon le brouillon local repris (`restored`), sinon rien. */
	const sentOr = (restored: FormData | null) => form?.values ?? (restored && shownValues(readNoteForm(restored)));
	function initialFrom(restored: FormData | null) {
		const sent = sentOr(restored);
		return sent
			? { ...sent, text: sent.text ?? data.note.text }
			: {
					title: data.note.title,
					kindId: data.note.kind.id,
					text: data.note.text,
					visibility: editableVisibility(data.note.visibility)
				};
	}
	// La Version de départ reste celle ouverte (ou celle du brouillon) ; après un Conflit, la Version courante vue s'y ajoute.
	function savedFromWith(restored: FormData | null) {
		const sent = sentOr(restored);
		return {
			baseRevisionId: sent?.baseRevisionId || data.note.revisionId,
			overRevisionId: form?.conflict?.revisionId ?? sent?.overRevisionId
		};
	}
	const conflict = $derived(form?.conflict);
</script>

<svelte:head><title>Modifier {data.note.title} · {data.world.name} · Entremondes</title></svelte:head>

<main class:with-conflict={conflict}>
	<h1>Modifier {data.note.title}</h1>
	<div class="columns">
		{#key draftKey}
			<LocalDraftGate {draftKey} sent={!!form}>
				{#snippet children(restored)}
					{#key form}
						<NoteForm
							kinds={data.world.noteKinds}
							members={knownMembers(data.members, data.note)}
							author={data.note.author}
							initial={initialFrom(restored)}
							problem={form?.problem}
							submitLabel="Enregistrer"
							cancelHref="/mondes/{data.world.id}/notes/{data.note.id}"
							savedFrom={savedFromWith(restored)}
							conflictPending={!!conflict}
							{draftKey}
						/>
					{/key}
				{/snippet}
			</LocalDraftGate>
		{/key}
		{#if conflict}
			{@const theirs = conflict.theirs}
			<ConflictView
				item="la Note"
				{conflict}
				fields={[
					{ element: 'title', label: 'Titre', value: theirs.title },
					{ element: 'kind', label: 'Type', value: theirs.kind.name },
					{
						element: 'visibility',
						label: 'Visibilité',
						value: visibilityLabel(theirs.visibility, theirs.author, data.world.myMemberId)
					}
				]}
				textChanges={theirs.textChanges}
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
