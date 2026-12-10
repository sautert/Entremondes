<script lang="ts">
	import { Editor, Extension, type JSONContent } from '@tiptap/core';
	import type { Node as PmNode } from '@tiptap/pm/model';
	import { Plugin } from '@tiptap/pm/state';
	import { Decoration, DecorationSet } from '@tiptap/pm/view';
	import { onMount, tick } from 'svelte';
	import { page } from '$app/state';
	import type { MentionSuggestion } from '#lib/server/world-gateway.ts';
	import type { KnownMember } from '#lib/members.ts';
	import type { SuggestionProps } from '@tiptap/suggestion';
	import { typingPause } from '#lib/search.ts';
	import {
		EntryMention,
		mentionType,
		RestrictedPassage,
		restrictedPassageType,
		textExtensions
	} from '#lib/text/extensions.ts';
	import {
		allowedPassageMembers,
		cursorPassageEnd,
		exitPassageOnEmptyLine,
		matchesQuery,
		openPassageAt,
		passageAuthor,
		passageButtonAction,
		passageLabel,
		type PassageAttrs,
		wrapInPassage,
		liftPassage,
		mentionTrigger,
		restrictableRange,
		slashCommand
	} from '#lib/text/passage-editing.ts';
	import { canSee } from '#lib/visibility-rule.ts';
	import type { Author, Visibility } from '#lib/visibility.ts';

	/**
	 * L'éditeur du texte (Tiptap 3). Le texte, en JSON ProseMirror, part dans le champ
	 * caché `name` du formulaire qui l'entoure. Une sélection se restreint par la bulle
	 * « Restreindre » ou par raccourci (puis `1` à `4`), et un passage s'ouvre au clavier par
	 * `/` en début de ligne ; l'étiquette d'un passage en modifie ou en lève la restriction.
	 */
	interface Props {
		name: string;
		label: string;
		content: JSONContent;
		/** Les Membres du Monde, pour nommer et choisir qui voit un passage, et les Membres retirés que cite le texte. */
		members: KnownMember[];
		/** L'Auteur et la Visibilité du texte : aucun passage n'est proposé plus large. */
		textAuthor: Author;
		textVisibility: Visibility;
	}

	let { name, label, content, members, textAuthor, textVisibility }: Props = $props();

	let element: HTMLDivElement;
	let container: HTMLDivElement;
	let editor = $state<Editor>();
	let value = $state('');
	/** Change à chaque transaction, pour que la barre d'outils suive la sélection. */
	let transactionCount = $state(0);
	let focused = $state(false);
	/** Le raccourci de la bulle, tel qu'il s'écrit et s'annonce sur ce clavier. */
	let onMac = $state(false);
	const shortcut = $derived(
		onMac ? { label: '⌘⇧H', aria: 'Meta+Shift+H' } : { label: 'Ctrl+Maj+H', aria: 'Control+Shift+H' }
	);
	/** Les choix courants qui ont leur touche, `1` à `4`. */
	const quickKeys = 4;

	const me = $derived(members.find((m) => m.isMe)!);

	/** Le choix de Visibilité ouvert : pour restreindre la sélection, ou pour un passage. */
	type Chooser =
		| {
				mode: 'new';
				from: number;
				to: number;
				/** Un passage vide s'ouvre au paragraphe `from` (par `/` ou par le bouton), sur une ligne insérée avec `insertLine`. */
				opens: boolean;
				insertLine?: boolean;
				top: number;
				left: number;
		  }
		| { mode: 'edit'; pos: number; authorId: string; removedChosen: string[]; top: number; left: number };
	let chooser = $state<Chooser | null>(null);
	let chosenIds = $state<string[]>([]);
	let confirmSelfExclusion = $state(false);
	let chooserElement = $state<HTMLDivElement>();

	/** Les Membres qu'un passage de cet Auteur peut citer : jamais plus large que le texte. */
	function allowedFor(authorId: string) {
		return allowedPassageMembers(members, authorId, textAuthor.id, textVisibility);
	}

	/** Où placer, sous un point de l'éditeur, la bulle ou le choix. */
	function placeAt(pos: number) {
		const coords = editor!.view.coordsAtPos(pos);
		const box = container.getBoundingClientRect();
		return { top: coords.bottom - box.top + 4, left: Math.max(0, coords.left - box.left) };
	}

	/** La bulle « Restreindre » : sur une sélection de blocs hors de tout passage. */
	const bubble = $derived.by(() => {
		void transactionCount;
		if (!editor || !focused || chooser) return null;
		const range = restrictableRange(editor.state);
		return range && placeAt(editor.state.selection.from);
	});

	async function openNew() {
		if (!editor) return;
		const range = restrictableRange(editor.state);
		if (range) await openChooser(range, editor.state.selection.from, false);
	}

	/** Ce que ferait le bouton « 🔒 Passage restreint » ; rien quand le curseur est dans un passage. */
	const passageButton = $derived.by(() => {
		void transactionCount;
		return editor ? passageButtonAction(editor.state) : null;
	});

	async function onPassageButton() {
		if (!editor || !passageButton) return;
		const at = editor.state.selection.from;
		if (passageButton.kind === 'restrict') await openChooser(passageButton, at, false);
		else {
			const { pos, insertLine } = passageButton;
			await openChooser({ from: pos, to: pos }, at, true, insertLine);
		}
	}

	/** Ouvre le choix pour un passage nouveau ; venu de `/`, la commande s'efface au choix. */
	async function openChooser(range: { from: number; to: number }, at: number, opens: boolean, insertLine = false) {
		chosenIds = [];
		chooser = { mode: 'new', ...range, opens, insertLine, ...placeAt(at) };
		await tick();
		chooserElement?.querySelector<HTMLElement>('button')?.focus();
	}

	/** Les choix courants pour un passage nouveau : « moi et le MJ », puis chaque Membre et le MJ. */
	const quickChoices = $derived.by(() => {
		if (!me) return [];
		const choice = (visibility: Visibility) => ({
			visibility,
			label: passageLabel(
				members,
				{ authorId: me.id, visibility: visibility.level, memberIds: visibility.memberIds },
				me.id
			)
		});
		return [
			{ ...choice({ level: 'author_and_gm', memberIds: [] }), searchWords: 'moi mj' },
			...allowedFor(me.id).map((m) => ({
				...choice({ level: 'chosen_members', memberIds: [m.id] }),
				searchWords: m.name
			}))
		];
	});

	/** La commande `/` en cours de frappe, et les choix qui lui correspondent. */
	type SlashItem = { label: string; visibility: Visibility } | { label: string; several: true };
	/** Le choix en surbrillance, pour la commande `key` : il revient au premier quand elle change. */
	let slashHighlight = $state({ key: '', index: 0 });
	/** La commande écartée par Échap, jusqu'à ce qu'elle change. */
	let slashDismissed = $state<string | null>(null);
	const slash = $derived.by(() => {
		void transactionCount;
		if (!editor || !focused || chooser) return null;
		const command = slashCommand(editor.state);
		if (!command || slashDismissed === command.key) return null;
		const items: SlashItem[] = quickChoices.filter((c) => matchesQuery(c.searchWords, command.query));
		if (allowedFor(me.id).length && matchesQuery('plusieurs membres', command.query))
			items.push({ label: 'Plusieurs Membres…', several: true });
		const selected = slashHighlight.key === command.key ? slashHighlight.index : 0;
		return { ...command, items, selected, ...placeAt(editor.state.selection.from) };
	});

	function pickSlash(item: SlashItem) {
		if (!editor || !slash) return;
		const { pos } = slash;
		if ('visibility' in item) {
			openPassageAt(editor, pos, { authorId: me.id, visibility: item.visibility });
			return;
		}
		openChooser({ from: pos, to: pos + editor.state.doc.nodeAt(pos)!.nodeSize }, pos + 1, true);
	}

	/** Les suggestions `@` ouvertes : les Fiches proposées, et de quoi insérer la Mention choisie. */
	type MentionMenu = {
		query: string;
		items: MentionSuggestion[];
		selected: number;
		pick: (item: MentionSuggestion) => void;
		top: number;
		left: number;
	};
	let mentionMenu = $state<MentionMenu | null>(null);

	/** Les Fiches que propose la porte pour ce début de nom ou d'Alias. */
	async function fetchMentionSuggestions(query: string): Promise<MentionSuggestion[]> {
		if (!query.trim()) return [];
		const response = await fetch(`/mondes/${page.params.worldId}/mentions?q=${encodeURIComponent(query)}`);
		return response.ok ? response.json() : [];
	}

	/** La Mention de l'éditeur : `@` puis quelques lettres propose des Fiches ; le choix insère son nom. */
	const SuggestedMention = EntryMention.extend({ priority: 1001 }).configure({
		suggestion: {
			char: '@',
			debounce: typingPause,
			items: ({ query }) => fetchMentionSuggestions(query),
			command: ({ editor, range, props }) => {
				editor
					.chain()
					.focus()
					.insertContentAt(range, [
						{ type: mentionType, attrs: { id: props.id, label: props.label } },
						{ type: 'text', text: ' ' }
					])
					.run();
			},
			render: () => {
				const show = (props: SuggestionProps<MentionSuggestion, { id: string; label: string }>) => {
					mentionMenu = props.query
						? {
								query: props.query,
								items: props.items,
								selected: 0,
								pick: (item) => props.command({ id: item.id, label: item.name }),
								...placeAt(props.range.from)
							}
						: null;
				};
				return {
					onStart: show,
					onUpdate: show,
					onKeyDown: ({ event }) => {
						if (!mentionMenu) return false;
						const count = mentionMenu.items.length;
						if (event.key === 'Escape') {
							mentionMenu = null;
							return true;
						}
						if (!count) return false;
						if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
							const step = event.key === 'ArrowDown' ? 1 : -1;
							mentionMenu.selected = (mentionMenu.selected + step + count) % count;
							return true;
						}
						if (event.key === 'Enter' || event.key === 'Tab') {
							mentionMenu.pick(mentionMenu.items[mentionMenu.selected]);
							return true;
						}
						return false;
					},
					onExit: () => {
						mentionMenu = null;
					}
				};
			}
		}
	});
	/** Le clavier de l'éditeur : la commande `/`, la sortie d'un passage, le raccourci. */
	const RestrictByKeyboard = Extension.create({
		name: 'restrictByKeyboard',
		priority: 1000,
		addKeyboardShortcuts() {
			const moveHighlight = (step: number) => () => {
				if (!slash?.items.length) return false;
				const count = slash.items.length;
				slashHighlight = { key: slash.key, index: (slash.selected + step + count) % count };
				return true;
			};
			return {
				Enter: ({ editor }) => {
					const item = slash?.items[slash.selected];
					if (item) {
						pickSlash(item);
						return true;
					}
					return exitPassageOnEmptyLine(editor);
				},
				ArrowDown: moveHighlight(1),
				ArrowUp: moveHighlight(-1),
				Escape: () => {
					if (!slash) return false;
					slashDismissed = slash.key;
					return true;
				},
				'Mod-Shift-h': () => {
					openNew();
					return true;
				}
			};
		}
	});

	/**
	 * Au bas du passage où est le curseur, comment en sortir. Une décoration : rien n'en part
	 * avec le texte, et la lecture ne la montre jamais.
	 */
	const PassageExitHint = Extension.create({
		name: 'passageExitHint',
		addProseMirrorPlugins() {
			return [
				new Plugin({
					props: {
						decorations(state) {
							const end = cursorPassageEnd(state);
							if (end === null) return null;
							const hint = Decoration.widget(
								end,
								() => {
									const p = document.createElement('p');
									p.className = 'passage-exit-hint';
									p.contentEditable = 'false';
									p.textContent = 'Entrée sur une ligne vide pour sortir du passage';
									return p;
								},
								{ side: 1, key: 'passage-exit-hint', ignoreSelection: true }
							);
							return DecorationSet.create(state.doc, [hint]);
						}
					}
				})
			];
		}
	});

	async function openEdit(pos: number, node: PmNode) {
		chosenIds = node.attrs.visibility === 'chosen_members' ? [...node.attrs.memberIds] : [];
		confirmSelfExclusion = false;
		// Un Membre retiré que le passage cite y reste affiché, et gardé tant qu'on ne l'enlève pas.
		const removedChosen = chosenIds.filter((id) => !members.some((m) => m.id === id && !m.removed));
		chooser = { mode: 'edit', pos, authorId: node.attrs.authorId, removedChosen, ...placeAt(pos + 1) };
		await tick();
		chooserElement?.querySelector<HTMLElement>('input:not([disabled]), button')?.focus();
	}

	function close() {
		chooser = null;
		editor?.commands.focus();
	}

	function restrict(visibility: Visibility) {
		if (!editor || chooser?.mode !== 'new') return;
		const passage = { authorId: me.id, visibility };
		if (chooser.opens) openPassageAt(editor, chooser.from, passage, chooser.insertLine);
		else wrapInPassage(editor, chooser, passage);
		close();
	}

	/** Les Membres choisis, ou « l'Auteur et le MJ » sans personne de plus. */
	function chosenVisibility(): Visibility {
		return chosenIds.length
			? { level: 'chosen_members', memberIds: chosenIds }
			: { level: 'author_and_gm', memberIds: [] };
	}

	/** Avec ce choix, le Membre qui écrit ne verrait plus le passage qu'il modifie. */
	const excludesMe = $derived(
		chooser?.mode === 'edit' &&
			!canSee(
				{ memberId: me.id, isGameMaster: me.isGameMaster, removed: false },
				{ authorId: chooser.authorId, visibility: chosenVisibility() }
			)
	);

	function apply() {
		if (!editor || chooser?.mode !== 'edit') return;
		const { pos } = chooser;
		const { level, memberIds } = chosenVisibility();
		editor
			.chain()
			.command(({ tr }) => {
				tr.setNodeMarkup(pos, undefined, { ...tr.doc.nodeAt(pos)!.attrs, visibility: level, memberIds });
				return true;
			})
			.run();
		close();
	}

	function lift() {
		if (!editor || chooser?.mode !== 'edit') return;
		liftPassage(editor, chooser.pos);
		close();
	}

	function onChooserKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			event.preventDefault();
			close();
		}
		const key = Number(event.key);
		if (chooser?.mode === 'new' && Number.isInteger(key) && key >= 1 && key <= quickKeys && quickChoices[key - 1]) {
			event.preventDefault();
			restrict(quickChoices[key - 1].visibility);
		}
	}

	function onWindowPointerDown(event: PointerEvent) {
		if (chooser && chooserElement && !chooserElement.contains(event.target as Node)) chooser = null;
	}

	/** Le nœud « Passage restreint » de l'éditeur : son étiquette ouvre le choix de Visibilité. */
	const EditablePassage = RestrictedPassage.extend({
		addNodeView() {
			return ({ node, getPos }) => {
				let current = node;
				const dom = document.createElement('section');
				dom.className = 'restricted-passage';
				const tag = document.createElement('button');
				tag.type = 'button';
				tag.className = 'passage-label';
				tag.contentEditable = 'false';
				const contentDOM = document.createElement('div');
				contentDOM.className = 'passage-content';
				dom.append(tag, contentDOM);
				const paint = () => {
					const text = passageLabel(members, current.attrs as PassageAttrs, me.id);
					tag.textContent = `🔒 ${text}`;
					tag.setAttribute('aria-label', `Passage restreint : ${text}. Modifier la restriction`);
				};
				paint();
				tag.addEventListener('mousedown', (event) => event.preventDefault());
				tag.addEventListener('click', () => {
					const pos = getPos();
					if (typeof pos === 'number') openEdit(pos, current);
				});
				return {
					dom,
					contentDOM,
					update(updated) {
						if (updated.type.name !== restrictedPassageType) return false;
						current = updated;
						paint();
						return true;
					},
					stopEvent: (event) => tag.contains(event.target as Node),
					ignoreMutation: (mutation) => tag.contains(mutation.target)
				};
			};
		}
	});

	onMount(() => {
		const created = new Editor({
			element,
			extensions: [
				...textExtensions.map((e) =>
					e === RestrictedPassage ? EditablePassage : e === EntryMention ? SuggestedMention : e
				),
				RestrictByKeyboard,
				PassageExitHint
			],
			content,
			editorProps: { attributes: { role: 'textbox', 'aria-multiline': 'true', 'aria-label': label } },
			onTransaction: () => transactionCount++,
			onFocus: () => (focused = true),
			onBlur: () => (focused = false),
			onUpdate: ({ editor }) => {
				value = JSON.stringify(editor.getJSON());
				// Le formulaire apprend que le texte a changé, même sans frappe (barre d'outils, passages) : brouillon local.
				// Hors de la vue ProseMirror, qui écoute elle-même `input`.
				container.dispatchEvent(new Event('input', { bubbles: true }));
			}
		});
		value = JSON.stringify(created.getJSON());
		editor = created;
		onMac = /Mac|iPhone|iPad/.test(navigator.userAgent);
		return () => created.destroy();
	});

	const tools = [
		{ label: 'Gras', mark: 'bold', run: (e: Editor) => e.chain().focus().toggleBold().run() },
		{ label: 'Italique', mark: 'italic', run: (e: Editor) => e.chain().focus().toggleItalic().run() },
		{
			label: 'Titre',
			mark: 'heading',
			run: (e: Editor) => e.chain().focus().toggleHeading({ level: 2 }).run()
		},
		{ label: 'Liste', mark: 'bulletList', run: (e: Editor) => e.chain().focus().toggleBulletList().run() }
	];

	/**
	 * « @ Mentionner » : tape `@` comme au clavier, ce qui ouvre les suggestions de Fiches ;
	 * l'éditeur sans le focus, à la fin du texte.
	 */
	function insertMentionTrigger() {
		if (!editor) return;
		const chain = editor.isFocused ? editor.chain().focus() : editor.chain().focus('end');
		chain
			.command(({ tr, state }) => {
				tr.insertText(mentionTrigger(state));
				return true;
			})
			.run();
	}

	function isActive(mark: string) {
		void transactionCount;
		return editor?.isActive(mark) ?? false;
	}
