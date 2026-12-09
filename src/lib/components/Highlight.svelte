<script lang="ts">
	import type { Highlighted } from '#lib/search.ts';

	interface Props {
		/** Le texte, les mots trouvés surlignés. */
		parts: Highlighted;
	}

	let { parts }: Props = $props();
</script>

{#each parts as part, i (i)}{#if part.match}<mark>{part.text}</mark>{:else}{part.text}{/if}{/each}

<style>
	mark {
		background: var(--highlight);
		color: inherit;
		border-radius: 2px;
	}
</style>
