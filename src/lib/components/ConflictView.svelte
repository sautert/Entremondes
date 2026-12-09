<script lang="ts">
	import type { TextChange } from '#lib/server/world-gateway.ts';

	/** Un élément de la version de l'autre (hors texte), avec sa valeur telle qu'on la lit. */
	interface Field {
		element: string;
		label: string;
		value: string;
	}

	interface Props {
		/** « la Fiche », « la Note », « la Relation ». */
		item: string;
		/** Le Conflit : les éléments en Conflit, et ceux changés depuis la Version ouverte. */
		conflict: { elements: string[]; changed: string[] };
		fields: Field[];
		/** Le texte de l'autre, bloc par bloc, avec ses différences ; absent pour une Relation. */
		textChanges?: TextChange[];
		/** Le Conflit d'une restauration : pas de brouillon, seulement « Restaurer quand même ». */
		restoring?: boolean;
	}

	let { item, conflict, fields, textChanges, restoring = false }: Props = $props();

	const inConflict = $derived([
		...fields.filter((f) => conflict.elements.includes(f.element)).map((f) => f.label.toLocaleLowerCase('fr')),
		...(conflict.elements.includes('text') ? ['texte'] : [])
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
	{#if restoring}
		<p>
			Rien n'a été restauré. Voici {item} telle qu'elle a été enregistrée depuis que tu as ouvert cette Version. La restauration
			et cet enregistrement changent tous les deux : {inConflict.join(', ')}.
		</p>
		<p>
			<strong>Restaurer quand même</strong> : la Version remplace sa version pour ces éléments ; ses autres changements sont
			gardés, et sa version reste dans l'historique.
		</p>
	{:else}
		<p>
			Rien n'a été écrasé, et ton brouillon est intact. Voici {item} telle qu'elle a été enregistrée depuis que tu l'as ouverte.
			Vous avez modifié tous les deux : {inConflict.join(', ')}.
		</p>
		<p>
			<strong>Reprendre</strong> : intègre ce que tu veux garder de sa version dans ton brouillon, puis enregistre.
			<strong>Garder la mienne</strong> : ta version remplace la sienne pour ce que vous avez modifié tous les deux ; ses
			autres changements sont gardés, et sa version reste dans l'historique.
		</p>
	{/if}

	<h3>Sa version</h3>
	<dl>
		{#each fields as field (field.element)}
			<div>
				<dt>
					{field.label}
					{#if conflict.changed.includes(field.element)}<span class="badge">changé</span>{/if}
				</dt>
				<dd>{field.value || '—'}</dd>
			</div>
		{/each}
	</dl>

	{#if textChanges}
		<h3>
			Son texte {#if conflict.changed.includes('text')}<span class="badge">changé</span>{/if}
		</h3>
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
		border: 2px solid var(--warning-line);
		border-radius: 6px;
		padding: 0 1rem 1rem;
		background: var(--warning-soft);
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
		background: var(--warning);
		color: var(--bg);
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
		border-left-color: var(--success);
		background: var(--success-soft);
	}
	.added .mark {
		background: var(--success);
	}
	.removed {
		border-left-color: var(--danger);
		background: var(--danger-soft);
		text-decoration: line-through;
	}
	.removed .mark {
		background: var(--danger);
		text-decoration: none;
		display: inline-block;
	}
	.changed {
		border-left-color: var(--warning-line);
	}
</style>