</script>

<svelte:window onpointerdown={onWindowPointerDown} />

<div class="text-editor" bind:this={container}>
	<div role="toolbar" aria-label="Mise en forme">
		{#each tools as tool (tool.mark)}
			<button
				type="button"
				aria-pressed={isActive(tool.mark)}
				disabled={!editor}
				onclick={() => editor && tool.run(editor)}
			>
				{tool.label}
			</button>
		{/each}
		<button
			type="button"
			disabled={!editor}
			onmousedown={(event) => event.preventDefault()}
			onclick={insertMentionTrigger}
		>
			@ Mentionner
		</button>
		<button
			type="button"
			disabled={!passageButton}
			title="Ouvrir un passage restreint (/ en début de ligne), ou restreindre les paragraphes sélectionnés ({shortcut.label})"
			aria-keyshortcuts={shortcut.aria}
			onmousedown={(event) => event.preventDefault()}
			onclick={onPassageButton}
		>
			🔒 Passage restreint <kbd aria-hidden="true">/</kbd>
		</button>
	</div>
	<div class="content" bind:this={element}></div>
	<input type="hidden" {name} {value} />

	{#if bubble}
		<button
			type="button"
			class="bubble"
			style:top="{bubble.top}px"
			style:left="{bubble.left}px"
			onmousedown={(event) => event.preventDefault()}
			aria-keyshortcuts={shortcut.aria}
			onclick={openNew}
		>
			🔒 Restreindre <kbd aria-hidden="true">{shortcut.label}</kbd>
		</button>
	{/if}

	{#if slash}
		<ul
			class="slash"
			role="listbox"
			aria-label="Ouvrir un passage restreint"
			style:top="{slash.top}px"
			style:left="{slash.left}px"
		>
			{#each slash.items as item, i (item.label)}
				<li
					role="option"
					aria-selected={i === slash.selected}
					onmousedown={(event) => {
						event.preventDefault();
						pickSlash(item);
					}}
				>
					{item.label}
				</li>
			{:else}
				<li class="empty">Aucun Membre ne correspond</li>
			{/each}
		</ul>
	{/if}

	{#if mentionMenu}
		<ul
			class="mentions"
			role="listbox"
			aria-label="Mentionner une Fiche"
			style:top="{mentionMenu.top}px"
			style:left="{mentionMenu.left}px"
		>
			{#each mentionMenu.items as item, i (item.id)}
				<li
					role="option"
					aria-selected={i === mentionMenu.selected}
					onmousedown={(event) => {
						event.preventDefault();
						mentionMenu?.pick(item);
					}}
				>
					<span class="name">{item.name}</span>
					<span class="kind">{item.kind.name}</span>
					{#if item.alias}<span class="alias">alias {item.alias}</span>{/if}
				</li>
			{:else}
				<li class="empty">Aucune Fiche pour «&nbsp;{mentionMenu.query}&nbsp;»</li>
			{/each}
		</ul>
	{/if}

	{#if chooser}
		{@const author = chooser.mode === 'new' ? me : passageAuthor(members, chooser.authorId)}
		{@const allowed = [
			...allowedFor(author.id),
			...(chooser.mode === 'edit'
				? chooser.removedChosen.map((id) => ({ ...passageAuthor(members, id), isMe: false }))
				: [])
		]}
		<div
			class="chooser"
			role="dialog"
			aria-label="Qui peut voir ce passage ?"
			tabindex="-1"
			style:top="{chooser.top}px"
			style:left="{chooser.left}px"
			bind:this={chooserElement}
			onkeydown={onChooserKeydown}
		>
			<p class="title">Qui peut voir ce passage ?</p>
			{#if chooser.mode === 'new'}
				<ul class="quick">
					{#each quickChoices as choice, i (choice.label)}
						<li>
							<button
								type="button"
								aria-keyshortcuts={i < quickKeys ? String(i + 1) : undefined}
								onclick={() => restrict(choice.visibility)}
							>
								{#if i < quickKeys}<kbd aria-hidden="true">{i + 1}</kbd>{/if}
								{choice.label}
							</button>
						</li>
					{/each}
				</ul>
			{/if}
			{#if allowed.length}
				<fieldset>
					<legend>{chooser.mode === 'new' ? 'Plusieurs Membres…' : 'Membres choisis et le MJ'}</legend>
					{#if !author.isGameMaster}
						<label>
							<input type="checkbox" checked disabled />
							{author.id === me.id ? 'moi' : author.name} (Auteur)
						</label>
					{/if}
					{#each allowed as member (member.id)}
						<label>
							<input type="checkbox" value={member.id} bind:group={chosenIds} />
							{member.isMe ? `moi (${member.name})` : member.name}
						</label>
					{/each}
				</fieldset>
			{/if}
			{#if chooser.mode === 'new'}
				{#if allowed.length}
					<button type="button" disabled={!chosenIds.length} onclick={() => restrict(chosenVisibility())}>
						Restreindre à ces Membres
					</button>
				{/if}
			{:else}
				{#if excludesMe}
					<div class="warning" role="alert">
						<p>Attention : avec ce choix, tu ne verras plus ce passage.</p>
						<label><input type="checkbox" bind:checked={confirmSelfExclusion} /> Je comprends, je confirme</label>
					</div>
				{/if}
				<div class="actions">
					<button type="button" disabled={excludesMe && !confirmSelfExclusion} onclick={apply}>Appliquer</button>
					<button type="button" onclick={lift}>Lever la restriction</button>
				</div>
			{/if}
			<button type="button" class="cancel" onclick={close}>Annuler</button>
		</div>
	{/if}
</div>

<style>
	.text-editor {
		position: relative;
		border: 1px solid var(--border-strong);
		border-radius: 4px;
	}
	[role='toolbar'] {
		display: flex;
		gap: 0.25rem;
		padding: 0.25rem;
		border-bottom: 1px solid var(--border);
	}
	[aria-pressed='true'] {
		font-weight: bold;
		background: var(--border);
	}
	.content :global(.tiptap) {
		min-height: 12rem;
		padding: 0.5rem 0.75rem;
		outline: none;
	}
	.content :global(.restricted-passage) {
		margin: 0.5rem 0;
		padding: 0.25rem 0.5rem;
		border-left: 3px solid var(--restricted-line);
		background: var(--restricted-soft);
	}
	.content :global(.passage-exit-hint) {
		margin: 0.25rem 0 0;
		font-size: 0.85em;
		color: var(--text-muted);
		user-select: none;
	}
	.content :global(.mention) {
		padding: 0 0.15em;
		border-radius: 3px;
		background: var(--mention-soft);
	}
	.mentions .kind,
	.mentions .alias {
		margin-left: 0.5em;
		font-size: 0.85em;
		color: var(--text-muted);
	}
	.content :global(.passage-label) {
		font-size: 0.85em;
		border: none;
		background: none;
		padding: 0;
		color: var(--restricted);
		cursor: pointer;
	}
	.bubble,
	.chooser,
	.slash,
	.mentions {
		position: absolute;
		z-index: 1;
		background: var(--surface);
		border: 1px solid var(--border-strong);
		border-radius: 4px;
		box-shadow: 0 2px 6px rgb(0 0 0 / 0.15);
	}
	.slash,
	.mentions {
		list-style: none;
		margin: 0;
		padding: 0.25rem 0;
		min-width: 12rem;
	}
	.slash li,
	.mentions li {
		padding: 0.25rem 0.75rem;
		cursor: pointer;
	}
	.slash [aria-selected='true'],
	.mentions [aria-selected='true'] {
		background: var(--world-soft);
	}
	.slash .empty,
	.mentions .empty {
		color: var(--text-muted);
		cursor: default;
	}
	kbd {
		font-size: 0.8em;
		padding: 0 0.25em;
		border: 1px solid var(--border-strong);
		border-radius: 3px;
		color: var(--text-muted);
	}
	.chooser {
		display: grid;
		gap: 0.5rem;
		padding: 0.5rem;
		min-width: 14rem;
	}
	.chooser .title {
		margin: 0;
		font-weight: bold;
	}
	.quick {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 0.25rem;
	}
	fieldset {
		display: grid;
		gap: 0.25rem;
		border: 1px solid var(--border);
		border-radius: 4px;
	}
	.actions {
		display: flex;
		gap: 0.5rem;
	}
	.warning p {
		margin: 0 0 0.25rem;
		color: var(--danger);
	}
</style>
