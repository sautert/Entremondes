<script lang="ts">
	import EntryForm from '#lib/components/EntryForm.svelte';
	import { defaultVisibility } from '#lib/visibility.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const initial = $derived(
		form?.values
			? { ...form.values, text: form.values.text ?? data.text }
			: { name: '', kindId: data.kindId, aliases: [], text: data.text, visibility: defaultVisibility }
	);
	const me = $derived(data.members.find((m) => m.isMe)!);
</script>

<svelte:head><title>Nouvelle Fiche · {data.world.name} · Entremondes</title></svelte:head>

<main>
	<h1>Nouvelle Fiche</h1>
	<EntryForm
		kinds={data.world.kinds}
		members={data.members}
		author={me}
		{initial}
		problem={form?.problem}
		submitLabel="Créer la Fiche"
		cancelHref="/mondes/{data.world.id}/fiches"
	/>
</main>

<style>
	main {
		max-width: 48rem;
		margin: 2rem auto;
		padding: 0 1rem;
	}
</style>
