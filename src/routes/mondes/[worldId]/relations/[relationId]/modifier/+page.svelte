<script lang="ts">
	import { knownMembers } from '#lib/members.ts';
	import { editableVisibility, visibilityLabel } from '#lib/visibility.ts';
	import ConflictView from '#lib/components/ConflictView.svelte';
	import RelationForm from '#lib/components/RelationForm.svelte';
	import DeleteForm from '#lib/components/DeleteForm.svelte';
	import LocalDraftGate from '#lib/components/LocalDraftGate.svelte';
	import { readRelationForm, shownValues } from '#lib/form-values.ts';
	import { draftKey as keyFor } from '#lib/local-drafts.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const draftKey = $derived(keyFor(data.world.id, data.world.myMemberId, `relation/${data.relation.id}`));
	/** Ce qui vient d'être envoyé, sinon le brouillon local repris (`restored`), sinon rien. */
	const sentOr = (restored: FormData | null) => form?.values ?? (restored && shownValues(readRelationForm(restored)));
	function initialFrom(restored: FormData | null) {
		return (
			sentOr(restored) ?? {
				label: data.relation.label,
				inverseLabel: data.relation.inverseLabel ?? '',
				visibility: editableVisibility(data.relation.visibility)
			}
		);
	}
	// La Version de départ reste celle ouverte (ou celle du brouillon) ; après un Conflit, la Version courante vue s'y ajoute.
	function savedFromWith(restored: FormData | null) {
		const sent = sentOr(restored);
		return {
			baseRevisionId: sent?.baseRevisionId || data.relation.revisionId,
			overRevisionId: form?.conflict?.revisionId ?? sent?.overRevisionId
		};
	}
	const conflict = $derived(form?.conflict);
</script>

<svelte:head>
	<title>Modifier une Relation · {data.world.name} · Entremondes</title>
</svelte:head>

<main class:with-conflict={conflict}>
	<h1>Modifier la Relation</h1>
	<p>
		De <a href="/mondes/{data.world.id}/fiches/{data.relation.from.id}">{data.relation.from.name}</a>
		vers <a href="/mondes/{data.world.id}/fiches/{data.relation.to.id}">{data.relation.to.name}</a>. Pour relier
		d'autres Fiches, supprime-la et crée-en une autre.
	</p>
	<div class="columns">
		<div>
			{#key draftKey}
				<LocalDraftGate {draftKey} sent={!!form}>
					{#snippet children(restored)}
						{#key form}
							<RelationForm
								members={knownMembers(data.members, data.relation)}
								author={data.relation.author}
								initial={initialFrom(restored)}
								fromName={data.relation.from.name}
								toName={data.relation.to.name}
								problem={form?.problem}
								submitLabel="Enregistrer"
								cancelHref={data.backHref}
								action="?/save&fiche={data.returnEntryId}"
								savedFrom={savedFromWith(restored)}
								conflictPending={!!conflict}
								{draftKey}
							/>
						{/key}
					{/snippet}
				</LocalDraftGate>
			{/key}
			<p class="delete">
				<DeleteForm
					action="?/delete&fiche={data.returnEntryId}"
					label="Supprimer la Relation"
					question="Supprimer la Relation « {data.relation.label} » entre {data.relation.from.name} et {data.relation.to
						.name} ?"
				/>
			</p>
		</div>
		{#if conflict}
			{@const theirs = conflict.theirs}
			<ConflictView
				item="la Relation"
				{conflict}
				fields={[
					{ element: 'label', label: 'Libellé', value: theirs.label },
					{ element: 'inverseLabel', label: 'Libellé inverse', value: theirs.inverseLabel ?? '' },
					{
						element: 'visibility',
						label: 'Visibilité',
						value: visibilityLabel(theirs.visibility, theirs.author, data.world.myMemberId)
					}
				]}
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
	.delete {
		margin-top: 2rem;
	}
</style>
