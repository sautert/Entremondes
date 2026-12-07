<script lang="ts">
	import EntryForm from '#lib/components/EntryForm.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const initial = $derived(
		form?.values
			? { ...form.values, text: parseOr(form.values.text, data.text) }
			: { name: '', kindId: data.kindId, aliases: [], text: data.text }
	);

	function parseOr<T>(json: string, fallback: T) {
		try {
			return JSON.parse(json);
		} catch {
			return fallback;
		}
	}
</script>

<svelte:head><title>Nouvelle Fiche · {data.world.name} · Entremondes</title></svelte:head>

<main>
	<h1>Nouvelle Fiche</h1>
	<EntryForm
		kinds={data.world.kinds}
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
