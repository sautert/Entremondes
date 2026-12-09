<script lang="ts">
	import { monthNames } from '#lib/dating.ts';

	// Le mois d'une date (une borne de Datation, la Date en cours) : « — » pour aucun, sinon « 1 » à « 12 ».
	let { name, value = $bindable('') }: { name: string; value?: string } = $props();
</script>

<select {name} bind:value>
	<option value="">—</option>
	{#each monthNames as month, i (month)}
		<option value={String(i + 1)}>{month}</option>
	{/each}
</select>
