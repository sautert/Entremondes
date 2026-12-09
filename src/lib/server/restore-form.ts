import { fail, redirect } from '@sveltejs/kit';
import type { RestoreInput } from './world-gateway.ts';

/**
 * L'action « Restaurer cette version » : lit ce qu'envoie `RestoreForm` (la Version, la
 * Version de départ et, après un Conflit, la Version courante vue), restaure par `restore`
 * et mène à `after(result)`. Un Conflit ou un refus réaffiche la page avec la Version, et
 * « introuvable » devient `gone`, sans rien dire de qui voit l'élément.
 */
export async function submitRestoreForm<R extends { conflict: unknown } | { problem: string } | { revisionId: string }>(
	request: Request,
	restore: (input: RestoreInput) => R,
	after: (result: Extract<R, { revisionId: string }>) => string
) {
	const form = await request.formData();
	const field = (name: string) => {
		const value = form.get(name);
		return typeof value === 'string' && value ? value : undefined;
	};
	const revisionId = field('revisionId') ?? '';
	const result = restore({
		revisionId,
		baseRevisionId: field('baseRevisionId') ?? '',
		overRevisionId: field('overRevisionId'),
		confirmSelfExclusion: form.has('confirmSelfExclusion')
	});
	if ('conflict' in result)
		return fail(409, { revisionId, conflict: result.conflict as Extract<R, { conflict: unknown }>['conflict'] });
	if ('problem' in result) {
		const problem = result.problem === 'not-found' ? 'gone' : result.problem;
		return fail(problem === 'gone' ? 404 : 400, { revisionId, problem, overRevisionId: field('overRevisionId') });
	}
	redirect(303, after(result as Extract<R, { revisionId: string }>));
}
