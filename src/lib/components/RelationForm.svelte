<script lang="ts">
	import type { Snippet } from 'svelte';
	import { untrack } from 'svelte';
	import type { WorldMember } from '#lib/server/world-gateway.ts';
	import type { Author, Visibility } from '#lib/visibility.ts';
	import { relationProblems } from '#lib/relation-problems.ts';
	import VisibilityField from './VisibilityField.svelte';

	interface Props {
		members: WorldMember[];
		/** L'Auteur de la Relation (pour une nouvelle Relation : soi). */
		author: Author;
		/** Les valeurs de départ : la Relation ouverte, ou ce qui a été envoyé puis refusé. */
		initial: { label: string; inverseLabel: string; visibility: Visibility };
		/** Le nom de la Fiche de départ et, s'il est déjà choisi, celui de l'autre : pour lire les libellés. */
		fromName: string;
		toName?: string;
		problem?: keyof typeof relationProblems;
		submitLabel: string;
		cancelHref: string;
		/** Où envoyer le formulaire (une action nommée) ; la page elle-même si absent. */
		action?: string;
		/** Ce qui vient avant les libellés : le choix de l'autre Fiche, à la création. */
		ends?: Snippet;
	}

	let { members, author, initial, fromName, toName, problem, submitLabel, cancelHref, action, ends }: Props = $props();

	// Le formulaire est remonté à chaque chargement : ses valeurs de départ ne changent pas.
	const start = untrack(() => $state.snapshot(initial));
	const other = $derived(toName ?? "l'autre Fiche");
</script>

<form method="post" {action}>
	{@render ends?.()}

	<div class="field">
		<label for="relation-label">Libellé</label>
		<input id="relation-label" name="label" required value={start.label} placeholder="sœur de" aria-describedby="relation-label-reads" />
		<small id="relation-label-reads">Se lit de {fromName} vers {other}.</small>
	</div>

	<div class="field">
		<label for="relation-inverse-label">Libellé inverse (facultatif)</label>
		<input
			id="relation-inverse-label"
			name="inverseLabel"
			value={start.inverseLabel}
			placeholder="frère de"
			aria-describedby="relation-inverse-label-reads"
		/>
		<small id="relation-inverse-label-reads">Se lit de {other} vers {fromName}.</small>
	</div>

	<VisibilityField {members} {author} initial={start.visibility} item="la Relation" />

	{#if problem}<p class="problem" role="alert">{relationProblems[problem]}</p>{/if}

	<div class="actions">
		<button>{submitLabel}</button>
		<a href={cancelHref}>Annuler</a>
	</div>
</form>

<style>
	form {
		display: grid;
		gap: 1rem;
	}
	.field {
		display: grid;
		gap: 0.25rem;
	}
	small {
		opacity: 0.7;
	}
	.actions {
		display: flex;
		gap: 1rem;
		align-items: center;
	}
	.problem {
		color: #b00020;
	}
</style>
