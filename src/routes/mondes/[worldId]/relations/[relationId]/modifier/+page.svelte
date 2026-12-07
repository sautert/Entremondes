<script lang="ts">
	import { editableVisibility, visibilityLabel } from '#lib/visibility.ts';
	import ConflictView from '#lib/components/ConflictView.svelte';
	import RelationForm from '#lib/components/RelationForm.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const initial = $derived(
		form?.values ?? {
			label: data.relation.label,
			inverseLabel: data.relation.inverseLabel ?? '',
			visibility: editableVisibility(data.relation.visibility)
		}
	);
	// La Version de départ reste celle ouverte ; après un Conflit, la Version courante vue s'y ajoute.
	const savedFrom = $derived({
		baseRevisionId: form?.values?.baseRevisionId || data.relation.revisionId,
		overRevisionId: form?.conflict?.revisionId ?? form?.values?.overRevisionId
	});
	const conflict = $derived(form?.conflict);
</script>

<svelte:head>
	<title>Modifier une Relation · {data.world.name} · Entremondes</title>
</svelte:head>

<main class:with-conflict={conflict}>
	<h1>Modifier la Relation</h1>
	<p>
		De <a href="/mondes/{data.world.id}/fiches/{data.relation.from.id}">{data.relation.from.name}</a>
		vers <a href="/mondes/{data.world.id}/fiches/{data.relation.to.id}">{data.relation.to.name}</a>.
		Pour relier d'autres Fiches, supprime-la et crée-en une autre.
	</p>
	<div class="columns">
		<div>
			{#key form}
				<RelationForm
					members={data.members}
					author={data.relation.author}
					{initial}
					fromName={data.relation.from.name}
					toName={data.relation.to.name}
					problem={form?.problem}
					submitLabel="Enregistrer"
					cancelHref={data.backHref}
					action="?/save&fiche={data.returnEntryId}"
					{savedFrom}
					conflictPending={!!conflict}
				/>
			{/key}
			<form method="post" action="?/delete&fiche={data.returnEntryId}" class="delete">
				<button>Supprimer la Relation</button>
			</form>
		</div>
		{#if conflict}
			{@const theirs = conflict.theirs}
			{@const field = (label: string, value: string, element: (typeof conflict.changed)[number]) => ({
				label,
				value,
				changed: conflict.changed.includes(element),
				conflicting: conflict.elements.includes(element)
			})}
			<ConflictView
				item="la Relation"
				fields={[
					field('Libellé', theirs.label, 'label'),
					field('Libellé inverse', theirs.inverseLabel ?? '', 'inverseLabel'),
					field('Visibilité', visibilityLabel(theirs.visibility, theirs.author, data.world.myMemberId), 'visibility')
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
