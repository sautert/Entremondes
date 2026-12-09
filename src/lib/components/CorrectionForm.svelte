<script lang="ts">
	import { enhance } from '$app/forms';
	import { untrack } from 'svelte';
	import { keepDraft } from '#lib/keep-draft.ts';
	import { correctionLinePrefix } from '#lib/form-values.ts';
	import type { KnownMember } from '#lib/members.ts';
	import type { SavedFrom } from '#lib/server/world-gateway.ts';
	import {
		blocksFollow,
		correctionBlocks,
		correctionOf,
		liftRestriction,
		restrictBlocks,
		type CorrectionBlock,
		type CorrectionLine
	} from '#lib/text/correction.ts';
	import type { TextDocument } from '#lib/text/document.ts';
	import { allowedPassageMembers, passageLabel, type PassageAttrs } from '#lib/text/passage-editing.ts';
	import type { Author, Visibility } from '#lib/visibility.ts';
	import SaveActions from './SaveActions.svelte';

	/**
	 * La correction sur téléphone : le texte en lignes de texte simple, les Mentions écrites
	 * `@Nom`. Un Passage restreint visible se corrige comme le reste, son étiquette au-dessus.
	 * « Restreindre » fait des blocs choisis (qui se suivent) un passage nouveau, qu'on peut
	 * annuler tant qu'on n'a pas enregistré. Le serveur convertit l'envoi (`readCorrectionForm`).
	 */
	interface Props {
		/** Le texte de départ : tel qu'ouvert, ou tel qu'envoyé puis refusé. */
		text: TextDocument;
		/** Les étiquettes des passages enregistrés que le Membre voit, par passage. */
		savedPassages: Map<string, string>;
		/** Les passages ajoutés ici et pas encore enregistrés (après un Conflit) : eux seuls se lèvent ici. */
		added?: string[];
		members: KnownMember[];
		/** L'Auteur et la Visibilité du texte : aucun passage n'est proposé plus large. */
		textAuthor: Author;
		textVisibility: Visibility;
		/** Le titre d'une Note ; absent pour une Fiche. */
		title?: string;
		/** Le Type d'une Note, tel qu'ouvert : renvoyé sans changement. */
		noteKindId?: string;
		/** Les nom, Type et Alias d'une Fiche, tels qu'ouverts : renvoyés sans changement. */
		unchanged?: { name: string; kindId: string; aliases: string[] };
		problem?: string;
		cancelHref: string;
		savedFrom: SavedFrom;
		conflictPending?: boolean;
		gone?: boolean;
	}

	let {
		text,
		savedPassages,
		added: addedBefore = [],
		members,
		textAuthor,
		textVisibility,
		title,
		noteKindId,
		unchanged,
		problem,
		cancelHref,
		savedFrom,
		conflictPending,
		gone
	}: Props = $props();

	// Le formulaire est remonté à chaque chargement : ses valeurs de départ ne changent pas.
	const start = untrack(() => $state.snapshot(text) as TextDocument);
	let structure = $state(start);
	const items = $derived(correctionOf(structure));
	const lineValues: Record<string, string> = $state(
		Object.fromEntries(
			correctionBlocks(correctionOf(start)).flatMap((block) => block.lines.map((line) => [line.id, line.text]))
		)
	);
	/** Les passages ajoutés par « Restreindre », annulables tant qu'on n'a pas enregistré. */
	let added = $state(untrack(() => [...addedBefore]));
	/** Le numéro de chaque ligne, dans l'ordre du texte, pour la nommer. */
	const lineNumbers = $derived(
		new Map(
			correctionBlocks(items)
				.flatMap((block) => block.lines)
				.map((line, index) => [line.id, index + 1])
		)
	);

	const me = $derived(members.find((m) => m.isMe)!);

	/** Le choix des blocs à restreindre : ouvert par « Restreindre », jusqu'au choix des Membres. */
	let selecting = $state(false);
	let selected = $state<string[]>([]);
	let chosenIds = $state<string[]>([]);
	const consecutive = $derived(blocksFollow(structure, selected));

	const allowed = $derived(me ? allowedPassageMembers(members, me.id, textAuthor.id, textVisibility) : []);
	const label = (visibility: Visibility) =>
		passageLabel(members, { authorId: me.id, visibility: visibility.level, memberIds: visibility.memberIds }, me.id);
	const quickChoices = $derived<Visibility[]>([
		{ level: 'author_and_gm', memberIds: [] },
		...allowed.map((m): Visibility => ({ level: 'chosen_members', memberIds: [m.id] }))
	]);

	function startSelecting() {
		selecting = true;
		selected = [];
		chosenIds = [];
	}

	function restrict(visibility: Visibility) {
		const restricted = restrictBlocks(structure, selected, { authorId: me.id, visibility });
		if (!restricted) return;
		const passage = correctionOf(restricted).find(
			(item) => item.type === 'passage' && item.blocks.some((block) => block.id === selected[0])
		);
		structure = restricted;
		if (passage) added.push(passage.id);
		selecting = false;
		selected = [];
	}

	function cancel(passageId: string) {
		structure = liftRestriction(structure, passageId);
		added = added.filter((id) => id !== passageId);
	}

	function passageTag(id: string, attrs: Record<string, unknown>) {
		return (
			savedPassages.get(id) ??
			passageLabel(members, { ...(attrs as unknown as PassageAttrs), authorId: String(attrs.authorId ?? me.id) }, me.id)
		);
	}

	function lineLabel(line: CorrectionLine) {
		const n = lineNumbers.get(line.id);
		return line.style === 'heading' ? `Titre ${n}` : `Paragraphe ${n}`;
	}

	/** Les blocs qui peuvent se restreindre : ceux du premier niveau, hors de tout passage. */
	function blockLabel(block: CorrectionBlock) {
		const first = block.lines[0];
		return first ? `Choisir le paragraphe ${lineNumbers.get(first.id)}` : 'Choisir le trait de séparation';
	}
