<script lang="ts">
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const entryHref = $derived(`/mondes/${data.world.id}/fiches/${data.entry.id}`);
</script>

<svelte:head><title>Illustration de {data.entry.name} · {data.world.name} · Entremondes</title></svelte:head>

<main>
	<h1>Illustration de {data.entry.name}</h1>

	{#if data.entry.illustration}
		<img src="{entryHref}/illustration/{data.entry.illustration}" alt="Illustration actuelle de {data.entry.name}" />
	{/if}

	<form method="POST" action="?/send" enctype="multipart/form-data">
		<label>
			{data.entry.illustration ? 'Nouvelle Illustration' : 'Illustration'}
			<input type="file" name="illustration" accept="image/*" required />
		</label>
		<p class="hint">Elle sera réduite à l'envoi et partagera la Visibilité de la Fiche.</p>
		{#if form?.problem === 'invalid-illustration'}
			<p role="alert">Cette image n'a pas pu être lue : choisis un fichier image de moins de 20 Mo.</p>
		{/if}
		<p>
			<button>{data.entry.illustration ? "Remplacer l'Illustration" : "Envoyer l'Illustration"}</button>
			<a href={entryHref}>Annuler</a>
		</p>
	</form>

	{#if data.entry.illustration}
		<form method="POST" action="?/remove">
			<button>Retirer l'Illustration</button>
		</form>
	{/if}
</main>

<style>
	main {
		max-width: 48rem;
		margin: 2rem auto;
		padding: 0 1rem;
	}
	img {
		max-width: 100%;
		max-height: 20rem;
	}
	label {
		display: grid;
		gap: 0.25rem;
	}
	.hint {
		font-size: 0.85em;
		opacity: 0.8;
	}
</style>
