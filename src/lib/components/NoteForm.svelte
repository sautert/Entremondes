<script lang="ts">
	import { enhance } from '$app/forms';
	import { keepDraft } from '#lib/keep-draft.ts';
	import { localDraft } from '#lib/local-drafts.ts';
	import type { Kind, SavedFrom } from '#lib/server/world-gateway.ts';
	import SaveActions from './SaveActions.svelte';
	import type { JSONContent } from '@tiptap/core';
	import type { KnownMember } from '#lib/members.ts';
	import type { Author, Visibility } from '#lib/visibility.ts';
	import { noteProblems } from '#lib/note-problems.ts';
	import { newKindChoice } from '#lib/entry-problems.ts';
	import { untrack } from 'svelte';
	import TextEditor from './TextEditor.svelte';
	import VisibilityField from './VisibilityField.svelte';

	interface Props {
		/** Les Types de Note du Monde. */
		kinds: Kind[];
		members: KnownMember[];
		/** L'Auteur de la Note (pour une nouvelle Note : soi). */
		author: Author;
		/** Les valeurs de départ : la Note ouverte, ou ce qui a été envoyé puis refusé. */
		initial: { title: string; kindId: string; newKind?: string; text: JSONContent; visibility: Visibility };
		problem?: keyof typeof noteProblems;
		submitLabel: string;
		cancelHref: string;
		/** D'où part l'enregistrement d'un élément ouvert ; absent à la création. */
		savedFrom?: SavedFrom;
		/** Un Conflit attend le choix du Membre (ConflictView). */
		conflictPending?: boolean;
		/** Où garder le brouillon local de ce formulaire, dans le navigateur. */
		draftKey?: string;
	}

	let { kinds, members, author, initial, problem, submitLabel, cancelHref, savedFrom, conflictPending, draftKey }: Props = $props();

	// Le formulaire est remonté à chaque chargement : ses valeurs de départ ne changent pas.
	const start = untrack(() => $state.snapshot(initial));
	/** La Visibilité du texte telle qu'elle est choisie : aucun passage n'est proposé plus large. */
	let textVisibility = $state(start.visibility);
	let kindId = $state(start.kindId);
</script>

<form method="post" use:enhance={keepDraft(draftKey)} use:localDraft={draftKey}>
	<label>
		Titre
		<input name="title" required value={start.title} />
	</label>

	<div class="field">
		<label for="note-kind">Type</label>
		<select id="note-kind" name="kindId" bind:value={kindId} required>
			<option value="" disabled>Choisir un Type</option>
			{#each kinds as kind (kind.id)}
				<option value={kind.id}>{kind.name}</option>
			{/each}
			<option value={newKindChoice}>Nouveau Type…</option>
		</select>
	</div>
	{#if kindId === newKindChoice}
		<label>
			Nom du nouveau Type
			<input name="newKind" required value={start.newKind ?? ''} />
		</label>
	{/if}

	<div class="field">
		<span aria-hidden="true">Texte</span>
		<TextEditor
			name="text"
			label="Texte"
			content={start.text}
			{members}
			textAuthor={author}
			{textVisibility}
		/>
	</div>

	<VisibilityField {members} {author} initial={start.visibility} item="la Note" bind:current={textVisibility} />

	{#if problem}<p class="problem" role="alert">{noteProblems[problem]}</p>{/if}

	<SaveActions {submitLabel} {cancelHref} {savedFrom} {conflictPending} gone={problem === 'gone'} />
</form>

<style>
	form {
		display: grid;
		gap: 1rem;
	}
	label,
	.field {
		display: grid;
		gap: 0.25rem;
	}
	.problem {
		color: var(--danger);
	}
</style>
