<script lang="ts">
	import type { TextChange } from '#lib/server/world-gateway.ts';

	/** Un élément de la version de l'autre, avec sa valeur telle qu'on la lit. */
	interface Field {
		label: string;
		value: string;
		/** Changé depuis la Version que le Membre a ouverte. */
		changed: boolean;
		/** Modifié aussi par le Membre : en Conflit. */
		conflicting: boolean;
	}

	interface Props {
		/** « la Fiche », « la Note », « la Relation ». */
		item: string;
		fields: Field[];
		/** Le texte de l'autre, bloc par bloc, avec ses différences ; absent pour une Relation. */
		textChanges?: TextChange[];
		/** Le texte est en Conflit. */
		textConflicting?: boolean;
	}

	let { item, fields, textChanges, textConflicting = false }: Props = $props();

	const inConflict = $derived([
		...fields.filter((f) => f.conflicting).map((f) => f.label.toLocaleLowerCase('fr')),
		...(textConflicting ? ['texte'] : [])
	]);

	const changeLabel: Record<TextChange['change'], string> = {
		added: 'ajouté',
		removed: 'retiré',
		changed: 'modifié',
		same: ''
	};
</script>

<aside class="conflict" aria-labelledby="conflict-title">
	<h2 id="conflict-title">Quelqu'un a enregistré entre-temps</h2>
	<p>
		Rien n'a été écrasé, et ton brouillon est intact. Voici {item} telle qu'elle a été enregistrée depuis que
		tu l'as ouverte. Vous avez modifié tous les deux : {inConflict.join(', ')}.
	</p>
	<p>
		<strong>Reprendre</strong> : intègre ce que tu veux garder de sa version dans ton brouillon, puis enregistre.
		<strong>Garder la mienne</strong> : ta version remplace la sienne pour ce que vous avez modifié tous les deux ;
		ses autres changements sont gardés, et sa version reste dans l'historique.
	</p>

	<h3>Sa version</h3>
	<dl>
		{#each fields as field (field.label)}
			<div class:changed={field.changed}>
				<dt>
					{field.label}
					{#if field.changed}<span class="badge">changé</span>{/if}
				</dt>
				<dd>{field.value || '—'}</dd>
			</div>
		{/each}
	</dl>

	{#if textChanges}
		<h3>Son texte {#if textChanges.some((c) => c.change !== 'same')}<span class="badge">changé</span>{/if}</h3>
		<ol class="text" aria-label="Son texte">
			{#each textChanges as line, i (i)}
				<li class={line.change}>
					{#if line.change !== 'same'}<span class="mark">{changeLabel[line.change]}</span>{/if}
					{line.text}
				</li>
			{/each}
		</ol>
	{/if}
</aside>

<style>
	.conflict {
		border: 2px solid #c77700;
		border-radius: 6px;
		padding: 0 1rem 1rem;
		background: #fffaf0;
	}
	dl {
		display: grid;
		gap: 0.5rem;
	}
	dt {
		font-weight: 600;
	}
	dd {
		margin: 0;
	}
	.badge,
	.mark {
		font-size: 0.75rem;
		font-weight: 600;
		border-radius: 3px;
		padding: 0 0.3rem;
		margin-right: 0.3rem;
		background: #c77700;
		color: white;
	}
	.text {
		list-style: none;
		padding: 0;
		display: grid;
		gap: 0.25rem;
	}
	.text li {
		padding: 0.2rem 0.4rem;
		border-left: 3px solid transparent;
		white-space: pre-wrap;
	}
	.added {
		border-left-color: #2e7d32;
		background: #edf7ed;
	}
	.added .mark {
		background: #2e7d32;
	}
	.removed {
		border-left-color: #b00020;
		background: #fdecee;
		text-decoration: line-through;
	}
	.removed .mark {
		background: #b00020;
		text-decoration: none;
		display: inline-block;
	}
	.changed {
		border-left-color: #c77700;
	}
</style>
