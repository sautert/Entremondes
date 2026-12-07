import { renderText } from './text-model.ts';
import type { ShownPassage } from './world-gateway.ts';
import type { TextDocument } from '../text/document.ts';
import { visibilityLabel } from '../visibility.ts';

/**
 * Le HTML d'un texte tel que la porte l'a rendu au lecteur `meId`, chaque passage
 * précédé de son étiquette (« 🔒 Léa et le MJ »).
 */
export function renderShownText({ text, passages }: { text: TextDocument; passages: ShownPassage[] }, meId: string) {
	const shown = new Map(passages.map((p) => [p.id, p]));
	return renderText(text, ({ id }) => {
		const passage = shown.get(id)!;
		return visibilityLabel(passage.visibility, passage.author, meId);
	});
}
