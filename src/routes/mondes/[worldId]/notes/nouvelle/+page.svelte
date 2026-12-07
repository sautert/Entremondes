<script lang="ts">
	import NoteForm from '#lib/components/NoteForm.svelte';
	import { defaultVisibility } from '#lib/visibility.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const initial = $derived(
		form?.values
			? { ...form.values, text: form.values.text ?? data.text }
			: { title: '', text: data.text, visibility: defaultVisibility }
	);
	const me = $derived(data.members.find((m) => m.isMe)!);
</script>

<svelte:head><title>Nouvelle Note · {data.world.name} · Entremondes</title></svelte:head>

<main>
	<h1>Nouvelle Note</h1>
	<NoteForm
		members={data.members}
		author={me}
		{initial}
		problem={form?.problem}
		submitLabel="Créer la Note"
		cancelHref="/mondes/{data.world.id}/notes"
	/>
</main>

<style>
	main {
		max-width: 48rem;
		margin: 2rem auto;
		padding: 0 1rem;
	}
</style>
