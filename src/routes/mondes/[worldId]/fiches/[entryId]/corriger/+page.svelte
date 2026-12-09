<script lang="ts">
	import { knownMembers } from '#lib/members.ts';
	import { editableVisibility, visibilityLabel } from '#lib/visibility.ts';
	import { entryProblems } from '#lib/entry-problems.ts';
	import { formatDating } from '#lib/dating.ts';
	import ConflictView from '#lib/components/ConflictView.svelte';
	import CorrectionForm from '#lib/components/CorrectionForm.svelte';
	import type { TextDocument } from '#lib/text/document.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const meId = $derived(data.world.myMemberId);
	const conflict = $derived(form?.conflict);
	const sent = $derived(form?.values);
	const savedPassages = $derived(
		new Map(data.entry.passages.map((p) => [p.id, visibilityLabel(p.visibility, p.author, meId)]))
	);
	const problem = $derived(form?.problem ? entryProblems[form.problem as keyof typeof entryProblems] : undefined);
</script>

<svelte:head><title>Corriger {data.entry.name} · {data.world.name} · Entremondes</title></svelte:head>

<main>
	<h1>Corriger {data.entry.name}</h1>
	{#key form}
		<CorrectionForm
			text={(sent?.text ?? data.entry.text) as TextDocument}
			{savedPassages}
			added={sent?.added}
			members={knownMembers(data.members, data.entry)}
			textAuthor={data.entry.author}
			textVisibility={editableVisibility(data.entry.visibility)}
			unchanged={sent ?? { name: data.entry.name, kindId: data.entry.kind.id, aliases: data.entry.aliases }}
			{problem}
			cancelHref="/mondes/{data.world.id}/fiches/{data.entry.id}"
			savedFrom={{
				baseRevisionId: sent?.baseRevisionId || data.entry.revisionId,
				overRevisionId: conflict?.revisionId ?? sent?.overRevisionId
			}}
			conflictPending={!!conflict}
			gone={form?.problem === 'gone'}
		/>
	{/key}
	{#if conflict}
		{@const theirs = conflict.theirs}
		<ConflictView
			item="la Fiche"
			{conflict}
			fields={[
				{ element: 'name', label: 'Nom', value: theirs.name },
				{ element: 'kind', label: 'Type', value: theirs.kind.name },
				{
					element: 'dating',
					label: 'Datation',
					value: theirs.dating ? formatDating(theirs.dating, data.world.eraLabels) : 'aucune'
				},
				{ element: 'aliases', label: 'Alias', value: theirs.aliases.join(', ') },
				{ element: 'illustration', label: 'Illustration', value: theirs.illustration ? 'oui' : 'aucune' },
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
