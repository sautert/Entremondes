<script lang="ts">
	import { formatDateTime } from '#lib/dates.ts';
	import { sortSlugs, trashSorts, type TrashSort } from '#lib/trash.ts';
	import { visibilityLabel } from '#lib/visibility.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const sortNames: Record<TrashSort, string> = { entry: 'Fiche', note: 'Note', relation: 'Relation' };
	const filterNames: Record<TrashSort, string> = { entry: 'Fiches', note: 'Notes', relation: 'Relations' };
	const trashHref = $derived(`/mondes/${data.world.id}/corbeille`);
</script>

<svelte:head><title>Corbeille · {data.world.name} · Entremondes</title></svelte:head>

<main>
	<h1>Corbeille</h1>
	<nav aria-label="Sortes">
		<a href={trashHref} aria-current={data.sort === null ? 'page' : undefined}>Tout</a>
		{#each trashSorts as sort (sort)}
			<a href="{trashHref}?sorte={sortSlugs[sort]}" aria-current={data.sort === sort ? 'page' : undefined}>
				{filterNames[sort]}
			</a>
		{/each}
	</nav>

	{#if data.items.length}
		<table>
			<thead>
				<tr><th>Sorte</th><th>Élément</th><th>Type</th><th>Supprimé par</th><th>Quand</th><th></th></tr>
			</thead>
			<tbody>
				{#each data.items as item (item.id)}
					<tr>
						<td>{sortNames[item.sort]}</td>
						<td>
							{#if item.sort === 'entry'}
								<a href="{trashHref}/fiches/{item.id}">{item.name}</a>
							{:else if item.sort === 'note'}
								<a href="{trashHref}/notes/{item.id}">{item.title}</a>
							{:else}
								{item.from.name}
								{item.label}
								{item.to.name}
								<p class="details">
									Libellé inverse&nbsp;: {item.inverseLabel ?? '—'} · Visible par&nbsp;: {visibilityLabel(
										item.visibility,
										item.author,
										data.world.myMemberId
									)}
								</p>
								{#if item.waitingFor.length}
									<p class="waiting">
										Ne peut se restaurer qu'après {item.waitingFor.map((e) => e.name).join(' et ')}, dans la Corbeille.
									</p>
								{/if}
							{/if}
						</td>
						<td>{item.sort === 'relation' ? '' : item.kind.name}</td>
						<td>{item.deletedBy.name}</td>
						<td><time datetime={item.deletedAt.toISOString()}>{formatDateTime(item.deletedAt)}</time></td>
						<td>
							{#if item.sort === 'relation'}
								<form method="post" action="?/restaurer">
									<input type="hidden" name="sort" value={item.sort} />
									<input type="hidden" name="id" value={item.id} />
									<button disabled={item.waitingFor.length > 0}>Restaurer</button>
								</form>
								{#if form?.refused === item.id}
									<p class="waiting" role="alert">Restaure d'abord la Fiche qui est dans la Corbeille.</p>
								{/if}
							{/if}
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	{:else}
		<p>La Corbeille est vide.</p>
	{/if}
</main>

<style>
	main {
		max-width: 60rem;
		margin: 2rem auto;
		padding: 0 1rem;
	}
	nav {
		display: flex;
		gap: 1rem;
		margin-bottom: 1rem;
	}
	[aria-current='page'] {
		font-weight: bold;
	}
	table {
		width: 100%;
		border-collapse: collapse;
	}
	th,
	td {
		text-align: left;
		padding: 0.4rem 0.5rem;
		border-bottom: 1px solid var(--border);
		vertical-align: top;
	}
	.details {
		margin: 0.25rem 0 0;
		font-size: 0.85em;
		opacity: 0.8;
	}
	.waiting {
		margin: 0.25rem 0 0;
		font-size: 0.85em;
		color: var(--warning);
	}
</style>
