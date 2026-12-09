<script lang="ts">
	import type { KnownMember } from '#lib/members.ts';
	import { nameFor, visibilityLabel, type Author, type Visibility } from '#lib/visibility.ts';
	import { canSee } from '#lib/visibility-rule.ts';
	import { untrack } from 'svelte';

	interface Props {
		/** Les Membres du Monde, parmi lesquels choisir, et les Membres retirés que cite l'élément. */
		members: KnownMember[];
		/** L'Auteur, à qui les niveaux sont relatifs (pour un nouvel élément : soi). */
		author: Author;
		initial: Visibility;
		/** L'élément dans la phrase d'avertissement : « la Fiche ». */
		item: string;
		/** La Visibilité choisie, à mesure qu'elle change (pour l'éditeur du texte). */
		current?: Visibility;
	}

	let { members, author, initial, item, current = $bindable() }: Props = $props();

	const start = untrack(() => $state.snapshot(initial));
	let level = $state(start.level);
	let chosen = $state(start.memberIds);

	$effect(() => {
		current = { level, memberIds: level === 'chosen_members' ? [...chosen] : [] };
	});

	const me = $derived(members.find((m) => m.isMe));
	const meId = $derived(me?.id ?? '');
	/**
	 * On peut choisir tout Membre, sauf l'Auteur (toujours inclus) et le MJ (qui voit tout).
	 * Un Membre retiré n'est jamais proposé ; déjà choisi, il reste affiché, et on peut l'enlever.
	 */
	const choosable = $derived(
		members.filter((m) => m.id !== author.id && !m.isGameMaster && (!m.removed || start.memberIds.includes(m.id)))
	);
	/** Avec ce choix, le Membre qui écrit ne verrait plus l'élément. */
	const excludesMe = $derived(
		!!me &&
			!canSee(
				{ memberId: me.id, isGameMaster: me.isGameMaster, removed: false },
				{ authorId: author.id, visibility: { level, memberIds: level === 'chosen_members' ? chosen : [] } }
			)
	);
</script>

<fieldset>
	<legend>Visibilité</legend>
	<label>
		<input type="radio" name="visibility" value="author_and_gm" bind:group={level} />
		{visibilityLabel({ level: 'author_and_gm', members: [] }, author, meId)}
	</label>
	<label>
		<input type="radio" name="visibility" value="chosen_members" bind:group={level} />
		Membres choisis et le MJ
	</label>
	{#if level === 'chosen_members'}
		<ul aria-label="Membres choisis">
			{#if !author.isGameMaster}
				<li><label><input type="checkbox" checked disabled /> {nameFor(author, meId)} (Auteur)</label></li>
			{/if}
			{#each choosable as member (member.id)}
				<li>
					<label>
						<input type="checkbox" name="chosenMember" value={member.id} bind:group={chosen} />
						{member.isMe ? `moi (${member.name})` : member.name}
					</label>
				</li>
			{/each}
		</ul>
	{/if}
	<label>
		<input type="radio" name="visibility" value="world" bind:group={level} />
		tout le Monde
	</label>

	{#if excludesMe}
		<div class="warning" role="alert">
			<p>Attention : avec ce choix, tu ne verras plus {item}.</p>
			<label>
				<input type="checkbox" name="confirmSelfExclusion" required />
				Je comprends, je confirme
			</label>
		</div>
	{/if}
</fieldset>

<style>
	fieldset {
		border: 1px solid var(--border);
		border-radius: 4px;
		display: grid;
		gap: 0.25rem;
	}
	ul {
		list-style: none;
		margin: 0 0 0 1.5rem;
		padding: 0;
	}
	.warning {
		margin-top: 0.5rem;
		padding: 0.5rem;
		border: 1px solid var(--danger);
		border-radius: 4px;
	}
	.warning p {
		margin: 0 0 0.25rem;
		color: var(--danger);
	}
</style>
