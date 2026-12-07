<script lang="ts">
	import { Editor, type JSONContent } from '@tiptap/core';
	import { onMount } from 'svelte';
	import { textExtensions } from '#lib/text/extensions.ts';

	/**
	 * L'éditeur du texte (Tiptap 3). Le texte, en JSON ProseMirror, part dans le champ
	 * caché `name` du formulaire qui l'entoure.
	 */
	let { name, label, content }: { name: string; label: string; content: JSONContent } = $props();

	let element: HTMLDivElement;
	let editor = $state<Editor>();
	let value = $state('');
	/** Change à chaque transaction, pour que la barre d'outils suive la sélection. */
	let transactionCount = $state(0);

	onMount(() => {
		const created = new Editor({
			element,
			extensions: textExtensions,
			content,
			editorProps: { attributes: { role: 'textbox', 'aria-multiline': 'true', 'aria-label': label } },
			onTransaction: () => transactionCount++,
			onUpdate: ({ editor }) => (value = JSON.stringify(editor.getJSON()))
		});
		value = JSON.stringify(created.getJSON());
		editor = created;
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

	function isActive(mark: string) {
		void transactionCount;
		return editor?.isActive(mark) ?? false;
	}
</script>

<div class="text-editor">
	<div role="toolbar" aria-label="Mise en forme">
		{#each tools as tool (tool.mark)}
			<button
				type="button"
				aria-pressed={isActive(tool.mark)}
				disabled={!editor}
				onclick={() => editor && tool.run(editor)}>{tool.label}</button
			>
		{/each}
	</div>
	<div class="content" bind:this={element}></div>
	<input type="hidden" {name} {value} />
</div>

<style>
	.text-editor {
		border: 1px solid #bbb;
		border-radius: 4px;
	}
	[role='toolbar'] {
		display: flex;
		gap: 0.25rem;
		padding: 0.25rem;
		border-bottom: 1px solid #ddd;
	}
	[aria-pressed='true'] {
		font-weight: bold;
		background: #ddd;
	}
	.content :global(.tiptap) {
		min-height: 12rem;
		padding: 0.5rem 0.75rem;
		outline: none;
	}
</style>
