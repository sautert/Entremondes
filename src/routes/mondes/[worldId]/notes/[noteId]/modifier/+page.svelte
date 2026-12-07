<script lang="ts">
	import NoteForm from '#lib/components/NoteForm.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const initial = $derived(
		form?.values
			? { ...form.values, text: form.values.text ?? data.note.text }
			: {
					title: data.note.title,
					text: data.note.text,
					visibility: {
						level: data.note.visibility.level,
						memberIds: data.note.visibility.members.map((m) => m.id)
					}
				}
	);
</script>

<svelte:head><title>Modifier {data.note.title} · {data.world.name} · Entremondes</title></svelte:head>

<main>
	<h1>Modifier {data.note.title}</h1>
	<NoteForm
		members={data.members}
		author={data.note.author}
		{initial}
		problem={form?.problem}
		submitLabel="Enregistrer"
		cancelHref="/mondes/{data.world.id}/notes/{data.note.id}"
	/>
</main>

<style>
	main {
		max-width: 48rem;
		margin: 2rem auto;
		padding: 0 1rem;
	}
</style>
