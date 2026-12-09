<script lang="ts">
	import { knownMembers } from '#lib/members.ts';
	import { editableVisibility, visibilityLabel } from '#lib/visibility.ts';
	import { noteProblems } from '#lib/note-problems.ts';
	import ConflictView from '#lib/components/ConflictView.svelte';
	import CorrectionForm from '#lib/components/CorrectionForm.svelte';
	import type { TextDocument } from '#lib/text/document.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const meId = $derived(data.world.myMemberId);
	const conflict = $derived(form?.conflict);
	const sent = $derived(form?.values);
	const savedPassages = $derived(
		new Map(data.note.passages.map((p) => [p.id, visibilityLabel(p.visibility, p.author, meId)]))
	);
	const problem = $derived(form?.problem ? noteProblems[form.problem as keyof typeof noteProblems] : undefined);
</script>

<svelte:head><title>Corriger {data.note.title} · {data.world.name} · Entremondes</title></svelte:head>

<main>
	<h1>Corriger {data.note.title}</h1>
	{#key form}
		<CorrectionForm
			text={(sent?.text ?? data.note.text) as TextDocument}
			{savedPassages}
			added={sent?.added}
			members={knownMembers(data.members, data.note)}
			textAuthor={data.note.author}
			textVisibility={editableVisibility(data.note.visibility)}
			title={sent?.title ?? data.note.title}
			noteKindId={sent?.kindId ?? data.note.kind.id}
			{problem}
			cancelHref="/mondes/{data.world.id}/notes/{data.note.id}"
			savedFrom={{
				baseRevisionId: sent?.baseRevisionId || data.note.revisionId,
				overRevisionId: conflict?.revisionId ?? sent?.overRevisionId
			}}
			conflictPending={!!conflict}
			gone={form?.problem === 'gone'}
		/>
	{/key}
	{#if conflict}
		{@const theirs = conflict.theirs}
		<ConflictView
			item="la Note"
			{conflict}
			fields={[
				{ element: 'title', label: 'Titre', value: theirs.title },
				{ element: 'kind', label: 'Type', value: theirs.kind.name },
				{ element: 'visibility', label: 'Visibilité', value: visibilityLabel(theirs.visibility, theirs.author, meId) }
			]}
			textChanges={theirs.textChanges}
		/>
	{/if}
</main>

<style>
	main {
		max-width: 48rem;
		margin: 2rem auto;
		padding: 0 1rem 6rem;
		display: grid;
		gap: 1.5rem;
	}
	h1 {
		margin: 0;
	}
	@media (max-width: 40rem) {
		main {
			margin-top: 1rem;
		}
	}
</style>
