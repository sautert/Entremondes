<script lang="ts">
	import { knownMembers } from '#lib/members.ts';
	import EntryForm from '#lib/components/EntryForm.svelte';
	import LocalDraftGate from '#lib/components/LocalDraftGate.svelte';
	import { datingFields } from '#lib/dating.ts';
	import { readEntryForm, shownValues } from '#lib/form-values.ts';
	import { draftKey as keyFor } from '#lib/local-drafts.ts';
	import { defaultVisibility } from '#lib/visibility.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const draftKey = $derived(keyFor(data.world.id, data.world.myMemberId, 'nouvelle-fiche'));
	/** Ce qui vient d'être envoyé, sinon le brouillon local repris (`restored`), sinon une Fiche vide. */
	function initialFrom(restored: FormData | null) {
		const sent = form?.values ?? (restored && shownValues(readEntryForm(restored)));
		return sent
			? { ...sent, text: sent.text ?? data.text }
			: {
					name: '',
					kindId: data.kindId,
					dating: datingFields(null),
					aliases: [],
					text: data.text,
					visibility: defaultVisibility
				};
	}
	const me = $derived(data.members.find((m) => m.isMe)!);
</script>

<svelte:head><title>Nouvelle Fiche · {data.world.name} · Entremondes</title></svelte:head>

<main>
	<h1>Nouvelle Fiche</h1>
	<LocalDraftGate {draftKey} sent={!!form}>
		{#snippet children(restored)}
			<EntryForm
				kinds={data.world.kinds}
				eraLabels={data.world.eraLabels}
				members={knownMembers(data.members)}
				author={me}
				initial={initialFrom(restored)}
				problem={form?.problem}
				submitLabel="Créer la Fiche"
				cancelHref="/mondes/{data.world.id}/fiches"
				{draftKey}
			/>
		{/snippet}
	</LocalDraftGate>
</main>

<style>
	main {
		max-width: 48rem;
		margin: 2rem auto;
		padding: 0 1rem;
	}
</style>
