<script lang="ts">
	import { editableVisibility, visibilityLabel } from '#lib/visibility.ts';
	import ConflictView from '#lib/components/ConflictView.svelte';
	import EntryForm from '#lib/components/EntryForm.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const initial = $derived(
		form?.values
			? { ...form.values, text: form.values.text ?? data.entry.text }
			: {
					name: data.entry.name,
					kindId: data.entry.kind.id,
					aliases: data.entry.aliases,
					text: data.entry.text,
					visibility: editableVisibility(data.entry.visibility)
				}
	);
	// La Version de départ reste celle ouverte ; après un Conflit, la Version courante vue s'y ajoute.
	const savedFrom = $derived({
		baseRevisionId: form?.values?.baseRevisionId || data.entry.revisionId,
		overRevisionId: form?.conflict?.revisionId ?? form?.values?.overRevisionId
	});
	const conflict = $derived(form?.conflict);
	const meId = $derived(data.world.myMemberId);
</script>

<svelte:head><title>Modifier {data.entry.name} · {data.world.name} · Entremondes</title></svelte:head>

<main class:with-conflict={conflict}>
	<h1>Modifier {data.entry.name}</h1>
	<div class="columns">
		{#key form}
			<EntryForm
				kinds={data.world.kinds}
				members={data.members}
				author={data.entry.author}
				{initial}
				problem={form?.problem}
				submitLabel="Enregistrer"
				cancelHref="/mondes/{data.world.id}/fiches/{data.entry.id}"
				{savedFrom}
				conflictPending={!!conflict}
			/>
		{/key}
		{#if conflict}
			{@const theirs = conflict.theirs}
			{@const field = (label: string, value: string, element: (typeof conflict.changed)[number]) => ({
				label,
				value,
				changed: conflict.changed.includes(element),
				conflicting: conflict.elements.includes(element)
			})}
			<ConflictView
				item="la Fiche"
				fields={[
					field('Nom', theirs.name, 'name'),
					field('Type', theirs.kind.name, 'kind'),
					field('Alias', theirs.aliases.join(', '), 'aliases'),
					field('Illustration', theirs.illustration ? 'oui' : 'aucune', 'illustration'),
					field('Visibilité', visibilityLabel(theirs.visibility, theirs.author, meId), 'visibility')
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
