import { mapMentions, renderText } from './text-model.ts';
import type { ShownPassage } from './world-gateway.ts';
import type { TextDocument } from '../text/document.ts';
import { visibilityLabel } from '../visibility.ts';

/**
 * Le HTML d'un texte tel que la porte l'a rendu au lecteur `meId`, dans le Monde
 * `worldId` : chaque passage précédé de son étiquette (« 🔒 Léa et le MJ »), chaque
 * Mention qui a gardé sa Fiche en lien vers elle, les autres en texte.
 */
export function renderShownText(
	{ text, passages }: { text: TextDocument; passages: ShownPassage[] },
	{ worldId, meId }: { worldId: string; meId: string }
) {
	const shown = new Map(passages.map((p) => [p.id, p]));
	const linked = mapMentions(text, (mention) =>
		mention.id ? { ...mention, href: `/mondes/${worldId}/fiches/${encodeURIComponent(mention.id)}` } : mention
	);
	return renderText(linked, ({ id }) => {
		const passage = shown.get(id)!;
		return visibilityLabel(passage.visibility, passage.author, meId);
	});
}
