<script lang="ts">
	import { editableVisibility } from '#lib/visibility.ts';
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
</script>

<svelte:head>
	<title>Modifier une Relation · {data.world.name} · Entremondes</title>
</svelte:head>

<main>
	<h1>Modifier la Relation</h1>
	<p>
		De <a href="/mondes/{data.world.id}/fiches/{data.relation.from.id}">{data.relation.from.name}</a>
		vers <a href="/mondes/{data.world.id}/fiches/{data.relation.to.id}">{data.relation.to.name}</a>.
		Pour relier d'autres Fiches, supprime-la et crée-en une autre.
	</p>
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
	/>
	<form method="post" action="?/delete&fiche={data.returnEntryId}" class="delete">
		<button>Supprimer la Relation</button>
	</form>
</main>

<style>
	main {
		max-width: 48rem;
		margin: 2rem auto;
		padding: 0 1rem;
	}
	.delete {
		margin-top: 2rem;
	}
</style>