</script>

<form method="post" use:enhance={keepDraft()}>
	{#if title !== undefined}
		<label class="title">
			Titre
			<input name="title" required value={title} />
		</label>
		<input type="hidden" name="kindId" value={noteKindId} />
	{/if}
	{#if unchanged}
		<input type="hidden" name="name" value={unchanged.name} />
		<input type="hidden" name="kindId" value={unchanged.kindId} />
		{#each unchanged.aliases as alias, i (i)}<input type="hidden" name="alias" value={alias} />{/each}
	{/if}
	<input type="hidden" name="text" value={JSON.stringify(structure)} />

	<p class="hint">Écris <strong>@Nom</strong> pour mentionner une Fiche.</p>

	<div class="lines">
		{#each items as item (item.id)}
			{#if item.type === 'passage'}
				{@const pending = added.includes(item.id)}
				<section class="passage" aria-label="Passage restreint : {passageTag(item.id, item.attrs)}">
					<p class="passage-label">
						🔒 {passageTag(item.id, item.attrs)}
						{#if pending}
							<input type="hidden" name="ajoute" value={item.id} />
							<button type="button" onclick={() => cancel(item.id)}> Annuler la restriction </button>
						{/if}
					</p>
					{#each item.blocks as block (block.id)}
						{@render blockLines(block)}
					{/each}
				</section>
			{:else}
				<div class="block" class:chosen={selected.includes(item.id)}>
					{#if selecting}
						<label class="choose">
							<input type="checkbox" value={item.id} bind:group={selected} />
							<span class="visually-hidden">{blockLabel(item)}</span>
						</label>
					{/if}
					<div class="content">{@render blockLines(item)}</div>
				</div>
			{/if}
		{/each}
	</div>

	{#if selecting}
		<div class="chooser" role="group" aria-label="Qui peut voir ces paragraphes ?">
			<p class="question">Qui peut voir ces paragraphes ?</p>
			{#if !selected.length}
				<p>Coche les paragraphes à restreindre.</p>
			{:else if !consecutive}
				<p role="alert">Choisis des paragraphes qui se suivent.</p>
			{:else}
				<ul class="quick">
					{#each quickChoices as visibility (label(visibility))}
						<li><button type="button" onclick={() => restrict(visibility)}>{label(visibility)}</button></li>
					{/each}
				</ul>
				{#if allowed.length > 1}
					<fieldset>
						<legend>Plusieurs Membres…</legend>
						{#each allowed as member (member.id)}
							<label><input type="checkbox" value={member.id} bind:group={chosenIds} /> {member.name}</label>
						{/each}
						<button
							type="button"
							disabled={!chosenIds.length}
							onclick={() => restrict({ level: 'chosen_members', memberIds: chosenIds })}
						>
							Restreindre à ces Membres
						</button>
					</fieldset>
				{/if}
			{/if}
			<button type="button" onclick={() => (selecting = false)}>Ne pas restreindre</button>
		</div>
	{:else}
		<p><button type="button" onclick={startSelecting}>🔒 Restreindre…</button></p>
	{/if}

	{#if problem}<p class="problem" role="alert">{problem}</p>{/if}

	<SaveActions submitLabel="Enregistrer" {cancelHref} {savedFrom} {conflictPending} {gone} />
</form>

{#snippet blockLines(block: CorrectionBlock)}
	{#if !block.lines.length}<hr />{/if}
	{#each block.lines as line (line.id)}
		<textarea
			name="{correctionLinePrefix}{line.id}"
			class={line.style}
			aria-label={lineLabel(line)}
			rows={Math.max(2, Math.ceil(lineValues[line.id].length / 32))}
			bind:value={lineValues[line.id]}></textarea>
	{/each}
{/snippet}

<style>
	form {
		display: grid;
		gap: 1rem;
	}
	.title {
		display: grid;
		gap: 0.25rem;
	}
	.hint {
		margin: 0;
		font-size: 0.9em;
		opacity: 0.8;
	}
	.lines {
		display: grid;
		gap: 0.75rem;
	}
	.block {
		display: flex;
		gap: 0.5rem;
		align-items: start;
	}
	.block.chosen {
		outline: 2px solid var(--restricted-line);
		outline-offset: 2px;
	}
	.content {
		flex: 1;
		display: grid;
		gap: 0.5rem;
	}
	.choose input {
		width: 1.5rem;
		height: 1.5rem;
	}
	textarea {
		width: 100%;
		box-sizing: border-box;
		font: inherit;
		font-size: 1rem;
		padding: 0.5rem;
	}
	textarea.heading {
		font-weight: 700;
	}
	textarea.item {
		margin-left: 1rem;
		width: calc(100% - 1rem);
	}
	textarea.quote {
		font-style: italic;
	}
	textarea.code {
		font-family: monospace;
	}
	.passage {
		display: grid;
		gap: 0.5rem;
		padding: 0.25rem 0.75rem 0.75rem;
		border-left: 3px solid var(--restricted-line);
		background: var(--restricted-soft);
	}
	.passage-label {
		margin: 0.25rem 0;
		font-size: 0.85em;
		color: var(--restricted);
		display: flex;
		gap: 0.5rem;
		align-items: center;
		flex-wrap: wrap;
	}
	.chooser {
		display: grid;
		gap: 0.5rem;
		padding: 0.75rem;
		border: 1px solid var(--restricted-line);
		border-radius: 6px;
		background: var(--restricted-soft);
	}
	.question {
		margin: 0;
		font-weight: 600;
	}
	.quick {
		list-style: none;
		padding: 0;
		margin: 0;
		display: grid;
		gap: 0.25rem;
	}
	.quick button,
	.chooser > button {
		min-height: 2.5rem;
		width: 100%;
		text-align: left;
	}
	fieldset {
		display: grid;
		gap: 0.25rem;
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
