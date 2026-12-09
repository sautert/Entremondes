<script lang="ts">
	import {
		datingFromFields,
		datingProblem,
		formatDating,
		monthNames,
		type BoundFields,
		type DatingFields,
		type EraLabels
	} from '#lib/dating.ts';
	import { datingProblems } from '#lib/dating-problems.ts';
	import { untrack } from 'svelte';

	interface Props {
		/** Les champs au départ : la Datation de la Fiche ouverte, ou ce qui a été envoyé. */
		initial: DatingFields;
		/** Les libellés d'ère du Monde, pour l'aperçu. */
		eraLabels: EraLabels;
	}

	let { initial, eraLabels }: Props = $props();

	// Le formulaire est remonté à chaque chargement : les valeurs de départ ne changent pas.
	const fields: DatingFields = $state(untrack(() => $state.snapshot(initial)));

	const dating = $derived(datingFromFields(fields));
	const problem = $derived(dating && datingProblem(dating));
</script>

{#snippet boundFields(prefix: 'debut' | 'fin', legend: string, bound: BoundFields)}
	<fieldset class="bound">
		<legend>{legend}</legend>
		<label>
			Année
			<input name="{prefix}Annee" inputmode="numeric" size="6" required bind:value={bound.year} />
		</label>
		<label>
			Mois
			<select name="{prefix}Mois" bind:value={bound.month}>
				<option value="">—</option>
				{#each monthNames as month, i (month)}
					<option value={String(i + 1)}>{month}</option>
				{/each}
			</select>
		</label>
		<label>
			Jour
			<input name="{prefix}Jour" inputmode="numeric" size="2" bind:value={bound.day} />
		</label>
		<label class="approximate">
			<input type="checkbox" name="{prefix}Vers" bind:checked={bound.approximate} />
			vers
		</label>
	</fieldset>
{/snippet}

<fieldset>
	<legend>Datation</legend>
	<label class="form">
		Place sur la Frise
		<select name="datation" bind:value={fields.form}>
			<option value="">Aucune Datation</option>
			<option value="instant">Un instant</option>
			<option value="period">Une période</option>
			<option value="ongoing">Une période en cours</option>
		</select>
	</label>
	{#if fields.form}
		<div class="bounds">
			{@render boundFields('debut', fields.form === 'instant' ? 'Date' : 'Début', fields.start)}
			{#if fields.form === 'period'}
				{@render boundFields('fin', 'Fin', fields.end)}
			{/if}
		</div>
		<p class="preview" aria-live="polite">
			{#if problem}
				<span class="problem">{datingProblems[problem]}</span>
			{:else if dating}
				Aperçu : <strong data-testid="apercu-datation">{formatDating(dating, eraLabels)}</strong>
			{/if}
		</p>
	{/if}
</fieldset>

<style>
	fieldset {
		border: 1px solid var(--border);
		border-radius: 4px;
		display: grid;
		gap: 0.5rem;
	}
	.form {
		display: grid;
		gap: 0.25rem;
		justify-self: start;
	}
	.bounds {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}
	.bound {
		display: flex;
		flex-wrap: wrap;
		align-items: end;
		gap: 0.5rem;
	}
	.bound label {
		display: grid;
		gap: 0.25rem;
	}
	.bound .approximate {
		display: flex;
		align-items: center;
		gap: 0.25rem;
	}
	.preview {
		margin: 0;
		color: var(--text-muted);
	}
	.problem {
		color: var(--danger);
	}
</style>
