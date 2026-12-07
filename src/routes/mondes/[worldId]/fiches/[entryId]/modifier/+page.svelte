<script lang="ts">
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
					visibility: {
						level: data.entry.visibility.level,
						memberIds: data.entry.visibility.members.map((m) => m.id)
					}
				}
	);
</script>

<svelte:head><title>Modifier {data.entry.name} · {data.world.name} · Entremondes</title></svelte:head>

<main>
	<h1>Modifier {data.entry.name}</h1>
	<EntryForm
		kinds={data.world.kinds}
		members={data.members}
		author={data.entry.author}
		{initial}
		problem={form?.problem}
		submitLabel="Enregistrer"
		cancelHref="/mondes/{data.world.id}/fiches/{data.entry.id}"
	/>
</main>

<style>
	main {
		max-width: 48rem;
		margin: 2rem auto;
		padding: 0 1rem;
	}
</style>
