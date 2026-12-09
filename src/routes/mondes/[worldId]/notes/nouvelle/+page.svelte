<script lang="ts">
	import { knownMembers } from '#lib/members.ts';
	import NoteForm from '#lib/components/NoteForm.svelte';
	import LocalDraftGate from '#lib/components/LocalDraftGate.svelte';
	import { readNoteForm, shownValues } from '#lib/form-values.ts';
	import { draftKey as keyFor } from '#lib/local-drafts.ts';
	import { defaultVisibility } from '#lib/visibility.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const draftKey = $derived(keyFor(data.world.id, data.world.myMemberId, 'nouvelle-note'));
	/** Ce qui vient d'être envoyé, sinon le brouillon local repris (`restored`), sinon une Note vide. */
	function initialFrom(restored: FormData | null) {
		const sent = form?.values ?? (restored && shownValues(readNoteForm(restored)));
		return sent
			? { ...sent, text: sent.text ?? data.text }
			: { title: '', kindId: data.kindId, text: data.text, visibility: defaultVisibility };
	}
	const me = $derived(data.members.find((m) => m.isMe)!);
</script>

<svelte:head><title>Nouvelle Note · {data.world.name} · Entremondes</title></svelte:head>

<main>
	<h1>Nouvelle Note</h1>
	<LocalDraftGate {draftKey} sent={!!form}>
		{#snippet children(restored)}
			<NoteForm
				kinds={data.world.noteKinds}
				members={knownMembers(data.members)}
				author={me}
				initial={initialFrom(restored)}
				problem={form?.problem}
				submitLabel="Créer la Note"
				cancelHref="/mondes/{data.world.id}/notes"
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
