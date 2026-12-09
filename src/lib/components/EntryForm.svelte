<script lang="ts">
	import { enhance } from '$app/forms';
	import { keepDraft } from '#lib/keep-draft.ts';
	import { localDraft } from '#lib/local-drafts.ts';
	import type { SavedFrom } from '#lib/server/world-gateway.ts';
	import SaveActions from './SaveActions.svelte';
	import type { JSONContent } from '@tiptap/core';
	import type { Kind } from '#lib/server/world-gateway.ts';
	import type { KnownMember } from '#lib/members.ts';
	import type { Author, Visibility } from '#lib/visibility.ts';
	import { entryProblems, newKindChoice } from '#lib/entry-problems.ts';
	import { tick, untrack } from 'svelte';
	import TextEditor from './TextEditor.svelte';
	import VisibilityField from './VisibilityField.svelte';

	interface Props {
		kinds: Kind[];
		members: KnownMember[];
		/** L'Auteur de la Fiche (pour une nouvelle Fiche : soi). */
		author: Author;
		/** Les valeurs de départ : la Fiche ouverte, ou ce qui a été envoyé puis refusé. */
		initial: {
			name: string;
			kindId: string;
			newKind?: string;
			aliases: string[];
			text: JSONContent;
			visibility: Visibility;
		};
		problem?: keyof typeof entryProblems;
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
	let nextKey = 0;
	let aliases = $state(start.aliases.map((value) => ({ key: nextKey++, value })));
	let aliasInputs: Record<number, HTMLInputElement> = $state({});

	async function addAlias() {
		const key = nextKey++;
		aliases.push({ key, value: '' });
		await tick();
		aliasInputs[key]?.focus();
	}

	function removeAlias(key: number) {
		aliases = aliases.filter((a) => a.key !== key);
	}
</script>

<form method="post" use:enhance={keepDraft(draftKey)} use:localDraft={draftKey}>
	<label>
		Nom
		<input name="name" required value={start.name} />
	</label>

	<div class="field">
		<label for="entry-kind">Type</label>
		<select id="entry-kind" name="kindId" bind:value={kindId} required>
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

	<fieldset>
		<legend>Alias</legend>
		<ul aria-label="Alias">
			{#each aliases as alias, i (alias.key)}
				<li>
					<input
						name="alias"
						aria-label="Alias {i + 1}"
						bind:value={alias.value}
						bind:this={aliasInputs[alias.key]}
					/>
					<button type="button" onclick={() => removeAlias(alias.key)}>
						Retirer<span class="visually-hidden"> l'Alias {alias.value || i + 1}</span>
					</button>
				</li>
			{/each}
		</ul>
		<button type="button" onclick={addAlias}>Ajouter un Alias</button>
	</fieldset>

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

	<VisibilityField {members} {author} initial={start.visibility} item="la Fiche" bind:current={textVisibility} />

	{#if problem}<p class="problem" role="alert">{entryProblems[problem]}</p>{/if}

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
	fieldset {
		border: 1px solid var(--border);
		border-radius: 4px;
	}
	ul {
		list-style: none;
		padding: 0;
		margin: 0 0 0.5rem;
		display: grid;
		gap: 0.25rem;
	}
	li {
		display: flex;
		gap: 0.5rem;
	}
	li input {
		flex: 1;
	}
	.problem {
		color: var(--danger);
	}
	.visually-hidden {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
