<script lang="ts">
	import { knownMembers } from '#lib/members.ts';
	import { untrack } from 'svelte';
	import RelationForm from '#lib/components/RelationForm.svelte';
	import { defaultVisibility } from '#lib/visibility.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const initial = $derived(form?.values ?? { label: '', inverseLabel: '', visibility: defaultVisibility });
	const me = $derived(data.members.find((m) => m.isMe)!);
	// Le formulaire est remonté à chaque chargement : l'autre Fiche refusée reste choisie.
	let toEntryId = $state(untrack(() => form?.values.toEntryId ?? ''));
	const toName = $derived(data.others.find((e) => e.id === toEntryId)?.name);
	/** Les autres Fiches, par Type dans l'ordre du Monde, chacune triée par nom. */
	const byKind = $derived(
		data.world.kinds
			.map((kind) => ({ kind, entries: data.others.filter((e) => e.kind.id === kind.id) }))
			.filter((group) => group.entries.length)
	);
</script>

<svelte:head><title>Relier {data.entry.name} · {data.world.name} · Entremondes</title></svelte:head>

<main>
	<h1>Relier {data.entry.name}</h1>
	<RelationForm
		members={knownMembers(data.members)}
		author={me}
		{initial}
		fromName={data.entry.name}
		{toName}
		problem={form?.problem}
		submitLabel="Créer la Relation"
		cancelHref="/mondes/{data.world.id}/fiches/{data.entry.id}"
	>
		{#snippet ends()}
			<label>
				Autre Fiche
				<select name="toEntryId" required bind:value={toEntryId}>
					<option value="" disabled>Choisis une Fiche</option>
					{#each byKind as { kind, entries } (kind.id)}
						<optgroup label={kind.name}>
							{#each entries as other (other.id)}
								<option value={other.id}>{other.name}</option>
							{/each}
						</optgroup>
					{/each}
				</select>
			</label>
		{/snippet}
	</RelationForm>
</main>

<style>
	main {
		max-width: 48rem;
		margin: 2rem auto;
		padding: 0 1rem;
	}
	label {
		display: grid;
		gap: 0.25rem;
	}
</style>
