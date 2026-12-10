<script lang="ts">
	import { newKindChoice } from '#lib/kinds.ts';
	import type { Kind } from '#lib/server/world-gateway.ts';
	import { untrack } from 'svelte';

	interface Props {
		/** L'identifiant du champ, unique dans la page. */
		id: string;
		/** Les Types proposés : la liste des Fiches ou celle des Notes. */
		kinds: Kind[];
		/** Le Type choisi au départ ; vide pour « Choisir un Type ». */
		initial: string;
		/** Le nom du nouveau Type au départ, si « Nouveau Type… » est choisi. */
		initialNewKind?: string;
		/** Le Type choisi en ce moment (son identifiant, ou `newKindChoice`), à lier. */
		current?: string;
	}

	let { id, kinds, initial, initialNewKind = '', current = $bindable() }: Props = $props();

	// Le formulaire est remonté à chaque chargement : le choix de départ ne change pas.
	let kindId = $state(untrack(() => initial));
	$effect.pre(() => {
		current = kindId;
	});
</script>

<div class="field">
	<label for={id}>Type</label>
	<select {id} name="kindId" bind:value={kindId} required>
		<option value="" disabled>Choisir un Type</option>
		{#each kinds as kind (kind.id)}
			<option value={kind.id}>{kind.name}</option>
		{/each}
		<option value={newKindChoice}>Nouveau Type…</option>
	</select>
</div>
{#if kindId === newKindChoice}
	<label class="field">
		Nom du nouveau Type
		<input name="newKind" required value={initialNewKind} />
	</label>
{/if}

<style>
	.field {
		display: grid;
		gap: 0.25rem;
	}
</style>
