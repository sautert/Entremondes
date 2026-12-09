<script lang="ts">
	import { knownMembers } from '#lib/members.ts';
	import { editableVisibility, visibilityLabel } from '#lib/visibility.ts';
	import ConflictView from '#lib/components/ConflictView.svelte';
	import EntryForm from '#lib/components/EntryForm.svelte';
	import LocalDraftGate from '#lib/components/LocalDraftGate.svelte';
	import { datingFields, formatDating } from '#lib/dating.ts';
	import { readEntryForm, shownValues } from '#lib/form-values.ts';
	import { draftKey as keyFor } from '#lib/local-drafts.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const draftKey = $derived(keyFor(data.world.id, data.world.myMemberId, `fiche/${data.entry.id}`));
	/** Ce qui vient d'être envoyé, sinon le brouillon local repris (`restored`), sinon rien. */
	const sentOr = (restored: FormData | null) => form?.values ?? (restored && shownValues(readEntryForm(restored)));
	function initialFrom(restored: FormData | null) {
		const sent = sentOr(restored);
		return sent
			? { ...sent, text: sent.text ?? data.entry.text }
			: {
					name: data.entry.name,
					kindId: data.entry.kind.id,
					dating: datingFields(data.entry.dating),
					aliases: data.entry.aliases,
					text: data.entry.text,
					visibility: editableVisibility(data.entry.visibility)
				};
	}
	// La Version de départ reste celle ouverte (ou celle du brouillon) ; après un Conflit, la Version courante vue s'y ajoute.
	function savedFromWith(restored: FormData | null) {
		const sent = sentOr(restored);
		return {
			baseRevisionId: sent?.baseRevisionId || data.entry.revisionId,
			overRevisionId: form?.conflict?.revisionId ?? sent?.overRevisionId
		};
	}
	const conflict = $derived(form?.conflict);
	const meId = $derived(data.world.myMemberId);
</script>

<svelte:head><title>Modifier {data.entry.name} · {data.world.name} · Entremondes</title></svelte:head>

<main class:with-conflict={conflict}>
	<h1>Modifier {data.entry.name}</h1>
	<div class="columns">
		{#key draftKey}
			<LocalDraftGate {draftKey} sent={!!form}>
				{#snippet children(restored)}
					{#key form}
						<EntryForm
							kinds={data.world.kinds}
							eraLabels={data.world.eraLabels}
							members={knownMembers(data.members, data.entry)}
							author={data.entry.author}
							initial={initialFrom(restored)}
							problem={form?.problem}
							submitLabel="Enregistrer"
							cancelHref="/mondes/{data.world.id}/fiches/{data.entry.id}"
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
