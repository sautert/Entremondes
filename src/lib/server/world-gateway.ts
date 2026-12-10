import { and, asc, desc, eq, inArray, isNotNull, isNull, or, sql, type SQL } from 'drizzle-orm';
import type { Db } from './db/open-database.ts';
import {
	entry,
	entryRevision,
	kind,
	member,
	note,
	noteKind,
	noteRevision,
	relation,
	relationRevision,
	type RevisionNature,
	textMention,
	textSegment,
	user,
	world
} from './db/schema.ts';
import { reduceIllustration, type IllustrationFiles } from './illustrations.ts';
import { randomId } from './random-id.ts';
import {
	filterText,
	mapMentions,
	mentionsOf,
	mergeSubmittedText,
	narrowPassages,
	normalizeText,
	passagesOf,
	segmentsOf,
	canonicalJson,
	textChanges,
	type Passage,
	type SubmittedPassage,
	type TextChange
} from './text-model.ts';
import { emptyText, type TextDocument } from '../text/document.ts';
import {
	compareBounds,
	datingProblem,
	type Dating,
	type DatingBound,
	type DatingProblem,
	type EraLabels
} from '../dating.ts';
import type { Highlighted, SearchHit, SearchResults } from '../search.ts';
import {
	defaultVisibility,
	isVisibilityLevel,
	type Author,
	type MemberRef,
	type ShownVisibility,
	type Visibility
} from '../visibility.ts';
import { caseFreeKey, datableKind } from '../kinds.ts';
import { canSee, type Reader, type Visible } from '../visibility-rule.ts';
import { undoDelay, type TrashRef, type TrashSort } from '../trash.ts';
import { defaultWorldColor, isWorldColor, type WorldColor } from '../world-colors.ts';

/** Un compte connecté, résolu depuis la session. */
export interface Account {
	id: string;
}

/** La liste de Types copiée dans chaque nouveau Monde, qui peut ensuite l'enrichir. */
export const startingKinds = ['Personnage', 'Lieu', 'Faction', 'Objet', 'Événement'] as const;

/**
 * La liste de Types de Note copiée dans chaque nouveau Monde, à part de celle des Fiches.
 * La migration `0012_types-de-note` l'a donnée aux Mondes d'avant ; « Autre » y sert aux Notes d'avant.
 */
export const startingNoteKinds = ['Séance', 'Théorie', 'Réflexion perso', 'Autre'] as const;

export interface WorldSummary {
	id: string;
	name: string;
	isGameMaster: boolean;
	/** La Couleur que la personne a choisie pour ce Monde, ou celle par défaut. */
	color: WorldColor;
}

/** Un Type d'un Monde, de Fiche ou de Note. */
export interface Kind {
	id: string;
	name: string;
}

export interface OpenedWorld extends WorldSummary {
	/** Les Types de Fiche, dans l'ordre de la liste. */
	kinds: Kind[];
	/** Les Types de Note, dans l'ordre de la liste. */
	noteKinds: Kind[];
	/** Le Membre que la personne est dans ce Monde. */
	myMemberId: string;
	/** Les libellés d'ère, pour tout affichage d'une date. */
	eraLabels: EraLabels;
	/** La Date en cours, qui figure sur la Frise ; jamais « vers ». */
	currentDate: DatingBound | null;
}

/** Les réglages de la Frise, que le MJ seul fait : les libellés d'ère (tels que tapés) et la Date en cours. */
export interface TimelineSettingsInput {
	eraLabels: { positive: string; negative: string };
	/** Son « vers » est ignoré : la Date en cours n'est jamais approximative. */
	currentDate: Omit<DatingBound, 'approximate'> | null;
}

export type SetTimelineSettingsResult = { ok: true } | { problem: 'not-found' | DatingProblem };

export type CreateWorldResult = { id: string } | { problem: 'world-name-required' | MemberNameProblem };

export interface InvitedWorld {
	worldId: string;
	worldName: string;
	alreadyMember: boolean;
}

export type MemberNameProblem = 'member-name-required' | 'member-name-taken';

export type JoinByInviteResult = { worldId: string } | { problem: 'invalid-invite' | MemberNameProblem };

export type RenameMemberResult = { ok: true } | { problem: 'not-found' | MemberNameProblem };

export type ChooseWorldColorResult = { ok: true } | { problem: 'not-found' | 'unknown-color' };

/** Retirer un Membre : le MJ (le seul du Monde, son créateur) ne peut pas l'être. */
export type RemoveMemberResult = { ok: true } | { problem: 'not-found' | 'cannot-remove-game-master' };

/** Réintégrer un Membre retiré. */
export type ReinstateMemberResult = { ok: true } | { problem: 'not-found' };

export interface WorldMember {
	id: string;
	/** Le Nom de Membre. */
	name: string;
	/** Le nom et l'avatar du compte (Discord). */
	accountName: string;
	accountImage: string | null;
	isGameMaster: boolean;
	/** C'est le Membre qui regarde la liste. */
	isMe: boolean;
}

/** Ce que le Membre envoie pour créer ou enregistrer une Fiche. */
export interface EntryInput {
	name: string;
	kindId: string;
	aliases: string[];
	/** Le texte, JSON ProseMirror tel que l'éditeur l'envoie ; il est validé ici. */
	text: unknown;
	/** La Visibilité : « tout le Monde » à la création, inchangée à l'enregistrement, si absente. */
	visibility?: Visibility;
	/**
	 * La Datation, `null` pour aucune ; si absente, aucune à la création, et inchangée à
	 * l'enregistrement (le formulaire « Corriger » du téléphone ne l'envoie jamais).
	 */
	dating?: Dating | null;
	/** Le Membre a été averti qu'il ne verra plus la Fiche, et confirme (« tu ne le verras plus »). */
	confirmSelfExclusion?: boolean;
}

export type EntryProblem =
	'entry-name-required' | 'kind-required' | 'invalid-text' | 'invalid-visibility' | DatingProblem;

/**
 * Changer l'Illustration rend la nouvelle Version de la Fiche. Un fichier illisible, vide ou
 * trop gros est refusé (`invalid-illustration`), et rien ne change.
 */
export type SetIllustrationResult =
	{ entryId: string; revisionId: string } | { problem: 'not-found' | 'invalid-illustration' };

/**
 * D'où part un enregistrement, pour repérer le Conflit (ADR 0002). Ce que le Membre a
 * modifié se mesure par rapport à la Version qu'il a ouverte ; ce que d'autres ont
 * modifié, par rapport à la même Version ou, après un Conflit, par rapport à la Version
 * courante qu'il a vue et choisi de remplacer (« garder la mienne », ou « reprendre »).
 */
export interface SavedFrom {
	/** La Version de départ : celle que le Membre a ouverte. */
	baseRevisionId: string;
	/** Après un Conflit : la Version courante qu'il a vue (`Conflict.revisionId`). */
	overRevisionId?: string;
}

/**
 * Une restauration en cours. `text` : le texte de la Version restaurée (en entier), d'où les
 * Mentions reprennent leur Fiche et les passages retirés depuis, leur Auteur. `untouched` :
 * les passages de cette Version que le lecteur ne voyait pas à l'époque ; s'il les voit
 * aujourd'hui, ils restent, comme ceux qu'il ne voit pas, dans leur état actuel.
 */
interface Restoring {
	text: TextDocument;
	untouched: Set<string>;
}

/** Ce qui crée une Version : un enregistrement ou une restauration (un resserrement suit l'un ou l'autre). */
type SavedNature = Extract<RevisionNature, 'save' | 'restore'>;

/** Ce qui crée une Version qui reprend la précédente telle quelle : une suppression, un retour de la Corbeille. */
type TrashNature = Extract<RevisionNature, 'deletion' | 'recovery'>;

/** Une suppression ne rend rien d'autre que son succès ; un élément que le Membre ne voit pas est introuvable. */
export type DeleteResult = { ok: true } | { problem: 'not-found' };

/**
 * Sortir un élément de la Corbeille : `entry-in-trash` pour une Relation dont une extrémité y
 * est encore, qui attend d'abord cette Fiche.
 */
export type RecoverResult = { ok: true } | { problem: 'not-found' | 'entry-in-trash' };

/** Annuler une suppression : `too-late` passé le délai, pour qui l'a faite. */
export type UndoDeletionResult = RecoverResult | { problem: 'too-late' };

export type { TrashRef, TrashSort } from '../trash.ts';

/** Qui a supprimé un élément de la Corbeille, et quand. */
export interface Deletion {
	deletedBy: MemberRef;
	deletedAt: Date;
}

/**
 * Un élément de la Corbeille, tel que le MJ le voit dans sa liste ; une Relation, avec tout
 * son contenu, puisqu'elle n'a pas de page à part. Une Relation y dit aussi les
 * Fiches de la Corbeille qu'elle attend (`waitingFor`) : elle ne se restaure qu'après elles.
 */
export type TrashedItem = Deletion &
	(
		| { sort: 'entry'; id: string; name: string; kind: Kind }
		| { sort: 'note'; id: string; title: string; kind: Kind }
		| {
				sort: 'relation';
				id: string;
				from: ListedEntry;
				to: ListedEntry;
				label: string;
				inverseLabel: string | null;
				author: Author;
				visibility: ShownVisibility;
				waitingFor: ListedEntry[];
		  }
	);

/** Une Fiche de la Corbeille, ouverte en lecture seule par le MJ. */
export interface TrashedEntry extends Deletion {
	id: string;
	name: string;
	kind: Kind;
	aliases: string[];
	text: TextDocument;
	passages: ShownPassage[];
	author: Author;
	visibility: ShownVisibility;
}

/** Une Note de la Corbeille, ouverte en lecture seule par le MJ. */
export interface TrashedNote extends Deletion {
	id: string;
	title: string;
	kind: Kind;
	createdAt: Date;
	text: TextDocument;
	passages: ShownPassage[];
	author: Author;
	visibility: ShownVisibility;
}

/** Les éléments d'une Fiche qui comptent chacun à part pour le Conflit ; le texte n'en est qu'un. */
export const entryElements = ['name', 'kind', 'dating', 'aliases', 'illustration', 'visibility', 'text'] as const;
export type EntryElement = (typeof entryElements)[number];

/** Les éléments d'une Note qui comptent chacun à part pour le Conflit. */
export const noteElements = ['title', 'kind', 'visibility', 'text'] as const;
export type NoteElement = (typeof noteElements)[number];

/** Les éléments d'une Relation qui comptent chacun à part pour le Conflit. */
export const relationElements = ['label', 'inverseLabel', 'visibility'] as const;
export type RelationElement = (typeof relationElements)[number];

/**
 * Un Conflit (ADR 0002) : quelqu'un a modifié, depuis la Version de départ, un élément
 * que le Membre voit et qu'il a lui aussi modifié. Rien n'a été écrit.
 */
export interface Conflict<Element extends string, Theirs> {
	/** La Version courante : celle que le Membre remplacera s'il garde la sienne. */
	revisionId: string;
	/** Les éléments en Conflit : modifiés par le Membre et par quelqu'un d'autre. */
	elements: Element[];
	/** Les éléments changés depuis la Version que le Membre a ouverte, tels qu'il les voit. */
	changed: Element[];
	/** La version de l'autre (la Version courante), telle que le Membre la voit. */
	theirs: Theirs;
}

/** Le texte de la version de l'autre, pour une Fiche ou une Note, et ses différences. */
export interface TheirText {
	text: TextDocument;
	passages: ShownPassage[];
	/** Les différences, bloc par bloc, par rapport à la Version ouverte, telles que le Membre les voit. */
	textChanges: TextChange[];
	author: Author;
	visibility: ShownVisibility;
}

export type EntryConflict = Conflict<
	EntryElement,
	TheirText & { name: string; kind: Kind; dating: Dating | null; aliases: string[]; illustration: string | null }
>;
export type NoteConflict = Conflict<NoteElement, TheirText & { title: string; kind: Kind }>;
export type RelationConflict = Conflict<
	RelationElement,
	{ label: string; inverseLabel: string | null; author: Author; visibility: ShownVisibility }
>;

export type { TextChange } from './text-model.ts';
export type { RevisionNature } from './db/schema.ts';

/**
 * Une Version dans l'historique d'un élément, telle que le lecteur la voit. N'y figurent
 * que les Versions qu'il voyait à l'époque et qui diffèrent, pour lui, de la précédente.
 */
export interface HistoryRevision<Element extends string> {
	revisionId: string;
	/** Le Membre qui a fait l'enregistrement. */
	savedBy: MemberRef;
	createdAt: Date;
	nature: RevisionNature;
	/** Les éléments changés depuis la Version d'avant qu'il voit ; `null` pour la plus ancienne qu'il voit. */
	changed: Element[] | null;
}

/** Une Version ouverte depuis l'historique, en lecture seule, telle que le lecteur la voit. */
export interface OpenedRevision<Element extends string> extends HistoryRevision<Element> {
	/** C'est la plus récente de son historique : la restaurer ne changerait rien pour lui. */
	latest: boolean;
	/**
	 * La plus récente Version de son historique, Version de départ d'une restauration (pour
	 * le Conflit) : rien ne la distingue, pour lui, de la Version courante.
	 */
	latestRevisionId: string;
	/** L'Auteur de l'élément, à qui la Visibilité est relative. */
	author: Author;
	visibility: ShownVisibility;
}

/**
 * Ce que le Membre envoie pour restaurer une Version de son historique : rien d'autre que
 * laquelle, et d'où il part pour le Conflit (la Version courante quand il l'a ouverte).
 */
export interface RestoreInput extends SavedFrom {
	revisionId: string;
	/** Le Membre a été averti qu'il ne verra plus l'élément, et confirme. */
	confirmSelfExclusion?: boolean;
}

/**
 * Une Version dans l'historique d'une Relation, avec son contenu : cet historique se lit
 * en entier sur la page de la Fiche, sans Version ouverte à part.
 */
export interface RelationHistoryRevision extends HistoryRevision<RelationElement> {
	/** C'est la plus récente de son historique : la restaurer ne changerait rien pour lui. */
	latest: boolean;
	label: string;
	inverseLabel: string | null;
	author: Author;
	visibility: ShownVisibility;
}

export interface OpenedNoteRevision extends OpenedRevision<NoteElement> {
	title: string;
	kind: Kind;
	/** Le texte : seulement les passages visibles pour le lecteur à l'époque et aujourd'hui. */
	text: TextDocument;
	passages: ShownPassage[];
}

export interface OpenedEntryRevision extends OpenedRevision<EntryElement> {
	name: string;
	kind: Kind;
	dating: Dating | null;
	aliases: string[];
	/** Le texte : seulement les passages visibles pour le lecteur à l'époque et aujourd'hui. */
	text: TextDocument;
	passages: ShownPassage[];
	/** La Version a une Illustration (`openRevisionIllustration`). */
	hasIllustration: boolean;
}

/**
 * Un enregistrement réussi rend la nouvelle Version. Un Membre qui s'exclurait de la
 * Visibilité sans l'avoir confirmé reçoit `self-exclusion-unconfirmed`, et rien ne change.
 * Un Conflit ne change rien non plus, ni une Version de départ qui n'est pas une Version
 * de l'élément que le Membre voyait (`unknown-revision`).
 */
export type SaveEntryResult =
	| { entryId: string; revisionId: string }
	| { problem: 'not-found' | 'self-exclusion-unconfirmed' | 'unknown-revision' | EntryProblem }
	| { conflict: EntryConflict };

/** Une création ne connaît pas de Conflit. */
export type CreateEntryResult = Exclude<SaveEntryResult, { conflict: unknown }>;

/** Un Passage restreint que le lecteur voit, avec de quoi dire sa Visibilité (« Léa et le MJ »). */
export interface ShownPassage {
	id: string;
	/** L'Auteur du passage : celui qui l'a créé. */
	author: Author;
	visibility: ShownVisibility;
}

export interface OpenedEntry {
	id: string;
	name: string;
	kind: Kind;
	/** Sa place sur la Frise ; `null` sans Datation. */
	dating: Dating | null;
	aliases: string[];
	/** Le texte tel que le lecteur le voit : sans aucune trace des passages qu'il ne voit pas. */
	text: TextDocument;
	/** Les passages du texte que le lecteur voit, dans l'ordre. */
	passages: ShownPassage[];
	/** La Version ouverte (la Version courante). */
	revisionId: string;
	/** L'Auteur, à qui la Visibilité est relative. */
	author: Author;
	visibility: ShownVisibility;
	/**
	 * L'adresse de son Illustration (`openIllustration`), qui change à chaque nouvelle
	 * Illustration et à chaque changement de Visibilité de la Fiche ; `null` sans Illustration.
	 */
	illustration: string | null;
	/** Les Notes qui la mentionnent, comptées par segment que le lecteur voit ; la plus récente d'abord. */
	mentionedIn: ListedNote[];
	/** Ses Relations dans les deux sens, que le lecteur voit, et dont il voit l'autre extrémité. */
	relations: EntryRelation[];
}

/**
 * Une Relation vue depuis la page d'une Fiche, avec le libellé du sens de lecture : le
 * libellé si la Fiche en est le départ, le libellé inverse si elle en est l'arrivée. Une
 * Relation sans libellé inverse, vue depuis son arrivée, garde son libellé et se lit de
 * l'autre Fiche vers celle-ci (`reversed`) : « Alia sœur de Bren ».
 */
export interface EntryRelation {
	id: string;
	label: string;
	reversed: boolean;
	/** L'autre extrémité. */
	other: ListedEntry;
	/** L'Auteur, à qui la Visibilité est relative. */
	author: Author;
	visibility: ShownVisibility;
}

/** Ce que le Membre envoie pour créer une Relation, de `fromEntryId` vers `toEntryId`. */
export interface NewRelationInput extends RelationInput {
	fromEntryId: string;
	toEntryId: string;
}

/** Ce que le Membre envoie pour enregistrer une Relation (ses extrémités sont fixes). */
export interface RelationInput {
	label: string;
	/** Le libellé inverse, facultatif : vide ou absent, il n'y en a pas. */
	inverseLabel?: string | null;
	/** La Visibilité : « tout le Monde » à la création, inchangée à l'enregistrement, si absente. */
	visibility?: Visibility;
	/** Le Membre a été averti qu'il ne verra plus la Relation, et confirme (« tu ne le verras plus »). */
	confirmSelfExclusion?: boolean;
}

export type RelationProblem = 'relation-label-required' | 'relation-same-entry' | 'invalid-visibility';

/** Comme pour une Fiche : la nouvelle Version, ou un refus qui ne change rien. */
export type SaveRelationResult =
	| { relationId: string; revisionId: string }
	| { problem: 'not-found' | 'self-exclusion-unconfirmed' | 'unknown-revision' | RelationProblem }
	| { conflict: RelationConflict };

/** Une création ne connaît pas de Conflit. */
export type CreateRelationResult = Exclude<SaveRelationResult, { conflict: unknown }>;

/** Une Relation ouverte pour être modifiée : ses deux extrémités et ses deux libellés. */
export interface OpenedRelation {
	id: string;
	from: ListedEntry;
	to: ListedEntry;
	label: string;
	inverseLabel: string | null;
	/** La Version ouverte (la Version courante). */
	revisionId: string;
	author: Author;
	visibility: ShownVisibility;
}

/** Ce que le Membre envoie pour écrire ou enregistrer une Note. */
export interface NoteInput {
	title: string;
	/** Un Type de Note du Monde (jamais un Type de Fiche). */
	kindId: string;
	/** Le texte, JSON ProseMirror tel que l'éditeur l'envoie ; il est validé ici. */
	text: unknown;
	/** La Visibilité : « tout le Monde » à la création, inchangée à l'enregistrement, si absente. */
	visibility?: Visibility;
	/** Le Membre a été averti qu'il ne verra plus la Note, et confirme (« tu ne le verras plus »). */
	confirmSelfExclusion?: boolean;
}

export type NoteProblem = 'note-title-required' | 'kind-required' | 'invalid-text' | 'invalid-visibility';

/** Comme pour une Fiche : la nouvelle Version, ou un refus qui ne change rien. */
export type SaveNoteResult =
	| { noteId: string; revisionId: string }
	| { problem: 'not-found' | 'self-exclusion-unconfirmed' | 'unknown-revision' | NoteProblem }
	| { conflict: NoteConflict };

/** Une création ne connaît pas de Conflit. */
export type CreateNoteResult = Exclude<SaveNoteResult, { conflict: unknown }>;

export interface OpenedNote {
	id: string;
	title: string;
	kind: Kind;
	/** Le texte tel que le lecteur le voit : sans aucune trace des passages qu'il ne voit pas. */
	text: TextDocument;
	/** Les passages du texte que le lecteur voit, dans l'ordre. */
	passages: ShownPassage[];
	/** La date de la Note : celle de sa création. */
	createdAt: Date;
	/** La Version ouverte (la Version courante). */
	revisionId: string;
	/** L'Auteur, à qui la Visibilité est relative. */
	author: Author;
	visibility: ShownVisibility;
}

/** Une Note dans la liste des Notes d'un Monde. */
export interface ListedNote {
	id: string;
	title: string;
	kind: Kind;
	createdAt: Date;
}

/** Les compteurs de la liste des Notes, pour un lecteur. */
export interface NoteCounts {
	total: number;
	/** Par identifiant de Type de Note. */
	byKind: Record<string, number>;
}

export type AddKindResult = { kindId: string } | { problem: 'not-found' | 'kind-name-required' | 'kind-name-taken' };

/** Une Fiche dans la liste des Fiches d'un Monde. */
export interface ListedEntry {
	id: string;
	name: string;
	kind: Kind;
}

/** Un fait de la Frise : une Fiche datée, avec son nom, son Type et sa Datation. */
export interface TimelineFact extends ListedEntry {
	dating: Dating;
}

/** Le sens d'un déplacement sur la Frise : vers le haut (plus tôt) ou vers le bas. */
export type TimelineDirection = 'up' | 'down';

/** Les compteurs de la liste des Fiches, pour un lecteur. */
export interface EntryCounts {
	total: number;
	/** Par identifiant de Type. */
	byKind: Record<string, number>;
}

export type { SearchHit, SearchResults } from '../search.ts';

/** Une Fiche proposée pour une Mention `@` : son nom, son Type, et l'Alias trouvé (`null` si c'est le nom). */
export interface MentionSuggestion {
	id: string;
	name: string;
	kind: Kind;
	alias: string | null;
}

/** Une Fiche qu'un `@Nom` écrit en texte simple peut viser : par son nom ou l'un de ses Alias. */
export interface MentionTarget {
	id: string;
	name: string;
	aliases: string[];
}

/** Combien de Fiches proposent les suggestions `@`. */
const mentionSuggestionCount = 8;

/** Ce qu'indexe une ligne de l'index : le nom d'une Fiche, un Alias, le titre d'une Note, un segment de texte. */
type IndexSource = 'name' | 'alias' | 'title' | 'text';

/** Les marques du surlignage, dans ce que rend FTS5 : des caractères qu'aucun texte tapé ne contient. */
const markOpen = '\u0002';
const markClose = '\u0003';

/**
 * La requête FTS5 d'une recherche : chaque mot cherché en préfixe, tous exigés ; `null`
 * s'il n'y a aucun mot. Les mots sont découpés comme le fait le tokenizer `unicode61`.
 */
function matchQuery(query: string): string | null {
	const words = query.normalize('NFC').match(/[\p{L}\p{N}\p{M}]+/gu);
	return words ? words.map((word) => `"${word}"*`).join(' ') : null;
}

/** Découpe un texte marqué par FTS5 en morceaux surlignés ou non. */
function highlighted(marked: string): Highlighted {
	const parts: Highlighted = [];
	for (const [i, piece] of marked.split(markOpen).entries()) {
		const [inside, after] = i === 0 ? ['', piece] : piece.split(markClose);
		if (inside) parts.push({ text: inside, match: true });
		if (after) parts.push({ text: after, match: false });
	}
	return parts;
}

/** Un texte sans rien de surligné. */
function plain(text: string): Highlighted {
	return [{ text, match: false }];
}

/**
 * L'extrait d'un segment, tel que FTS5 le rend (un paragraphe par ligne) : ramené au
 * paragraphe où le mot a été trouvé.
 */
function paragraphExcerpt(snippet: string): Highlighted {
	const paragraphs = snippet.split('\n');
	const found = paragraphs.find((paragraph) => paragraph.includes(markOpen)) ?? paragraphs[0];
	return highlighted(found.trim());
}

/** Combien de mots garde l'extrait d'ouverture d'une Note trouvée par son titre. */
const openingWords = 24;

/**
 * L'extrait d'une Note trouvée par son seul titre : le début de son premier paragraphe
 * hors passage, que voit quiconque voit la Note ; `null` s'il n'y en a pas.
 */
function openingExcerpt(found: { text: TextDocument; authorId: string; visibility: Visibility }): Highlighted | null {
	const [outsidePassages] = segmentsOf(found.text, found.authorId, found.visibility);
	const paragraph = outsidePassages.plainText.split('\n').find((line) => line.trim());
	if (!paragraph) return null;
	const words = paragraph.trim().split(/\s+/);
	return plain(words.length > openingWords ? `${words.slice(0, openingWords).join(' ')}…` : words.join(' '));
}

/** Les Alias tels qu'on les garde : sans espaces autour, sans vides ni doublons (casse ignorée). */
function cleanAliases(aliases: string[]) {
	const seen = new Set<string>();
	return aliases
		.map((alias) => alias.trim())
		.filter((alias) => {
			const key = caseFreeKey(alias);
			if (!alias || seen.has(key)) return false;
			seen.add(key);
			return true;
		});
}

/** L'ordre des noms : alphabétique en français, sans tenir compte de la casse ni des accents. */
const byName = new Intl.Collator('fr', { sensitivity: 'base', numeric: true });

/** Une borne telle qu'on la garde : ses quatre parties, rien d'autre. */
function keptBound({ year, month, day, approximate }: DatingBound): DatingBound {
	return { year, month, day, approximate: approximate === true };
}

/** Une Datation bien formée (`datingProblem`) telle qu'on la garde, sans rien d'autre que ses bornes. */
function keptDating(dating: Dating): Dating {
	return dating.form === 'period'
		? { form: 'period', start: keptBound(dating.start), end: keptBound(dating.end) }
		: { form: dating.form, start: keptBound(dating.start) };
}

/** Une Fiche telle qu'une liste la montre : sans rien de plus que son nom et son Type. */
function listedEntry({ id, name, kind }: ListedEntry): ListedEntry {
	return { id, name, kind };
}

/** Des Notes listées par date (celle de leur création), la plus récente d'abord. */
function byDate(notes: ListedNote[]): ListedNote[] {
	return notes
		.map(({ id, title, kind, createdAt }) => ({ id, title, kind, createdAt }))
		.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime() || a.id.localeCompare(b.id));
}

/** Les deux Visibilités sont les mêmes (Membres choisis dans n'importe quel ordre). */
function sameVisibility(a: Visibility, b: Visibility) {
	const members = (v: Visibility) => JSON.stringify([...v.memberIds].sort());
	return a.level === b.level && members(a) === members(b);
}

/** Une Version telle qu'on la lit : sa Visibilité réunie (niveau et Membres choisis). */
function withVisibility<R extends { visibility: Visibility['level']; chosenMemberIds: string[] }>(
	revision: R | undefined
) {
	return revision && { ...revision, visibility: { level: revision.visibility, memberIds: revision.chosenMemberIds } };
}

/** La clé d'une Visibilité, pour la comparer : les Membres choisis dans n'importe quel ordre. */
function visibilityKey(visibility: Visibility) {
	return canonicalJson({ level: visibility.level, memberIds: [...visibility.memberIds].sort() });
}

/**
 * Compare élément par élément (ADR 0002) quatre états d'un même élément, chacun donné par
 * la clé de chaque élément tel que le Membre le voit : la Version qu'il a ouverte, celle
 * d'après laquelle ce que d'autres ont fait compte (`over`), la Version courante, et son envoi.
 * Rend ce qu'il a modifié, les éléments en Conflit (modifiés aussi par d'autres), et ceux
 * qui ont changé depuis qu'il a ouvert.
 */
function compareElements<E extends string>(
	elements: readonly E[],
	{ opened, over, current, mine }: Record<'opened' | 'over' | 'current' | 'mine', Record<E, string>>
) {
	const modified = elements.filter((e) => mine[e] !== opened[e]);
	return {
		mine: new Set(modified),
		conflicts: modified.filter((e) => current[e] !== over[e]),
		changed: elements.filter((e) => current[e] !== opened[e])
	};
}

/**
 * La porte (ADR 0004) : seul module qui lit et écrit le contenu d'un Monde.
 * Chaque opération reçoit le compte connecté et ne rend que ce qu'il peut voir.
 * `illustrations` : le dossier où elle range les Illustrations, qu'elle seule lit et écrit.
 */
export function createWorldGateway(db: Db, illustrations: IllustrationFiles) {
	/** Les Mondes où le compte est Membre, sans être retiré (`also` restreint encore). */
	function worldsOf(account: Account, also?: SQL) {
		return db
			.select({
				id: world.id,
				name: world.name,
				isGameMaster: member.isGameMaster,
				color: sql<WorldColor>`coalesce(${member.color}, ${defaultWorldColor})`
			})
			.from(member)
			.innerJoin(world, eq(world.id, member.worldId))
			.where(and(eq(member.userId, account.id), isNull(member.removedAt), also));
	}

	function isGameMasterOf(account: Account, worldId: string) {
		return worldsOf(account, eq(world.id, worldId)).get()?.isGameMaster === true;
	}

	/**
	 * Vérifie un Nom de Membre pour ce Monde : non vide, et libre (casse ignorée, Membres
	 * retirés compris) sauf pour le Membre `self` qui le porte déjà.
	 */
	function checkMemberName(
		worldId: string,
		raw: string,
		self?: string
	): { name: string; nameKey: string } | { problem: MemberNameProblem } {
		const name = raw.trim();
		if (!name) return { problem: 'member-name-required' };
		const nameKey = caseFreeKey(name);
		const holder = db
			.select({ id: member.id })
			.from(member)
			.where(and(eq(member.worldId, worldId), eq(member.nameKey, nameKey)))
			.get();
		if (holder && holder.id !== self) return { problem: 'member-name-taken' };
		return { name, nameKey };
	}

	function worldOfInvite(inviteToken: string) {
		return db.select({ id: world.id, name: world.name }).from(world).where(eq(world.inviteToken, inviteToken)).get();
	}

	/** La ligne de Membre du compte dans ce Monde, retiré ou non. */
	function membershipOf(account: Account, worldId: string) {
		return db
			.select({ id: member.id, removedAt: member.removedAt })
			.from(member)
			.where(and(eq(member.worldId, worldId), eq(member.userId, account.id)))
			.get();
	}

	/** Le Membre actif (non retiré) du compte dans ce Monde ; `undefined` sinon. */
	function activeMemberOf(account: Account, worldId: string) {
		return db
			.select({ id: member.id, isGameMaster: member.isGameMaster })
			.from(member)
			.where(and(eq(member.worldId, worldId), eq(member.userId, account.id), isNull(member.removedAt)))
			.get();
	}

	/** Les Membres du Monde (`also` restreint), le MJ d'abord, puis par Nom de Membre. */
	function membersWhere(account: Account, worldId: string, also: SQL): WorldMember[] {
		return db
			.select({
				id: member.id,
				name: member.name,
				accountName: user.name,
				accountImage: user.image,
				isGameMaster: member.isGameMaster,
				userId: member.userId
			})
			.from(member)
			.innerJoin(user, eq(user.id, member.userId))
			.where(and(eq(member.worldId, worldId), also))
			.orderBy(desc(member.isGameMaster), asc(member.nameKey))
			.all()
			.map(({ userId, ...m }) => ({ ...m, isMe: userId === account.id }));
	}

	/** Le lecteur, pour la règle de Visibilité : le Membre actif du compte dans ce Monde. */
	function readerOf(account: Account, worldId: string): Reader | undefined {
		const found = activeMemberOf(account, worldId);
		return found && { memberId: found.id, isGameMaster: found.isGameMaster, removed: false };
	}

	/**
	 * Les Fiches du Monde dans leur Version courante, avec ce qu'il faut pour la règle de
	 * Visibilité ; sauf celles qui sont dans la Corbeille (`trashedEntries`).
	 */
	function currentEntries(worldId: string, also?: SQL) {
		return entriesWhere(worldId, and(isNull(entry.deletedAt), also));
	}

	/** Les Fiches du Monde qui sont dans la Corbeille (`also` restreint encore). */
	function trashedEntries(worldId: string, also?: SQL) {
		return entriesWhere(worldId, and(isNotNull(entry.deletedAt), also));
	}

	/** Les Fiches du Monde dans leur Version courante, dans la Corbeille ou non (`also` restreint). */
	function entriesWhere(worldId: string, also?: SQL) {
		return db
			.select({
				id: entry.id,
				authorId: entry.authorId,
				name: entryRevision.name,
				kind: { id: kind.id, name: kind.name },
				aliases: entryRevision.aliases,
				dating: entryRevision.dating,
				text: entryRevision.text,
				illustrationFile: entryRevision.illustrationFile,
				illustrationAddress: entryRevision.illustrationAddress,
				revisionId: entryRevision.id,
				visibilityLevel: entryRevision.visibility,
				chosenMemberIds: entryRevision.chosenMemberIds,
				deletedAt: entry.deletedAt,
				deletedById: entry.deletedById
			})
			.from(entry)
			.innerJoin(entryRevision, eq(entryRevision.id, entry.currentRevisionId))
			.innerJoin(kind, eq(kind.id, entryRevision.kindId))
			.where(and(eq(entry.worldId, worldId), also))
			.all()
			.map(({ visibilityLevel, chosenMemberIds, ...e }) => ({
				...e,
				visibility: { level: visibilityLevel, memberIds: chosenMemberIds }
			}));
	}

	type CurrentEntry = ReturnType<typeof currentEntries>[number];

	/** Les Fiches du Monde que le lecteur voit (`also` restreint encore). */
	function visibleEntries(reader: Reader, worldId: string, also?: SQL) {
		return currentEntries(worldId, also).filter((e) => canSee(reader, e));
	}

	/**
	 * Les faits de la Frise que le lecteur voit, triés par le début de leur Datation, puis à
	 * rang égal par leur place (l'ordre manuel), avec cette place, qui ne doit pas être rendue.
	 * Un fait sans place (la porte n'en laisse pas, mais la base pourrait en avoir) vient en
	 * dernier à son rang.
	 */
	function timelineFacts(reader: Reader, worldId: string) {
		const facts = visibleEntries(reader, worldId).flatMap(({ dating, ...e }) =>
			dating ? [{ ...listedEntry(e), dating }] : []
		);
		const places = new Map(
			db
				.select({ id: entry.id, place: entry.timelinePlace })
				.from(entry)
				.where(
					inArray(
						entry.id,
						facts.map((f) => f.id)
					)
				)
				.all()
				.map(({ id, place }) => [id, place])
		);
		// Deux faits sans place : Infinity - Infinity vaut NaN, d'où le `|| 0` (ordre stable).
		const order = (place: number | null) => place ?? Infinity;
		return facts
			.map((fact) => ({ fact, place: places.get(fact.id) ?? null }))
			.sort((a, b) => compareBounds(a.fact.dating.start, b.fact.dating.start) || order(a.place) - order(b.place) || 0);
	}

	/**
	 * Donne à la Fiche une place sur la Frise après toutes celles du Monde : elle reçoit un
	 * rang, et s'y range après les faits qui l'occupent déjà.
	 */
	function placeLastOnTimeline(tx: Tx, worldId: string, entryId: string): number {
		const { last } = tx
			.select({ last: sql<number | null>`max(${entry.timelinePlace})` })
			.from(entry)
			.where(eq(entry.worldId, worldId))
			.get()!;
		const place = (last ?? 0) + 1;
		tx.update(entry).set({ timelinePlace: place }).where(eq(entry.id, entryId)).run();
		return place;
	}

	/** La Fiche, si le lecteur la voit ; `undefined` si elle est invisible ou n'existe pas. */
	function visibleEntry(reader: Reader, worldId: string, entryId: string) {
		return visibleEntries(reader, worldId, eq(entry.id, entryId))[0];
	}

	/**
	 * La Visibilité telle qu'on la garde : un niveau connu, et pour `chosen_members` des
	 * Membres du Monde, sans l'Auteur (toujours inclus) ni doublons.
	 */
	function checkVisibility(worldId: string, authorId: string, input: Visibility): Visibility | null {
		if (!isVisibilityLevel(input.level)) return null;
		if (input.level !== 'chosen_members') return { level: input.level, memberIds: [] };
		const worldMemberIds = new Set(
			db
				.select({ id: member.id })
				.from(member)
				.where(eq(member.worldId, worldId))
				.all()
				.map((m) => m.id)
		);
		const memberIds = [...new Set(input.memberIds)].filter((id) => id !== authorId && worldMemberIds.has(id));
		return { level: input.level, memberIds };
	}

	/**
	 * La Visibilité envoyée pour un passage : un niveau restreint (lever la restriction,
	 * c'est retirer le passage), relatif à l'Auteur du passage.
	 */
	function checkPassageVisibility(worldId: string, { visibility }: SubmittedPassage, authorId: string) {
		if (visibility.level === 'world' || !isVisibilityLevel(visibility.level)) return null;
		const memberIds = Array.isArray(visibility.memberIds) ? visibility.memberIds.map(String) : [];
		return checkVisibility(worldId, authorId, { level: visibility.level, memberIds });
	}

	/**
	 * Les Mentions d'un texte envoyé, résolues pour `saver`. Une Mention vers une Fiche
	 * qu'il voit garde son lien et le nom figé qu'elle avait (le nom actuel pour une Mention
	 * nouvelle) : réenregistrer un texte ne fait pas connaître le nouveau nom d'une Fiche à
	 * qui ne la voit pas. Sinon, elle reprend la Fiche d'une Mention qu'il a reçue sans
	 * identifiant (même nom figé, dans l'ordre) : il ne peut ni la perdre en enregistrant, ni
	 * viser une Fiche qu'il ne voit pas. Faute de quoi, elle n'est qu'un nom, sans lien pour personne.
	 */
	function resolveSubmittedMentions(worldId: string, submitted: TextDocument, saver: Reader, stored: TextDocument) {
		const names = new Map(visibleEntries(saver, worldId).map((e) => [e.id, e.name]));
		/** Les noms figés des Mentions vers une Fiche qu'il voit, par Fiche. */
		const frozen = new Map<string, string[]>();
		/**
		 * Les Fiches des Mentions gardées, par nom figé : pour une Mention reçue sans
		 * identifiant, même si sa Fiche est devenue visible depuis qu'il a ouvert le texte.
		 */
		const unseen = new Map<string, string[]>();
		const push = (map: Map<string, string[]>, key: string, value: string) =>
			map.set(key, [...(map.get(key) ?? []), value]);
		for (const { id, label } of mentionsOf(filterText(stored, (passage) => canSee(saver, passage)))) {
			if (id && names.has(id)) push(frozen, id, label);
			if (id) push(unseen, label, id);
		}
		return mapMentions(submitted, ({ id, label }) => {
			if (id && names.has(id)) return { id, label: frozen.get(id)?.shift() ?? names.get(id)! };
			return { id: unseen.get(label)?.shift() ?? null, label };
		});
	}

	/**
	 * Vérifie le texte et la Visibilité envoyés pour une Fiche ou une Note d'Auteur
	 * `authorId` ; sans Visibilité envoyée, l'élément garde `visibility`. Le texte envoyé
	 * remplace `stored` tel que `saver` le voit : les passages qu'il ne voit pas sont
	 * réinjectés à leur place, sans que l'envoi puisse les toucher (ADR 0004).
	 */
	function checkTextAndVisibility(
		worldId: string,
		authorId: string,
		visibility: Visibility,
		input: { text: unknown; visibility?: Visibility },
		saver: Reader,
		stored: TextDocument = emptyText(),
		restoring?: Restoring
	): { text: TextDocument; visibility: Visibility } | { problem: 'invalid-text' | 'invalid-visibility' } {
		const normalized = normalizeText(input.text);
		if (!normalized) return { problem: 'invalid-text' };
		const submitted = resolveSubmittedMentions(worldId, normalized, saver, restoring?.text ?? stored);
		const formerPassages = new Map(restoring ? passagesOf(restoring.text).map((p) => [p.id, p.authorId]) : []);
		const merged = mergeSubmittedText(
			stored,
			submitted,
			(passage) => canSee(saver, passage) && !restoring?.untouched.has(passage.id),
			saver.memberId,
			(passage, passageAuthorId) => checkPassageVisibility(worldId, passage, passageAuthorId),
			(passageId) => formerPassages.get(passageId)
		);
		if ('problem' in merged) return { problem: 'invalid-text' };
		const checkedVisibility = checkVisibility(worldId, authorId, input.visibility ?? visibility);
		if (!checkedVisibility) return { problem: 'invalid-visibility' };
		return { text: merged.text, visibility: checkedVisibility };
	}

	/**
	 * Le texte de la nouvelle Version, et, si des passages sont plus larges que le texte, le
	 * texte resserré de la Version « resserrement » qui la suit.
	 */
	function revisionTexts(text: TextDocument, authorId: string, visibility: Visibility, nature: SavedNature) {
		const narrowed = narrowPassages(text, authorId, visibility);
		return narrowed
			? [
					{ nature, text },
					{ nature: 'narrowing' as const, text: narrowed }
				]
			: [{ nature, text }];
	}

	/** Remplace les segments courants d'une Fiche d'Auteur `authorId` par ceux de sa Version courante `current`. */
	function replaceEntrySegments(
		tx: Tx,
		worldId: string,
		entryId: string,
		authorId: string,
		current: { name: string; aliases: string[]; text: TextDocument; visibility: Visibility }
	) {
		const labels = [
			{ source: 'name' as const, body: current.name },
			...current.aliases.map((body) => ({ source: 'alias' as const, body }))
		];
		replaceSegments(tx, worldId, { entryId }, labels, current.text, authorId, current.visibility);
	}

	/** Comme `replaceEntrySegments`, pour une Note. */
	function replaceNoteSegments(
		tx: Tx,
		worldId: string,
		noteId: string,
		authorId: string,
		current: { title: string; text: TextDocument; visibility: Visibility }
	) {
		replaceSegments(
			tx,
			worldId,
			{ noteId },
			[{ source: 'title', body: current.title }],
			current.text,
			authorId,
			current.visibility
		);
	}

	/** Retire les segments courants d'une Fiche ou d'une Note, leurs Mentions et ses lignes de l'index de recherche. */
	function removeSegments(tx: Tx, owner: { entryId: string } | { noteId: string }) {
		const ofOwner = 'entryId' in owner ? eq(textSegment.entryId, owner.entryId) : eq(textSegment.noteId, owner.noteId);
		tx.delete(textMention)
			.where(inArray(textMention.segmentId, tx.select({ id: textSegment.id }).from(textSegment).where(ofOwner)))
			.run();
		tx.delete(textSegment).where(ofOwner).run();
		replaceIndexRows(tx, '', owner, []);
	}

	/**
	 * Remplace les segments courants d'une Fiche ou d'une Note par ceux de sa nouvelle
	 * Version courante, et ses lignes de l'index de recherche avec eux.
	 */
	function replaceSegments(
		tx: Tx,
		worldId: string,
		owner: { entryId: string } | { noteId: string },
		labels: { source: Exclude<IndexSource, 'text'>; body: string }[],
		text: TextDocument,
		authorId: string,
		visibility: Visibility
	) {
		const segments = segmentsOf(text, authorId, visibility).map((segment) => ({ ...segment, id: randomId() }));
		removeSegments(tx, owner);
		tx.insert(textSegment)
			.values(
				segments.map((segment) => ({
					id: segment.id,
					worldId,
					...owner,
					passageId: segment.passageId,
					authorId: segment.authorId,
					visibility: segment.visibility.level,
					chosenMemberIds: segment.visibility.memberIds,
					plainText: segment.plainText
				}))
			)
			.run();
		const mentions = segments.flatMap((segment) =>
			segment.mentions.map((m) => ({ id: randomId(), segmentId: segment.id, entryId: m.entryId, name: m.name }))
		);
		if (mentions.length) tx.insert(textMention).values(mentions).run();
		replaceIndexRows(tx, worldId, owner, [
			...labels.map(({ source, body }) => ({ source, body, authorId, visibility })),
			...segments.map((segment) => ({ source: 'text' as const, body: segment.plainText, ...segment }))
		]);
	}

	/**
	 * Remplace les lignes de l'index de recherche d'une Fiche ou d'une Note : une par
	 * libellé (nom, Alias, titre), avec la Visibilité de l'élément, et une par segment de
	 * texte non vide, avec celle du segment.
	 */
	function replaceIndexRows(
		tx: Tx,
		worldId: string,
		owner: { entryId: string } | { noteId: string },
		rows: { source: IndexSource; body: string; authorId: string; visibility: Visibility }[]
	) {
		const entryId = 'entryId' in owner ? owner.entryId : null;
		const noteId = 'noteId' in owner ? owner.noteId : null;
		tx.run(
			entryId
				? sql`DELETE FROM search_index WHERE entry_id = ${entryId}`
				: sql`DELETE FROM search_index WHERE note_id = ${noteId}`
		);
		for (const row of rows.filter((row) => row.body.trim())) {
			tx.run(sql`
				INSERT INTO search_index (body, world_id, entry_id, note_id, source, author_id, visibility, chosen_member_ids)
				VALUES (${row.body}, ${worldId}, ${entryId}, ${noteId}, ${row.source}, ${row.authorId},
					${row.visibility.level}, ${JSON.stringify(row.visibility.memberIds)})`);
		}
	}

	/**
	 * Les lignes de l'index du Monde qui contiennent tous les mots, les plus pertinentes
	 * d'abord (bm25), avec le libellé surligné ou l'extrait du segment trouvé.
	 */
	function matchingRows(worldId: string, match: string) {
		return db
			.all<{
				entryId: string | null;
				noteId: string | null;
				source: IndexSource;
				authorId: string;
				visibility: Visibility['level'];
				chosenMemberIds: string;
				marked: string;
			}>(
				sql`
				SELECT entry_id AS entryId, note_id AS noteId, source, author_id AS authorId,
					visibility, chosen_member_ids AS chosenMemberIds,
					CASE source
						WHEN 'text' THEN snippet(search_index, 0, ${markOpen}, ${markClose}, '…', 24)
						ELSE highlight(search_index, 0, ${markOpen}, ${markClose})
					END AS marked
				FROM search_index
				WHERE search_index MATCH ${`body : (${match})`} AND world_id = ${worldId}
				ORDER BY bm25(search_index)`
			)
			.map(({ visibility, chosenMemberIds, ...row }) => ({
				...row,
				visibility: { level: visibility, memberIds: JSON.parse(chosenMemberIds) as string[] }
			}));
	}

	/**
	 * Le texte tel que le lecteur le voit, et les passages qu'il y voit, nommés. Une Mention
	 * vers une Fiche qu'il voit porte son nom actuel ; vers une autre, elle n'est plus que
	 * son nom figé, sans identifiant.
	 */
	function shownText(reader: Reader, worldId: string, text: TextDocument) {
		const sees = (passage: Passage) => canSee(reader, passage);
		const names = new Map(visibleEntries(reader, worldId).map((e) => [e.id, e.name]));
		return {
			text: mapMentions(filterText(text, sees), ({ id, label }) =>
				id && names.has(id) ? { id, label: names.get(id)! } : { id: null, label }
			),
			passages: passagesOf(text)
				.filter(sees)
				.map(({ id, authorId, visibility }) => ({ id, ...shownVisibility(worldId, authorId, visibility) }))
		};
	}

	/**
	 * Vérifie ce qu'un Membre envoie pour une Fiche d'Auteur `authorId`, et le rend prêt à
	 * enregistrer ; sans Visibilité ni Datation envoyées, la Fiche garde `visibility` et `dating`.
	 * Une Fiche d'un Type qui n'est pas datable (`datableKind`) n'a jamais de Datation.
	 */
	function checkEntryInput(
		worldId: string,
		authorId: string,
		visibility: Visibility,
		dating: Dating | null,
		input: EntryInput,
		saver: Reader,
		stored?: TextDocument,
		restoring?: Restoring
	):
		| (Omit<EntryInput, 'text' | 'dating'> & { text: TextDocument; visibility: Visibility; dating: Dating | null })
		| { problem: EntryProblem | 'not-found' } {
		const name = input.name.trim();
		if (!name) return { problem: 'entry-name-required' };
		const kindFound = db
			.select({ id: kind.id, name: kind.name })
			.from(kind)
			.where(and(eq(kind.worldId, worldId), eq(kind.id, input.kindId)))
			.get();
		if (!kindFound) return { problem: 'kind-required' };
		// Hors des Types datables, rien de la Datation n'est gardé, ni même vérifié.
		const submittedDating = !datableKind(kindFound.name) ? null : input.dating === undefined ? dating : input.dating;
		const datingRefused = submittedDating && datingProblem(submittedDating);
		if (datingRefused) return { problem: datingRefused };
		const checked = checkTextAndVisibility(worldId, authorId, visibility, input, saver, stored, restoring);
		if ('problem' in checked) return checked;
		return {
			name,
			kindId: kindFound.id,
			aliases: cleanAliases(input.aliases),
			dating: submittedDating && keptDating(submittedDating),
			...checked
		};
	}

	type CheckedEntry = Exclude<ReturnType<typeof checkEntryInput>, { problem: unknown }>;
	type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];

	/**
	 * Fixe une nouvelle Version de la Fiche d'Auteur `entryAuthorId`, enregistrée par ce
	 * Membre, qui devient sa Version courante (suivie d'une Version « resserrement » si des
	 * passages étaient plus larges que le texte) ; ses segments courants suivent.
	 */
	function insertEntryRevision(
		tx: Tx,
		worldId: string,
		entryId: string,
		entryAuthorId: string,
		memberId: string,
		{ visibility, text, illustrationFile, ...checked }: CheckedEntry & { illustrationFile: string | null },
		previous?: CurrentEntry,
		nature: SavedNature = 'save'
	) {
		const illustrationAddress = nextIllustrationAddress(previous, illustrationFile, visibility);
		let id = '';
		let current = text;
		for (const revision of revisionTexts(text, entryAuthorId, visibility, nature)) {
			id = randomId();
			current = revision.text;
			tx.insert(entryRevision)
				.values({
					id,
					entryId,
					authorId: memberId,
					...checked,
					...revision,
					illustrationFile,
					illustrationAddress,
					visibility: visibility.level,
					chosenMemberIds: visibility.memberIds
				})
				.run();
		}
		tx.update(entry).set({ currentRevisionId: id }).where(eq(entry.id, entryId)).run();
		const { dating } = checked;
		if (dating && (!previous?.dating || compareBounds(previous.dating.start, dating.start) !== 0))
			placeLastOnTimeline(tx, worldId, entryId);
		replaceEntrySegments(tx, worldId, entryId, entryAuthorId, { ...checked, text: current, visibility });
		return id;
	}

	/**
	 * Fixe une nouvelle Version de la Fiche, enregistrée par ce Membre, qui ne change que
	 * son Illustration ; le reste est repris de la Version courante `found`.
	 */
	function saveIllustrationFile(saver: Reader, worldId: string, found: CurrentEntry, illustrationFile: string | null) {
		const { name, kind, aliases, dating, text, visibility } = found;
		return db.transaction((tx) =>
			insertEntryRevision(
				tx,
				worldId,
				found.id,
				found.authorId,
				saver.memberId,
				{
					name,
					kindId: kind.id,
					aliases,
					dating,
					text,
					visibility,
					illustrationFile
				},
				found
			)
		);
	}

	/**
	 * L'adresse de l'Illustration dans la Version qui suit `previous` : la même tant que ni
	 * le fichier ni la Visibilité ne changent, sinon une nouvelle, aléatoire, jamais reprise
	 * (pas même en revenant à une Visibilité d'avant).
	 */
	function nextIllustrationAddress(previous: CurrentEntry | undefined, file: string | null, visibility: Visibility) {
		if (!file) return null;
		const unchanged =
			previous?.illustrationAddress &&
			previous.illustrationFile === file &&
			sameVisibility(previous.visibility, visibility);
		return unchanged ? previous.illustrationAddress : randomId();
	}

	/** Une Version de la Fiche ; `undefined` si ce n'en est pas une. */
	function entryRevisionOf(entryId: string, revisionId: string) {
		return withVisibility(
			db
				.select()
				.from(entryRevision)
				.where(and(eq(entryRevision.id, revisionId), eq(entryRevision.entryId, entryId)))
				.get()
		);
	}

	/** Une Version de la Note ; `undefined` si ce n'en est pas une. */
	function noteRevisionOf(noteId: string, revisionId: string) {
		return withVisibility(
			db
				.select()
				.from(noteRevision)
				.where(and(eq(noteRevision.id, revisionId), eq(noteRevision.noteId, noteId)))
				.get()
		);
	}

	/** Une Version de la Relation ; `undefined` si ce n'en est pas une. */
	function relationRevisionOf(relationId: string, revisionId: string) {
		return withVisibility(
			db
				.select()
				.from(relationRevision)
				.where(and(eq(relationRevision.id, revisionId), eq(relationRevision.relationId, relationId)))
				.get()
		);
	}

	/** Les clés des éléments d'un état de Note, tels que le lecteur les voit. */
	function noteKeys(
		reader: Reader,
		n: { title: string; kindId: string; visibility: Visibility; text: TextDocument }
	): Record<NoteElement, string> {
		return { title: n.title, kind: n.kindId, visibility: visibilityKey(n.visibility), text: textKey(reader, n.text) };
	}

	/** Les clés des éléments d'un état de Relation. */
	function relationKeys(r: {
		label: string;
		inverseLabel: string | null;
		visibility: Visibility;
	}): Record<RelationElement, string> {
		return { label: r.label, inverseLabel: r.inverseLabel ?? '', visibility: visibilityKey(r.visibility) };
	}

	/**
	 * La Version ouverte et celle d'après laquelle compte ce que d'autres ont fait
	 * (`SavedFrom`), si ce sont des Versions de l'élément d'Auteur `authorId` que le
	 * Membre voyait ; `undefined` sinon, sans rien dire de plus.
	 */
	function startingRevisions<R extends { visibility: Visibility }>(
		saver: Reader,
		authorId: string,
		{ baseRevisionId, overRevisionId }: SavedFrom,
		revisionOf: (revisionId: string) => R | undefined
	) {
		const seen = (revision: R | undefined) => revision && canSee(saver, { authorId, visibility: revision.visibility });
		const opened = revisionOf(baseRevisionId);
		const over = overRevisionId ? revisionOf(overRevisionId) : opened;
		return seen(opened) && seen(over) ? { opened: opened!, over: over! } : undefined;
	}

	/** La clé d'un texte pour le Conflit : ce que le lecteur en voit. */
	function textKey(reader: Reader, text: TextDocument) {
		return canonicalJson(filterText(text, (passage) => canSee(reader, passage)));
	}

	/** Les clés des éléments d'un état de Fiche, tels que le lecteur les voit. */
	function entryKeys(
		reader: Reader,
		e: {
			name: string;
			kindId: string;
			dating: Dating | null;
			aliases: string[];
			illustrationFile: string | null;
			visibility: Visibility;
			text: TextDocument;
		}
	): Record<EntryElement, string> {
		return {
			name: e.name,
			kind: e.kindId,
			dating: e.dating ? canonicalJson(e.dating) : '',
			aliases: canonicalJson(e.aliases),
			illustration: e.illustrationFile ?? '',
			visibility: visibilityKey(e.visibility),
			text: textKey(reader, e.text)
		};
	}

	/**
	 * Les Membres du Monde tels qu'on les nomme, par Membre : retirés compris, leur Nom de
	 * Membre suivi de « (retiré) », partout où il reste affiché.
	 */
	function memberNames(worldId: string) {
		return new Map(
			db
				.select({ id: member.id, name: member.name, isGameMaster: member.isGameMaster, removedAt: member.removedAt })
				.from(member)
				.where(eq(member.worldId, worldId))
				.all()
				.map(({ removedAt, ...m }) => [m.id, { ...m, name: removedAt ? `${m.name} (retiré)` : m.name }])
		);
	}

	/**
	 * Ce que le lecteur voit des passages des textes successifs d'un élément (du plus
	 * ancien au plus récent) : un passage visible à l'époque **et** aujourd'hui, c'est-à-dire
	 * dans sa dernière Visibilité connue (celle du texte courant, ou, pour un passage
	 * retiré depuis, celle de la dernière Version qui le contenait).
	 */
	function seenThenAndNow(reader: Reader, texts: TextDocument[]) {
		const latest = new Map<string, Passage>();
		for (const text of texts) for (const p of passagesOf(text)) latest.set(p.id, p);
		return (p: Passage) => canSee(reader, p) && canSee(reader, latest.get(p.id) ?? p);
	}

	/**
	 * L'historique d'un élément, la Version la plus récente d'abord : chaque Version dont
	 * `keysOf` rend une vue (`null` : invisible pour le lecteur à l'époque), sauf celles
	 * qui ne diffèrent en rien, pour lui, de la précédente qu'il voit (sauf une suppression
	 * ou un retour de la Corbeille, qui comptent toujours).
	 */
	function historyOf<
		E extends string,
		R extends { id: string; authorId: string; createdAt: Date; nature: RevisionNature }
	>(
		worldId: string,
		elements: readonly E[],
		revisions: R[],
		keysOf: (revision: R) => Record<E, string> | null
	): (HistoryRevision<E> & { revision: R })[] {
		const names = memberNames(worldId);
		const listed: (HistoryRevision<E> & { revision: R })[] = [];
		let previous: Record<E, string> | null = null;
		for (const revision of revisions) {
			const keys = keysOf(revision);
			if (!keys) continue;
			const changed: E[] | null = previous ? elements.filter((e) => keys[e] !== previous![e]) : null;
			previous = keys;
			// Une suppression et un retour de la Corbeille ne changent rien, mais comptent toujours.
			const movedTrash = revision.nature === 'deletion' || revision.nature === 'recovery';
			if (changed && !changed.length && !movedTrash) continue;
			const { id, name } = names.get(revision.authorId)!;
			listed.push({
				revisionId: revision.id,
				savedBy: { id, name },
				createdAt: revision.createdAt,
				nature: revision.nature,
				changed,
				revision
			});
		}
		return listed.reverse();
	}

	/** La restauration d'un texte ancien, dont le lecteur voit les passages que `sees` laisse passer. */
	function restoringFrom(text: TextDocument, sees: (passage: Passage) => boolean): Restoring {
		return {
			text,
			untouched: new Set(
				passagesOf(text)
					.filter((p) => !sees(p))
					.map((p) => p.id)
			)
		};
	}

	/** Les Versions d'une Fiche, de la plus ancienne à la plus récente. */
	function entryRevisionsOf(entryId: string) {
		return db
			.select()
			.from(entryRevision)
			.where(eq(entryRevision.entryId, entryId))
			.orderBy(asc(entryRevision.createdAt), asc(sql`rowid`))
			.all()
			.map((r) => withVisibility(r)!);
	}

	/**
	 * L'historique d'une Fiche que le lecteur voit, tel qu'il le voit ; `undefined` s'il ne
	 * la voit pas. Chaque Version vient avec ce qu'il voit de ses passages.
	 */
	function entryHistory(reader: Reader, worldId: string, entryId: string) {
		const found = visibleEntry(reader, worldId, entryId);
		return found && textHistory(reader, worldId, found, entryElements, entryRevisionsOf(entryId), entryKeys);
	}

	/**
	 * L'historique d'une Fiche ou d'une Note `found` que le lecteur voit : chaque Version
	 * qu'il voyait à l'époque, son texte réduit aux passages qu'il voit à l'époque et
	 * aujourd'hui (`sees`), puis lue par `keysOf` élément par élément.
	 */
	function textHistory<
		F extends { authorId: string },
		E extends string,
		R extends {
			id: string;
			authorId: string;
			createdAt: Date;
			nature: RevisionNature;
			text: TextDocument;
			visibility: Visibility;
		}
	>(
		reader: Reader,
		worldId: string,
		found: F,
		elements: readonly E[],
		revisions: R[],
		keysOf: (reader: Reader, r: R) => Record<E, string>
	) {
		const sees = seenThenAndNow(
			reader,
			revisions.map((r) => r.text)
		);
		const versions = historyOf(worldId, elements, revisions, (r) =>
			canSee(reader, { authorId: found.authorId, visibility: r.visibility })
				? keysOf(reader, { ...r, text: filterText(r.text, sees) })
				: null
		);
		return { found, versions, sees };
	}

	/**
	 * Le texte de la version de l'autre, tel que le lecteur le voit, et ses différences par
	 * rapport à la Version qu'il avait ouverte (`opened`), vue de même, à l'époque et
	 * aujourd'hui : un passage qu'il ne voit plus n'y est pas, même comme retiré.
	 */
	function theirText(
		reader: Reader,
		worldId: string,
		opened: TextDocument,
		current: Visible & { text: TextDocument }
	): TheirText {
		const shown = shownText(reader, worldId, current.text);
		const hiddenNow = new Set(
			passagesOf(current.text)
				.filter((passage) => !canSee(reader, passage))
				.map((passage) => passage.id)
		);
		const openedNow = filterText(opened, (passage) => !hiddenNow.has(passage.id));
		return {
			...shown,
			textChanges: textChanges(shownText(reader, worldId, openedNow).text, shown.text),
			...shownVisibility(worldId, current.authorId, current.visibility)
		};
	}

	/** L'Auteur et la Visibilité d'un élément, tels que le lecteur les voit : par Nom de Membre. */
	function shownVisibility(worldId: string, authorId: string, visibility: Visibility) {
		const worldMembers = memberNames(worldId);
		const named = (memberId: string) => ({ id: memberId, name: worldMembers.get(memberId)!.name });
		return {
			author: worldMembers.get(authorId)!,
			visibility: {
				level: visibility.level,
				members: visibility.memberIds.map(named).sort((a, b) => byName.compare(a.name, b.name))
			}
		};
	}

	/**
	 * Les Notes du Monde dans leur Version courante, avec ce qu'il faut pour la règle de
	 * Visibilité ; sauf celles qui sont dans la Corbeille (`trashedNotes`).
	 */
	function currentNotes(worldId: string, also?: SQL) {
		return notesWhere(worldId, and(isNull(note.deletedAt), also));
	}

	/** Les Notes du Monde qui sont dans la Corbeille (`also` restreint encore). */
	function trashedNotes(worldId: string, also?: SQL) {
		return notesWhere(worldId, and(isNotNull(note.deletedAt), also));
	}

	/**
	 * Ajoute un Type à la fin d'une liste du Monde, celle des Fiches (`kind`) ou celle des
	 * Notes (`noteKind`) : un nom non vide, libre dans cette liste (casse ignorée).
	 */
	function addKindTo(
		list: typeof kind | typeof noteKind,
		account: Account,
		worldId: string,
		input: { name: string }
	): AddKindResult {
		if (!activeMemberOf(account, worldId)) return { problem: 'not-found' };
		const name = input.name.trim();
		if (!name) return { problem: 'kind-name-required' };
		const kinds = db
			.select({ name: list.name, position: list.position })
			.from(list)
			.where(eq(list.worldId, worldId))
			.all();
		if (kinds.some((k) => caseFreeKey(k.name) === caseFreeKey(name))) {
			return { problem: 'kind-name-taken' };
		}
		const kindId = randomId();
		const position = Math.max(-1, ...kinds.map((k) => k.position)) + 1;
		db.insert(list).values({ id: kindId, worldId, name, position }).run();
		return { kindId };
	}

	/** Les Types d'une liste du Monde, celle des Fiches (`kind`) ou celle des Notes (`noteKind`), dans l'ordre. */
	function kindsOf(list: typeof kind | typeof noteKind, worldId: string): Kind[] {
		return db
			.select({ id: list.id, name: list.name })
			.from(list)
			.where(eq(list.worldId, worldId))
			.orderBy(asc(list.position))
			.all();
	}

	/** Un Type d'une liste (`kind` ou `noteKind`) par son identifiant, qui existe. */
	function kindOf(list: typeof kind | typeof noteKind, kindId: string): Kind {
		return db.select({ id: list.id, name: list.name }).from(list).where(eq(list.id, kindId)).get()!;
	}

	/** Comme `entriesWhere`, pour les Notes. */
	function notesWhere(worldId: string, also?: SQL) {
		return db
			.select({
				id: note.id,
				authorId: note.authorId,
				createdAt: note.createdAt,
				title: noteRevision.title,
				kind: { id: noteKind.id, name: noteKind.name },
				text: noteRevision.text,
				revisionId: noteRevision.id,
				visibilityLevel: noteRevision.visibility,
				chosenMemberIds: noteRevision.chosenMemberIds,
				deletedAt: note.deletedAt,
				deletedById: note.deletedById
			})
			.from(note)
			.innerJoin(noteRevision, eq(noteRevision.id, note.currentRevisionId))
			.innerJoin(noteKind, eq(noteKind.id, noteRevision.kindId))
			.where(and(eq(note.worldId, worldId), also))
			.all()
			.map(({ visibilityLevel, chosenMemberIds, ...n }) => ({
				...n,
				visibility: { level: visibilityLevel, memberIds: chosenMemberIds }
			}));
	}

	type CurrentNote = ReturnType<typeof currentNotes>[number];

	/** Les Versions d'une Note, de la plus ancienne à la plus récente. */
	function noteRevisionsOf(noteId: string) {
		return db
			.select()
			.from(noteRevision)
			.where(eq(noteRevision.noteId, noteId))
			.orderBy(asc(noteRevision.createdAt), asc(sql`rowid`))
			.all()
			.map((r) => withVisibility(r)!);
	}

	/** Comme `entryHistory`, pour une Note. */
	function noteHistory(reader: Reader, worldId: string, noteId: string) {
		const found = visibleNote(reader, worldId, noteId);
		return found && textHistory(reader, worldId, found, noteElements, noteRevisionsOf(noteId), noteKeys);
	}

	/** Les Notes du Monde que le lecteur voit (`also` restreint encore). */
	function visibleNotes(reader: Reader, worldId: string, also?: SQL) {
		return currentNotes(worldId, also).filter((n) => canSee(reader, n));
	}

	/**
	 * Les Notes que le lecteur voit et qui mentionnent la Fiche dans un segment qu'il voit,
	 * chacune une fois, la plus récente d'abord.
	 */
	function notesMentioning(reader: Reader, worldId: string, entryId: string): ListedNote[] {
		const noteIds = new Set(
			db
				.selectDistinct({
					noteId: textSegment.noteId,
					authorId: textSegment.authorId,
					visibilityLevel: textSegment.visibility,
					chosenMemberIds: textSegment.chosenMemberIds
				})
				.from(textMention)
				.innerJoin(textSegment, eq(textSegment.id, textMention.segmentId))
				.where(and(eq(textMention.entryId, entryId), eq(textSegment.worldId, worldId), isNotNull(textSegment.noteId)))
				.all()
				.filter(({ authorId, visibilityLevel, chosenMemberIds }) =>
					canSee(reader, { authorId, visibility: { level: visibilityLevel, memberIds: chosenMemberIds } })
				)
				.map((s) => s.noteId!)
		);
		if (!noteIds.size) return [];
		return byDate(visibleNotes(reader, worldId, inArray(note.id, [...noteIds])));
	}

	/** La Note, si le lecteur la voit ; `undefined` si elle est invisible ou n'existe pas. */
	function visibleNote(reader: Reader, worldId: string, noteId: string) {
		return visibleNotes(reader, worldId, eq(note.id, noteId))[0];
	}

	/**
	 * Vérifie ce qu'un Membre envoie pour une Note d'Auteur `authorId`, et le rend prêt à
	 * enregistrer ; sans Visibilité envoyée, la Note garde `visibility`.
	 */
	function checkNoteInput(
		worldId: string,
		authorId: string,
		visibility: Visibility,
		input: NoteInput,
		saver: Reader,
		stored?: TextDocument,
		restoring?: Restoring
	):
		| { title: string; kindId: string; text: TextDocument; visibility: Visibility }
		| { problem: NoteProblem | 'not-found' } {
		const title = input.title.trim();
		if (!title) return { problem: 'note-title-required' };
		const kindFound = db
			.select({ id: noteKind.id })
			.from(noteKind)
			.where(and(eq(noteKind.worldId, worldId), eq(noteKind.id, input.kindId)))
			.get();
		if (!kindFound) return { problem: 'kind-required' };
		const checked = checkTextAndVisibility(worldId, authorId, visibility, input, saver, stored, restoring);
		if ('problem' in checked) return checked;
		return { title, kindId: kindFound.id, ...checked };
	}

	type CheckedNote = Exclude<ReturnType<typeof checkNoteInput>, { problem: unknown }>;

	/** Comme pour une Fiche : la nouvelle Version de la Note, un éventuel resserrement, ses segments. */
	function insertNoteRevision(
		tx: Tx,
		worldId: string,
		noteId: string,
		noteAuthorId: string,
		memberId: string,
		{ visibility, text, ...checked }: CheckedNote,
		nature: SavedNature = 'save'
	) {
		let id = '';
		let current = text;
		for (const revision of revisionTexts(text, noteAuthorId, visibility, nature)) {
			id = randomId();
			current = revision.text;
			tx.insert(noteRevision)
				.values({
					id,
					noteId,
					authorId: memberId,
					...checked,
					...revision,
					visibility: visibility.level,
					chosenMemberIds: visibility.memberIds
				})
				.run();
		}
		tx.update(note).set({ currentRevisionId: id }).where(eq(note.id, noteId)).run();
		replaceNoteSegments(tx, worldId, noteId, noteAuthorId, { title: checked.title, text: current, visibility });
		return id;
	}

	/**
	 * Les Relations du Monde dans leur Version courante, sauf celles supprimées pour elles-mêmes
	 * (`also` restreint encore). Celles d'une Fiche de la Corbeille en font partie : elles
	 * disparaissent avec elle (`visibleRelations`), et reviennent avec elle.
	 */
	function currentRelations(worldId: string, also?: SQL) {
		return relationsWhere(worldId, and(isNull(relation.deletedAt), also));
	}

	/** Les Relations du Monde supprimées pour elles-mêmes, qui sont dans la Corbeille. */
	function trashedRelations(worldId: string, also?: SQL) {
		return relationsWhere(worldId, and(isNotNull(relation.deletedAt), also));
	}

	/** Comme `entriesWhere`, pour les Relations. */
	function relationsWhere(worldId: string, also?: SQL) {
		return db
			.select({
				id: relation.id,
				authorId: relation.authorId,
				fromEntryId: relation.fromEntryId,
				toEntryId: relation.toEntryId,
				label: relationRevision.label,
				inverseLabel: relationRevision.inverseLabel,
				revisionId: relationRevision.id,
				visibilityLevel: relationRevision.visibility,
				chosenMemberIds: relationRevision.chosenMemberIds,
				deletedAt: relation.deletedAt,
				deletedById: relation.deletedById
			})
			.from(relation)
			.innerJoin(relationRevision, eq(relationRevision.id, relation.currentRevisionId))
			.where(and(eq(relation.worldId, worldId), also))
			.all()
			.map(({ visibilityLevel, chosenMemberIds, ...r }) => ({
				...r,
				visibility: { level: visibilityLevel, memberIds: chosenMemberIds }
			}));
	}

	/**
	 * Les Relations du Monde que le lecteur voit : la Relation elle-même et ses deux
	 * extrémités (`also` restreint encore). Chacune vient avec ses deux Fiches.
	 */
	function visibleRelations(reader: Reader, worldId: string, also?: SQL) {
		const relations = currentRelations(worldId, also).filter((r) => canSee(reader, r));
		if (!relations.length) return [];
		const ends = new Set(relations.flatMap((r) => [r.fromEntryId, r.toEntryId]));
		const entries = new Map(visibleEntries(reader, worldId, inArray(entry.id, [...ends])).map((e) => [e.id, e]));
		return relations.flatMap((r) => {
			const from = entries.get(r.fromEntryId);
			const to = entries.get(r.toEntryId);
			return from && to ? [{ ...r, from, to }] : [];
		});
	}

	type CurrentRelation = ReturnType<typeof visibleRelations>[number];

	/**
	 * La Fiche `ofEntry` (d'Auteur `authorId`) était-elle visible pour le lecteur au moment
	 * `at`, dans la Version alors courante ?
	 */
	function entryVisibleAt(reader: Reader, ofEntry: { id: string; authorId: string }, at: Date) {
		const then = entryRevisionsOf(ofEntry.id).findLast((r) => r.createdAt.getTime() <= at.getTime());
		return !!then && canSee(reader, { authorId: ofEntry.authorId, visibility: then.visibility });
	}

	/**
	 * Comme `entryHistory`, pour une Relation que le lecteur voit avec ses deux extrémités :
	 * une de ses Versions n'y figure que s'il voyait, à l'époque, la Relation et ses deux Fiches.
	 */
	function relationHistory(reader: Reader, worldId: string, relationId: string) {
		const found = visibleRelation(reader, worldId, relationId);
		if (!found) return undefined;
		const revisions = db
			.select()
			.from(relationRevision)
			.where(eq(relationRevision.relationId, relationId))
			.orderBy(asc(relationRevision.createdAt), asc(sql`rowid`))
			.all()
			.map((r) => withVisibility(r)!);
		const versions = historyOf(worldId, relationElements, revisions, (r) =>
			canSee(reader, { authorId: found.authorId, visibility: r.visibility }) &&
			entryVisibleAt(reader, found.from, r.createdAt) &&
			entryVisibleAt(reader, found.to, r.createdAt)
				? relationKeys(r)
				: null
		);
		return { found, versions };
	}

	/** La Relation, si le lecteur la voit avec ses deux extrémités ; `undefined` sinon. */
	function visibleRelation(reader: Reader, worldId: string, relationId: string) {
		return visibleRelations(reader, worldId, eq(relation.id, relationId))[0];
	}

	/** Les Relations d'une Fiche dans les deux sens, telles que le lecteur les voit. */
	function relationsOf(reader: Reader, worldId: string, entryId: string): EntryRelation[] {
		return visibleRelations(reader, worldId, or(eq(relation.fromEntryId, entryId), eq(relation.toEntryId, entryId)))
			.map((r) => {
				const outgoing = r.fromEntryId === entryId;
				return {
					id: r.id,
					label: outgoing ? r.label : (r.inverseLabel ?? r.label),
					reversed: !outgoing && r.inverseLabel === null,
					other: listedEntry(outgoing ? r.to : r.from),
					...shownVisibility(worldId, r.authorId, r.visibility)
				};
			})
			.sort((a, b) => byName.compare(a.other.name, b.other.name) || byName.compare(a.label, b.label));
	}

	/**
	 * Vérifie ce qu'un Membre envoie pour une Relation d'Auteur `authorId`, et le rend prêt
	 * à enregistrer ; sans Visibilité envoyée, la Relation garde `visibility`.
	 */
	function checkRelationInput(
		worldId: string,
		authorId: string,
		visibility: Visibility,
		input: RelationInput
	): { label: string; inverseLabel: string | null; visibility: Visibility } | { problem: RelationProblem } {
		const label = input.label.trim();
		if (!label) return { problem: 'relation-label-required' };
		const checkedVisibility = checkVisibility(worldId, authorId, input.visibility ?? visibility);
		if (!checkedVisibility) return { problem: 'invalid-visibility' };
		return { label, inverseLabel: input.inverseLabel?.trim() || null, visibility: checkedVisibility };
	}

	type CheckedRelation = Exclude<ReturnType<typeof checkRelationInput>, { problem: unknown }>;

	/** Fixe une nouvelle Version de la Relation, enregistrée par ce Membre, qui devient sa Version courante. */
	function insertRelationRevision(
		tx: Tx,
		relationId: string,
		memberId: string,
		{ visibility, ...checked }: CheckedRelation,
		nature: SavedNature = 'save'
	) {
		const id = randomId();
		tx.insert(relationRevision)
			.values({
				id,
				relationId,
				authorId: memberId,
				nature,
				...checked,
				visibility: visibility.level,
				chosenMemberIds: visibility.memberIds
			})
			.run();
		tx.update(relation).set({ currentRevisionId: id }).where(eq(relation.id, relationId)).run();
		return id;
	}

	/**
	 * Enregistre sur la Fiche `found`, que `saver` voit, ce qu'il envoie (`saveEntry`). Une
	 * restauration (`restoring`) envoie la Version restaurée, Illustration comprise.
	 */
	function saveEntryOver(
		saver: Reader,
		worldId: string,
		found: CurrentEntry,
		input: EntryInput & SavedFrom,
		restoring?: Restoring & { illustrationFile: string | null }
	): SaveEntryResult {
		const entryId = found.id;
		const from = startingRevisions(saver, found.authorId, input, (id) => entryRevisionOf(entryId, id));
		if (!from) return { problem: 'unknown-revision' };
		const { opened, over } = from;

		// L'envoi lu deux fois : sur la Version ouverte, pour savoir ce que le Membre a
		// modifié ; sur la Version courante, pour y réinjecter les passages qu'il ne voit pas.
		const mine = checkEntryInput(
			worldId,
			found.authorId,
			opened.visibility,
			opened.dating,
			input,
			saver,
			opened.text,
			restoring
		);
		if ('problem' in mine) return mine;
		const onCurrent = checkEntryInput(
			worldId,
			found.authorId,
			found.visibility,
			found.dating,
			input,
			saver,
			found.text,
			restoring
		);
		if ('problem' in onCurrent) return onCurrent;
		const illustrationFile = restoring ? restoring.illustrationFile : opened.illustrationFile;

		const current = { ...found, kindId: found.kind.id };
		const compared = compareElements(entryElements, {
			opened: entryKeys(saver, opened),
			over: entryKeys(saver, over),
			current: entryKeys(saver, current),
			mine: entryKeys(saver, { ...mine, illustrationFile })
		});
		if (compared.conflicts.length) {
			return {
				conflict: {
					revisionId: found.revisionId,
					elements: compared.conflicts,
					changed: compared.changed,
					theirs: {
						name: found.name,
						kind: found.kind,
						dating: found.dating,
						aliases: found.aliases,
						illustration: found.illustrationAddress,
						...theirText(saver, worldId, opened.text, found)
					}
				}
			};
		}

		const ours = (element: EntryElement) => compared.mine.has(element);
		const saved = {
			name: ours('name') ? mine.name : current.name,
			kindId: ours('kind') ? mine.kindId : current.kindId,
			dating: ours('dating') ? mine.dating : current.dating,
			aliases: ours('aliases') ? mine.aliases : current.aliases,
			text: ours('text') ? onCurrent.text : current.text,
			visibility: ours('visibility') ? mine.visibility : current.visibility,
			illustrationFile: ours('illustration') ? illustrationFile : current.illustrationFile
		};
		const staysVisible = canSee(saver, { authorId: found.authorId, visibility: saved.visibility });
		if (!staysVisible && !input.confirmSelfExclusion) return { problem: 'self-exclusion-unconfirmed' };
		const revisionId = db.transaction((tx) =>
			insertEntryRevision(
				tx,
				worldId,
				entryId,
				found.authorId,
				saver.memberId,
				saved,
				found,
				restoring ? 'restore' : 'save'
			)
		);
		return { entryId, revisionId };
	}

	/** Comme `saveEntryOver`, pour une Note : ce que `saver` envoie, ou la Version qu'il restaure. */
	function saveNoteOver(
		saver: Reader,
		worldId: string,
		found: CurrentNote,
		input: NoteInput & SavedFrom,
		restoring?: Restoring
	): SaveNoteResult {
		const noteId = found.id;
		const from = startingRevisions(saver, found.authorId, input, (id) => noteRevisionOf(noteId, id));
		if (!from) return { problem: 'unknown-revision' };
		const { opened, over } = from;

		const mine = checkNoteInput(worldId, found.authorId, opened.visibility, input, saver, opened.text, restoring);
		if ('problem' in mine) return mine;
		const onCurrent = checkNoteInput(worldId, found.authorId, found.visibility, input, saver, found.text, restoring);
		if ('problem' in onCurrent) return onCurrent;

		const current = { ...found, kindId: found.kind.id };
		const compared = compareElements(noteElements, {
			opened: noteKeys(saver, opened),
			over: noteKeys(saver, over),
			current: noteKeys(saver, current),
			mine: noteKeys(saver, mine)
		});
		if (compared.conflicts.length) {
			return {
				conflict: {
					revisionId: found.revisionId,
					elements: compared.conflicts,
					changed: compared.changed,
					theirs: { title: found.title, kind: found.kind, ...theirText(saver, worldId, opened.text, found) }
				}
			};
		}

		const ours = (element: NoteElement) => compared.mine.has(element);
		const saved = {
			title: ours('title') ? mine.title : found.title,
			kindId: ours('kind') ? mine.kindId : current.kindId,
			text: ours('text') ? onCurrent.text : found.text,
			visibility: ours('visibility') ? mine.visibility : found.visibility
		};
		const staysVisible = canSee(saver, { authorId: found.authorId, visibility: saved.visibility });
		if (!staysVisible && !input.confirmSelfExclusion) return { problem: 'self-exclusion-unconfirmed' };
		const revisionId = db.transaction((tx) =>
			insertNoteRevision(tx, worldId, noteId, found.authorId, saver.memberId, saved, restoring ? 'restore' : 'save')
		);
		return { noteId, revisionId };
	}

	/** Comme `saveEntryOver`, pour une Relation : ce que `saver` envoie, ou la Version qu'il restaure (`restoring`). */
	function saveRelationOver(
		saver: Reader,
		worldId: string,
		found: CurrentRelation,
		input: RelationInput & SavedFrom,
		nature: SavedNature = 'save'
	): SaveRelationResult {
		const relationId = found.id;
		const from = startingRevisions(saver, found.authorId, input, (id) => relationRevisionOf(relationId, id));
		if (!from) return { problem: 'unknown-revision' };
		const { opened, over } = from;
		const mine = checkRelationInput(worldId, found.authorId, opened.visibility, input);
		if ('problem' in mine) return mine;

		const compared = compareElements(relationElements, {
			opened: relationKeys(opened),
			over: relationKeys(over),
			current: relationKeys(found),
			mine: relationKeys(mine)
		});
		if (compared.conflicts.length) {
			return {
				conflict: {
					revisionId: found.revisionId,
					elements: compared.conflicts,
					changed: compared.changed,
					theirs: {
						label: found.label,
						inverseLabel: found.inverseLabel,
						...shownVisibility(worldId, found.authorId, found.visibility)
					}
				}
			};
		}

		const ours = (element: RelationElement) => compared.mine.has(element);
		const saved = {
			label: ours('label') ? mine.label : found.label,
			inverseLabel: ours('inverseLabel') ? mine.inverseLabel : found.inverseLabel,
			visibility: ours('visibility') ? mine.visibility : found.visibility
		};
		const staysVisible = canSee(saver, { authorId: found.authorId, visibility: saved.visibility });
		if (!staysVisible && !input.confirmSelfExclusion) return { problem: 'self-exclusion-unconfirmed' };
		const revisionId = db.transaction((tx) => insertRelationRevision(tx, relationId, saver.memberId, saved, nature));
		return { relationId, revisionId };
	}

	/**
	 * Fixe une Version de la Fiche qui reprend telle quelle sa Version courante, faite par ce
	 * Membre : une suppression ou un retour de la Corbeille. Rend la Version fixée.
	 */
	function repeatEntryRevision(tx: Tx, currentRevisionId: string, memberId: string, nature: TrashNature) {
		const {
			id: _,
			createdAt: __,
			...current
		} = tx.select().from(entryRevision).where(eq(entryRevision.id, currentRevisionId)).get()!;
		const repeated = { ...current, id: randomId(), authorId: memberId, nature };
		tx.insert(entryRevision).values(repeated).run();
		return repeated;
	}

	/** Comme `repeatEntryRevision`, pour une Note. */
	function repeatNoteRevision(tx: Tx, currentRevisionId: string, memberId: string, nature: TrashNature) {
		const {
			id: _,
			createdAt: __,
			...current
		} = tx.select().from(noteRevision).where(eq(noteRevision.id, currentRevisionId)).get()!;
		const repeated = { ...current, id: randomId(), authorId: memberId, nature };
		tx.insert(noteRevision).values(repeated).run();
		return repeated;
	}

	/** Comme `repeatEntryRevision`, pour une Relation. */
	function repeatRelationRevision(tx: Tx, currentRevisionId: string, memberId: string, nature: TrashNature) {
		const {
			id: _,
			createdAt: __,
			...current
		} = tx.select().from(relationRevision).where(eq(relationRevision.id, currentRevisionId)).get()!;
		const repeated = { ...current, id: randomId(), authorId: memberId, nature };
		tx.insert(relationRevision).values(repeated).run();
		return repeated;
	}

	/**
	 * Met dans la Corbeille (`deletion`) ou en sort (`recovery`) un élément `found` du Monde,
	 * par une Version qui reprend telle quelle sa Version courante, faite par ce Membre. Les
	 * segments d'une Fiche ou d'une Note, et ses lignes de l'index de recherche, partent avec
	 * elle et reviennent avec elle ; les Mentions d'autres textes qui la visent restent.
	 */
	function moveTrash(
		worldId: string,
		sort: TrashSort,
		found: { id: string; authorId: string; revisionId: string },
		memberId: string,
		nature: TrashNature
	) {
		const deleted =
			nature === 'deletion' ? { deletedAt: new Date(), deletedById: memberId } : { deletedAt: null, deletedById: null };
		db.transaction((tx) => {
			switch (sort) {
				case 'entry': {
					const revision = repeatEntryRevision(tx, found.revisionId, memberId, nature);
					tx.update(entry)
						.set({ currentRevisionId: revision.id, ...deleted })
						.where(eq(entry.id, found.id))
						.run();
					if (nature === 'recovery' && revision.dating) placeLastOnTimeline(tx, worldId, found.id);
					const owner = { entryId: found.id };
					if (nature === 'deletion') removeSegments(tx, owner);
					else replaceEntrySegments(tx, worldId, found.id, found.authorId, withVisibility(revision)!);
					break;
				}
				case 'note': {
					const revision = repeatNoteRevision(tx, found.revisionId, memberId, nature);
					tx.update(note)
						.set({ currentRevisionId: revision.id, ...deleted })
						.where(eq(note.id, found.id))
						.run();
					const owner = { noteId: found.id };
					if (nature === 'deletion') removeSegments(tx, owner);
					else replaceNoteSegments(tx, worldId, found.id, found.authorId, withVisibility(revision)!);
					break;
				}
				case 'relation': {
					const revision = repeatRelationRevision(tx, found.revisionId, memberId, nature);
					tx.update(relation)
						.set({ currentRevisionId: revision.id, ...deleted })
						.where(eq(relation.id, found.id))
						.run();
					break;
				}
			}
		});
	}

	/** Un élément de la Corbeille du Monde, avec qui l'a supprimé et quand ; `undefined` s'il n'y est pas. */
	function trashedItem(worldId: string, { sort, id }: TrashRef) {
		const found =
			sort === 'entry'
				? trashedEntries(worldId, eq(entry.id, id))[0]
				: sort === 'note'
					? trashedNotes(worldId, eq(note.id, id))[0]
					: trashedRelations(worldId, eq(relation.id, id))[0];
		return (
			found && {
				id: found.id,
				authorId: found.authorId,
				revisionId: found.revisionId,
				deletedAt: found.deletedAt!,
				deletedById: found.deletedById!
			}
		);
	}

	/**
	 * Les Fiches de la Corbeille que la Relation attend pour se restaurer : ses extrémités
	 * qui y sont encore. Vide pour une Fiche ou une Note.
	 */
	function waitingFor(worldId: string, { sort, id }: TrashRef): ListedEntry[] {
		if (sort !== 'relation') return [];
		const found = trashedRelations(worldId, eq(relation.id, id))[0];
		if (!found) return [];
		return trashedEntries(worldId, inArray(entry.id, [found.fromEntryId, found.toEntryId]))
			.map(listedEntry)
			.sort((a, b) => byName.compare(a.name, b.name));
	}

	/**
	 * Sort un élément de la Corbeille, au nom de ce Membre ; une Relation dont une extrémité y
	 * est encore attend d'abord cette Fiche (`entry-in-trash`).
	 */
	function recover(
		worldId: string,
		ref: TrashRef,
		found: { id: string; authorId: string; revisionId: string },
		memberId: string
	) {
		if (waitingFor(worldId, ref).length) return { problem: 'entry-in-trash' as const };
		moveTrash(worldId, ref.sort, found, memberId, 'recovery');
		return { ok: true as const };
	}

	/** Le lecteur, s'il est MJ du Monde ; `undefined` sinon. La Corbeille n'est qu'à lui. */
	function gameMasterReader(account: Account, worldId: string) {
		const reader = readerOf(account, worldId);
		return reader?.isGameMaster ? reader : undefined;
	}

	/** Qui a supprimé l'élément, et quand, par Nom de Membre. */
	function deletionOf(
		names: ReturnType<typeof memberNames>,
		found: { deletedAt: Date | null; deletedById: string | null }
	): Deletion {
		const { id, name } = names.get(found.deletedById!)!;
		return { deletedBy: { id, name }, deletedAt: found.deletedAt! };
	}

	return {
		/**
		 * La Corbeille du Monde, pour son MJ seulement (`null` pour tout autre) : les Fiches,
		 * Notes et Relations supprimées, la suppression la plus récente d'abord, éventuellement
		 * d'une seule sorte. Les Relations d'une Fiche supprimée n'y sont pas à part : elles
		 * reviendront avec elle.
		 */
		listTrash(account: Account, worldId: string, filter: { sort?: TrashSort } = {}): TrashedItem[] | null {
			if (!gameMasterReader(account, worldId)) return null;
			const names = memberNames(worldId);
			const wanted = (sort: TrashSort) => !filter.sort || filter.sort === sort;
			const listedEntries = new Map(entriesWhere(worldId).map((e) => [e.id, listedEntry(e)]));
			const items: TrashedItem[] = [
				...(wanted('entry') ? trashedEntries(worldId) : []).map((e): TrashedItem => ({
					sort: 'entry',
					id: e.id,
					name: e.name,
					kind: e.kind,
					...deletionOf(names, e)
				})),
				...(wanted('note') ? trashedNotes(worldId) : []).map((n): TrashedItem => ({
					sort: 'note',
					id: n.id,
					title: n.title,
					kind: n.kind,
					...deletionOf(names, n)
				})),
				...(wanted('relation') ? trashedRelations(worldId) : []).map((r): TrashedItem => ({
					sort: 'relation',
					id: r.id,
					from: listedEntries.get(r.fromEntryId)!,
					to: listedEntries.get(r.toEntryId)!,
					label: r.label,
					inverseLabel: r.inverseLabel,
					...shownVisibility(worldId, r.authorId, r.visibility),
					waitingFor: waitingFor(worldId, { sort: 'relation', id: r.id }),
					...deletionOf(names, r)
				}))
			];
			return items.sort((a, b) => b.deletedAt.getTime() - a.deletedAt.getTime() || a.id.localeCompare(b.id));
		},

		/** Ouvre une Fiche de la Corbeille en lecture seule, pour le MJ ; `null` (introuvable) sinon. */
		openTrashedEntry(account: Account, worldId: string, entryId: string): TrashedEntry | null {
			const reader = gameMasterReader(account, worldId);
			const found = reader && trashedEntries(worldId, eq(entry.id, entryId))[0];
			if (!reader || !found) return null;
			const { id, name, kind, aliases, text, authorId, visibility } = found;
			return {
				id,
				name,
				kind,
				aliases,
				...shownText(reader, worldId, text),
				...shownVisibility(worldId, authorId, visibility),
				...deletionOf(memberNames(worldId), found)
			};
		},

		/** Ouvre une Note de la Corbeille en lecture seule, pour le MJ ; `null` (introuvable) sinon. */
		openTrashedNote(account: Account, worldId: string, noteId: string): TrashedNote | null {
			const reader = gameMasterReader(account, worldId);
			const found = reader && trashedNotes(worldId, eq(note.id, noteId))[0];
			if (!reader || !found) return null;
			const { id, title, kind, createdAt, text, authorId, visibility } = found;
			return {
				id,
				title,
				kind,
				createdAt,
				...shownText(reader, worldId, text),
				...shownVisibility(worldId, authorId, visibility),
				...deletionOf(memberNames(worldId), found)
			};
		},

		/**
		 * Restaure un élément de la Corbeille (MJ seulement) : il revient intact, à la même
		 * adresse, avec la même Visibilité et tout son historique, par une Version « retour de
		 * la Corbeille ». Une Fiche revient avec ses Relations (sauf celles supprimées pour
		 * elles-mêmes), et ses Mentions redeviennent des liens. Une Relation dont une extrémité
		 * est encore dans la Corbeille attend cette Fiche (`entry-in-trash`).
		 */
		restoreFromTrash(account: Account, worldId: string, ref: TrashRef): RecoverResult {
			const reader = gameMasterReader(account, worldId);
			const found = reader && trashedItem(worldId, ref);
			if (!reader || !found) return { problem: 'not-found' };
			return recover(worldId, ref, found, reader.memberId);
		},

		/**
		 * Annule une suppression, pendant quelques secondes (`undoDelay`), pour le Membre qui
		 * l'a faite : l'élément revient intact, avec une Version « retour de la Corbeille ».
		 * Passé ce délai, seul le MJ le restaure (`too-late`) ; pour tout autre Membre, il est
		 * introuvable.
		 */
		undoDeletion(account: Account, worldId: string, ref: TrashRef): UndoDeletionResult {
			const undoer = readerOf(account, worldId);
			const found = undoer && trashedItem(worldId, ref);
			if (!undoer || !found || found.deletedById !== undoer.memberId) return { problem: 'not-found' };
			if (Date.now() - found.deletedAt.getTime() > undoDelay) return { problem: 'too-late' };
			return recover(worldId, ref, found, undoer.memberId);
		},

		/**
		 * Supprime une Fiche que le Membre voit (suppression douce) : elle va dans la Corbeille,
		 * avec une Version « suppression » qui garde sa dernière Visibilité connue. Ses Relations
		 * partent avec elle, sans entrer à part dans la Corbeille ; ses Mentions ne sont plus que
		 * des noms, sans lien.
		 */
		deleteEntry(account: Account, worldId: string, entryId: string): DeleteResult {
			const deleter = readerOf(account, worldId);
			const found = deleter && visibleEntry(deleter, worldId, entryId);
			if (!deleter || !found) return { problem: 'not-found' };
			moveTrash(worldId, 'entry', found, deleter.memberId, 'deletion');
			return { ok: true };
		},

		/** Supprime une Note que le Membre voit, comme une Fiche (`deleteEntry`). */
		deleteNote(account: Account, worldId: string, noteId: string): DeleteResult {
			const deleter = readerOf(account, worldId);
			const found = deleter && visibleNote(deleter, worldId, noteId);
			if (!deleter || !found) return { problem: 'not-found' };
			moveTrash(worldId, 'note', found, deleter.memberId, 'deletion');
			return { ok: true };
		},

		/** Écrit une Note dans le Monde, avec sa première Version ; la personne en est l'Auteur. */
		createNote(account: Account, worldId: string, input: NoteInput): CreateNoteResult {
			const author = readerOf(account, worldId);
			if (!author) return { problem: 'not-found' };
			const checked = checkNoteInput(worldId, author.memberId, defaultVisibility, input, author);
			if ('problem' in checked) return checked;
			const noteId = randomId();
			// Comme pour une Fiche : la Note d'abord, avec une Version courante provisoire.
			const revisionId = db.transaction((tx) => {
				tx.insert(note)
					.values({ id: noteId, worldId, authorId: author.memberId, currentRevisionId: '', createdAt: new Date() })
					.run();
				return insertNoteRevision(tx, worldId, noteId, author.memberId, author.memberId, checked);
			});
			return { noteId, revisionId };
		},

		/**
		 * Enregistre une Note (tout Membre peut modifier toute Note qu'il voit, façon wiki) :
		 * crée une nouvelle Version complète, qui devient la Version courante. Le Conflit se
		 * repère comme pour une Fiche (`saveEntry`), sur le titre, le Type, la Visibilité et le texte.
		 */
		saveNote(account: Account, worldId: string, noteId: string, input: NoteInput & SavedFrom): SaveNoteResult {
			const saver = readerOf(account, worldId);
			if (!saver) return { problem: 'not-found' };
			const found = visibleNote(saver, worldId, noteId);
			if (!found) return { problem: 'not-found' };
			return saveNoteOver(saver, worldId, found, input);
		},

		/** L'historique d'une Note, comme celui d'une Fiche (`listEntryHistory`). */
		listNoteHistory(account: Account, worldId: string, noteId: string): HistoryRevision<NoteElement>[] | null {
			const reader = readerOf(account, worldId);
			const history = reader && noteHistory(reader, worldId, noteId);
			return history ? history.versions.map(({ revision: _, ...version }) => version) : null;
		},

		/** Ouvre une Version d'une Note en lecture seule, comme pour une Fiche (`openEntryRevision`). */
		openNoteRevision(account: Account, worldId: string, noteId: string, revisionId: string): OpenedNoteRevision | null {
			const reader = readerOf(account, worldId);
			const history = reader && noteHistory(reader, worldId, noteId);
			const index = history ? history.versions.findIndex((v) => v.revisionId === revisionId) : -1;
			if (!reader || !history || index < 0) return null;
			const { revision, ...version } = history.versions[index];
			return {
				...version,
				latest: index === 0,
				latestRevisionId: history.versions[0].revisionId,
				title: revision.title,
				kind: kindOf(noteKind, revision.kindId),
				...shownText(reader, worldId, filterText(revision.text, history.sees)),
				...shownVisibility(worldId, history.found.authorId, revision.visibility)
			};
		},

		/** Restaure une Version d'une Note, comme pour une Fiche (`restoreEntryRevision`). */
		restoreNoteRevision(account: Account, worldId: string, noteId: string, input: RestoreInput): SaveNoteResult {
			const saver = readerOf(account, worldId);
			const history = saver && noteHistory(saver, worldId, noteId);
			if (!saver || !history) return { problem: 'not-found' };
			const revision = history.versions.find((v) => v.revisionId === input.revisionId)?.revision;
			if (!revision) return { problem: 'unknown-revision' };
			const { title, kindId, visibility } = revision;
			return saveNoteOver(
				saver,
				worldId,
				history.found,
				{ ...input, title, kindId, visibility, text: filterText(revision.text, history.sees) },
				restoringFrom(revision.text, history.sees)
			);
		},

		/** Ouvre une Note du Monde dans sa Version courante ; `null` (introuvable) sinon. */
		openNote(account: Account, worldId: string, noteId: string): OpenedNote | null {
			const reader = readerOf(account, worldId);
			if (!reader) return null;
			const found = visibleNote(reader, worldId, noteId);
			if (!found) return null;
			const { id, title, kind, text, createdAt, revisionId, authorId, visibility } = found;
			return {
				id,
				title,
				kind,
				...shownText(reader, worldId, text),
				createdAt,
				revisionId,
				...shownVisibility(worldId, authorId, visibility)
			};
		},

		/**
		 * Les Notes du Monde que le lecteur voit, par date (celle de leur création), la plus
		 * récente d'abord, éventuellement d'un seul Type ; `null` pour qui n'est pas Membre du Monde.
		 */
		listNotes(account: Account, worldId: string, filter: { kindId?: string } = {}): ListedNote[] | null {
			const reader = readerOf(account, worldId);
			if (!reader) return null;
			return byDate(visibleNotes(reader, worldId, filter.kindId ? eq(noteKind.id, filter.kindId) : undefined));
		},

		/**
		 * Les compteurs de la liste des Notes : combien le lecteur en voit en tout et par Type
		 * (un Type sans Note visible n'y figure pas) ; `null` pour qui n'est pas Membre.
		 */
		countNotes(account: Account, worldId: string): NoteCounts | null {
			const reader = readerOf(account, worldId);
			if (!reader) return null;
			const notes = visibleNotes(reader, worldId);
			const byKind: Record<string, number> = {};
			for (const n of notes) byKind[n.kind.id] = (byKind[n.kind.id] ?? 0) + 1;
			return { total: notes.length, byKind };
		},

		/** Crée une Fiche dans le Monde, avec sa première Version ; la personne en est l'Auteur. */
		createEntry(account: Account, worldId: string, input: EntryInput): CreateEntryResult {
			const author = readerOf(account, worldId);
			if (!author) return { problem: 'not-found' };
			const checked = checkEntryInput(worldId, author.memberId, defaultVisibility, null, input, author);
			if ('problem' in checked) return checked;
			const entryId = randomId();
			// La Fiche et sa première Version se citent l'une l'autre : la clé étrangère de la
			// Version exige la Fiche d'abord, avec une Version courante provisoire.
			const revisionId = db.transaction((tx) => {
				tx.insert(entry).values({ id: entryId, worldId, authorId: author.memberId, currentRevisionId: '' }).run();
				return insertEntryRevision(tx, worldId, entryId, author.memberId, author.memberId, {
					...checked,
					illustrationFile: null
				});
			});
			return { entryId, revisionId };
		},

		/**
		 * Enregistre une Fiche (tout Membre peut modifier toute Fiche, façon wiki) : crée une
		 * nouvelle Version complète, qui devient la Version courante.
		 *
		 * Chaque élément compte à part (ADR 0002) : ce que le Membre n'a pas modifié depuis la
		 * Version de départ garde sa valeur courante, et ce qu'il a modifié prend la sienne.
		 * Si quelqu'un a aussi modifié, depuis, un élément qu'il a modifié, c'est un Conflit et
		 * rien n'est écrit. Le texte ne compte que pour ce que le Membre en voit.
		 */
		saveEntry(account: Account, worldId: string, entryId: string, input: EntryInput & SavedFrom): SaveEntryResult {
			const saver = readerOf(account, worldId);
			if (!saver) return { problem: 'not-found' };
			const found = visibleEntry(saver, worldId, entryId);
			if (!found) return { problem: 'not-found' };
			return saveEntryOver(saver, worldId, found, input);
		},

		/**
		 * Donne à une Fiche que le Membre voit une Illustration (ou la remplace) : l'image
		 * envoyée est réduite, rangée sous un nom aléatoire, et une nouvelle Version de la Fiche
		 * la cite. L'ancienne Illustration reste sur le disque, citée par les Versions d'avant.
		 */
		async setIllustration(
			account: Account,
			worldId: string,
			entryId: string,
			upload: Uint8Array
		): Promise<SetIllustrationResult> {
			// « Introuvable » d'abord : une image refusée ne doit rien dire d'une Fiche invisible.
			const before = readerOf(account, worldId);
			if (!before || !visibleEntry(before, worldId, entryId)) return { problem: 'not-found' };
			const reduced = await reduceIllustration(upload);
			// Pendant la réduction, la Fiche a pu changer : on la relit.
			const saver = readerOf(account, worldId);
			const found = saver && visibleEntry(saver, worldId, entryId);
			if (!saver || !found) return { problem: 'not-found' };
			if (!reduced) return { problem: 'invalid-illustration' };
			const illustrationFile = randomId();
			illustrations.write(illustrationFile, reduced);
			return { entryId, revisionId: saveIllustrationFile(saver, worldId, found, illustrationFile) };
		},

		/** Retire l'Illustration d'une Fiche que le Membre voit, par une nouvelle Version qui n'en cite plus. */
		removeIllustration(account: Account, worldId: string, entryId: string): SetIllustrationResult {
			const saver = readerOf(account, worldId);
			const found = saver && visibleEntry(saver, worldId, entryId);
			if (!saver || !found) return { problem: 'not-found' };
			return { entryId, revisionId: saveIllustrationFile(saver, worldId, found, null) };
		},

		/**
		 * Le fichier WebP de l'Illustration d'une Fiche que le lecteur voit, à son adresse
		 * actuelle ; `null` (introuvable) pour une Fiche invisible ou inexistante, une Fiche
		 * sans Illustration et une adresse périmée, sans distinction.
		 */
		openIllustration(
			account: Account,
			worldId: string,
			entryId: string,
			address: string
		): Uint8Array<ArrayBuffer> | null {
			const reader = readerOf(account, worldId);
			const found = reader && visibleEntry(reader, worldId, entryId);
			if (!found?.illustrationFile || found.illustrationAddress !== address) return null;
			return illustrations.read(found.illustrationFile);
		},

		/** Ouvre une Fiche du Monde dans sa Version courante ; `null` (introuvable) sinon. */
		openEntry(account: Account, worldId: string, entryId: string): OpenedEntry | null {
			const reader = readerOf(account, worldId);
			if (!reader) return null;
			const found = visibleEntry(reader, worldId, entryId);
			if (!found) return null;
			const { id, name, kind, dating, aliases, text, illustrationAddress, revisionId, authorId, visibility } = found;
			return {
				id,
				name,
				kind,
				dating,
				aliases,
				...shownText(reader, worldId, text),
				illustration: illustrationAddress,
				revisionId,
				...shownVisibility(worldId, authorId, visibility),
				mentionedIn: notesMentioning(reader, worldId, id),
				relations: relationsOf(reader, worldId, id)
			};
		},

		/**
		 * L'historique d'une Fiche, la Version la plus récente d'abord : qui, quand, et les
		 * éléments changés, tels que le lecteur les voit (à l'époque et aujourd'hui). Une
		 * Version sans différence visible pour lui n'y figure pas. `null` (introuvable) sinon.
		 */
		listEntryHistory(account: Account, worldId: string, entryId: string): HistoryRevision<EntryElement>[] | null {
			const reader = readerOf(account, worldId);
			const history = reader && entryHistory(reader, worldId, entryId);
			return history ? history.versions.map(({ revision: _, ...version }) => version) : null;
		},

		/**
		 * Ouvre une Version d'une Fiche en lecture seule, telle que le lecteur la voit : une
		 * Version de son historique seulement (`listEntryHistory`) ; `null` (introuvable) sinon.
		 */
		openEntryRevision(
			account: Account,
			worldId: string,
			entryId: string,
			revisionId: string
		): OpenedEntryRevision | null {
			const reader = readerOf(account, worldId);
			const history = reader && entryHistory(reader, worldId, entryId);
			const index = history ? history.versions.findIndex((v) => v.revisionId === revisionId) : -1;
			if (!reader || !history || index < 0) return null;
			const { revision, ...version } = history.versions[index];
			return {
				...version,
				latest: index === 0,
				latestRevisionId: history.versions[0].revisionId,
				name: revision.name,
				kind: kindOf(kind, revision.kindId),
				dating: revision.dating,
				aliases: revision.aliases,
				...shownText(reader, worldId, filterText(revision.text, history.sees)),
				hasIllustration: revision.illustrationFile !== null,
				...shownVisibility(worldId, history.found.authorId, revision.visibility)
			};
		},

		/**
		 * Le fichier WebP de l'Illustration d'une Version de l'historique du lecteur
		 * (`openEntryRevision`) ; `null` (introuvable) pour une Version hors de son historique
		 * ou sans Illustration, sans distinction.
		 */
		openRevisionIllustration(
			account: Account,
			worldId: string,
			entryId: string,
			revisionId: string
		): Uint8Array<ArrayBuffer> | null {
			const reader = readerOf(account, worldId);
			const history = reader && entryHistory(reader, worldId, entryId);
			const file = history?.versions.find((v) => v.revisionId === revisionId)?.revision.illustrationFile;
			return file ? illustrations.read(file) : null;
		},

		/**
		 * Restaure une Version de l'historique du lecteur, en entier : la réenregistre telle
		 * qu'il la voit (Illustration et Visibilités comprises), en une nouvelle Version
		 * « restauration ». Les passages qu'il ne voit pas aujourd'hui restent dans leur état
		 * actuel. Le Conflit se repère comme pour un enregistrement (`saveEntry`), depuis
		 * `baseRevisionId`. Une Version hors de son historique donne `unknown-revision`.
		 */
		restoreEntryRevision(account: Account, worldId: string, entryId: string, input: RestoreInput): SaveEntryResult {
			const saver = readerOf(account, worldId);
			const history = saver && entryHistory(saver, worldId, entryId);
			if (!saver || !history) return { problem: 'not-found' };
			const revision = history.versions.find((v) => v.revisionId === input.revisionId)?.revision;
			if (!revision) return { problem: 'unknown-revision' };
			const { name, kindId, dating, aliases, visibility } = revision;
			return saveEntryOver(
				saver,
				worldId,
				history.found,
				{ ...input, name, kindId, dating, aliases, visibility, text: filterText(revision.text, history.sees) },
				{ ...restoringFrom(revision.text, history.sees), illustrationFile: revision.illustrationFile }
			);
		},

		/**
		 * Relie deux Fiches que le Membre voit par une Relation orientée, avec sa première
		 * Version ; il en est l'Auteur. Elle est enregistrée tout de suite, à part des Fiches.
		 */
		createRelation(account: Account, worldId: string, input: NewRelationInput): CreateRelationResult {
			const author = readerOf(account, worldId);
			if (!author) return { problem: 'not-found' };
			if (!visibleEntry(author, worldId, input.fromEntryId) || !visibleEntry(author, worldId, input.toEntryId)) {
				return { problem: 'not-found' };
			}
			if (input.fromEntryId === input.toEntryId) return { problem: 'relation-same-entry' };
			const checked = checkRelationInput(worldId, author.memberId, defaultVisibility, input);
			if ('problem' in checked) return checked;
			const relationId = randomId();
			// Comme pour une Fiche : la Relation d'abord, avec une Version courante provisoire.
			const revisionId = db.transaction((tx) => {
				tx.insert(relation)
					.values({
						id: relationId,
						worldId,
						authorId: author.memberId,
						fromEntryId: input.fromEntryId,
						toEntryId: input.toEntryId,
						currentRevisionId: ''
					})
					.run();
				return insertRelationRevision(tx, relationId, author.memberId, checked);
			});
			return { relationId, revisionId };
		},

		/**
		 * Enregistre une Relation que le Membre voit avec ses deux extrémités (façon wiki) :
		 * ses libellés et sa Visibilité, en une nouvelle Version qui devient la Version courante.
		 * Le Conflit se repère comme pour une Fiche (`saveEntry`), sur chaque libellé et la Visibilité.
		 */
		saveRelation(
			account: Account,
			worldId: string,
			relationId: string,
			input: RelationInput & SavedFrom
		): SaveRelationResult {
			const saver = readerOf(account, worldId);
			if (!saver) return { problem: 'not-found' };
			const found = visibleRelation(saver, worldId, relationId);
			if (!found) return { problem: 'not-found' };
			return saveRelationOver(saver, worldId, found, input);
		},

		/**
		 * Supprime une Relation que le Membre voit avec ses deux extrémités, pour elle-même,
		 * comme une Fiche (`deleteEntry`) : elle va dans la Corbeille, à part de ses Fiches.
		 */
		deleteRelation(account: Account, worldId: string, relationId: string): DeleteResult {
			const deleter = readerOf(account, worldId);
			const found = deleter && visibleRelation(deleter, worldId, relationId);
			if (!deleter || !found) return { problem: 'not-found' };
			moveTrash(worldId, 'relation', found, deleter.memberId, 'deletion');
			return { ok: true };
		},

		/**
		 * L'historique d'une Relation, comme celui d'une Fiche (`listEntryHistory`), chaque
		 * Version avec son contenu ; `null` (introuvable) si le lecteur ne voit pas la Relation
		 * avec ses deux extrémités.
		 */
		listRelationHistory(account: Account, worldId: string, relationId: string): RelationHistoryRevision[] | null {
			const reader = readerOf(account, worldId);
			const history = reader && relationHistory(reader, worldId, relationId);
			if (!history) return null;
			return history.versions.map(({ revision, ...version }, index) => ({
				...version,
				latest: index === 0,
				label: revision.label,
				inverseLabel: revision.inverseLabel,
				...shownVisibility(worldId, history.found.authorId, revision.visibility)
			}));
		},

		/** Restaure une Version d'une Relation, comme pour une Fiche (`restoreEntryRevision`). */
		restoreRelationRevision(
			account: Account,
			worldId: string,
			relationId: string,
			input: RestoreInput
		): SaveRelationResult {
			const saver = readerOf(account, worldId);
			const history = saver && relationHistory(saver, worldId, relationId);
			if (!saver || !history) return { problem: 'not-found' };
			const revision = history.versions.find((v) => v.revisionId === input.revisionId)?.revision;
			if (!revision) return { problem: 'unknown-revision' };
			const { label, inverseLabel, visibility } = revision;
			return saveRelationOver(saver, worldId, history.found, { ...input, label, inverseLabel, visibility }, 'restore');
		},

		/** Ouvre une Relation pour la modifier, dans sa Version courante ; `null` (introuvable) sinon. */
		openRelation(account: Account, worldId: string, relationId: string): OpenedRelation | null {
			const reader = readerOf(account, worldId);
			if (!reader) return null;
			const found = visibleRelation(reader, worldId, relationId);
			if (!found) return null;
			return {
				id: found.id,
				from: listedEntry(found.from),
				to: listedEntry(found.to),
				label: found.label,
				inverseLabel: found.inverseLabel,
				revisionId: found.revisionId,
				...shownVisibility(worldId, found.authorId, found.visibility)
			};
		},

		/**
		 * Les Fiches du Monde, triées par nom (sans tenir compte de la casse ni des accents),
		 * éventuellement d'un seul Type ; `null` pour qui n'est pas Membre du Monde.
		 */
		listEntries(account: Account, worldId: string, filter: { kindId?: string } = {}): ListedEntry[] | null {
			const reader = readerOf(account, worldId);
			if (!reader) return null;
			return visibleEntries(reader, worldId, filter.kindId ? eq(kind.id, filter.kindId) : undefined)
				.map(listedEntry)
				.sort((a, b) => byName.compare(a.name, b.name));
		},

		/**
		 * La Frise : les Fiches datées que le lecteur voit, hors Corbeille, de la plus ancienne
		 * à la plus récente, rangées par le début de leur Datation (`compareBounds`) ; à rang
		 * égal, par l'ordre manuel, sinon dans l'ordre où elles ont reçu ce rang. `null` pour
		 * qui n'est pas Membre.
		 */
		timeline(account: Account, worldId: string): TimelineFact[] | null {
			const reader = readerOf(account, worldId);
			if (!reader) return null;
			return timelineFacts(reader, worldId).map(({ fact }) => fact);
		},

		/**
		 * L'ordre manuel : monte (`up`) ou descend (`down`) le fait `entryId` d'un cran parmi
		 * les faits de même rang que le lecteur voit, en échangeant sa place avec celle de son
		 * voisin visible. Les faits qu'il ne voit pas gardent leur place ; aucune Version n'est
		 * créée. Refusé, sans dire pourquoi, si le fait n'est pas sur sa Frise ou si ce voisin
		 * manque ; `null` pour qui n'est pas Membre.
		 */
		moveOnTimeline(
			account: Account,
			worldId: string,
			entryId: string,
			direction: TimelineDirection
		): { ok: true } | { problem: 'refused' } | null {
			const reader = readerOf(account, worldId);
			if (!reader) return null;
			return db.transaction((tx) => {
				const facts = timelineFacts(reader, worldId);
				const at = facts.findIndex(({ fact }) => fact.id === entryId);
				const moved = facts[at];
				const neighbour = at < 0 ? undefined : facts[direction === 'up' ? at - 1 : at + 1];
				if (!moved || !neighbour || compareBounds(moved.fact.dating.start, neighbour.fact.dating.start) !== 0)
					return { problem: 'refused' as const };
				// Un fait sans place en reçoit une d'abord, dans l'ordre affiché, avant l'échange.
				const [upper, lower] = direction === 'up' ? [neighbour, moved] : [moved, neighbour];
				const upperPlace = upper.place ?? placeLastOnTimeline(tx, worldId, upper.fact.id);
				const lowerPlace = lower.place ?? placeLastOnTimeline(tx, worldId, lower.fact.id);
				tx.update(entry).set({ timelinePlace: lowerPlace }).where(eq(entry.id, upper.fact.id)).run();
				tx.update(entry).set({ timelinePlace: upperPlace }).where(eq(entry.id, lower.fact.id)).run();
				return { ok: true as const };
			});
		},

		/**
		 * Les Fiches `entryIds` que le lecteur voit, chacune une fois, dans l'ordre demandé, avec
		 * leur nom et leur Type actuels : les Fiches vues récemment, gardées par le navigateur.
		 * Une Fiche inexistante, d'un autre Monde, dans la Corbeille ou invisible est omise sans
		 * rien en dire ; `null` pour qui n'est pas Membre du Monde.
		 */
		findEntries(account: Account, worldId: string, entryIds: string[]): ListedEntry[] | null {
			const reader = readerOf(account, worldId);
			if (!reader) return null;
			const wanted = [...new Set(entryIds)];
			if (!wanted.length) return [];
			const found = new Map(
				visibleEntries(reader, worldId, inArray(entry.id, wanted)).map((e) => [e.id, listedEntry(e)])
			);
			return wanted.flatMap((id) => found.get(id) ?? []);
		},

		/**
		 * Les compteurs de la liste des Fiches : combien le lecteur en voit en tout et par
		 * Type (un Type sans Fiche visible n'y figure pas) ; `null` pour qui n'est pas Membre.
		 */
		countEntries(account: Account, worldId: string): EntryCounts | null {
			const reader = readerOf(account, worldId);
			if (!reader) return null;
			const entries = visibleEntries(reader, worldId);
			const byKind: Record<string, number> = {};
			for (const e of entries) byKind[e.kind.id] = (byKind[e.kind.id] ?? 0) + 1;
			return { total: entries.length, byKind };
		},

		/**
		 * Cherche dans le Monde ce que le lecteur voit : noms, Alias et textes des Fiches,
		 * titres et textes des Notes. Chaque mot est cherché en préfixe, sans tenir compte
		 * des majuscules ni des accents, et tous sont exigés dans un même nom, Alias, titre
		 * ou segment de texte. Les Fiches viennent d'abord (trouvées par le nom, puis par un
		 * Alias, puis par le texte, par pertinence dans chaque niveau), puis les Notes par
		 * pertinence. Une ligne de l'index ne compte que si le lecteur voit à la fois
		 * l'élément et le segment : un mot d'un passage qu'il ne voit pas ne fait rien
		 * remonter. `null` pour qui n'est pas Membre du Monde.
		 */
		search(account: Account, worldId: string, query: string, options: { limit?: number } = {}): SearchResults | null {
			const reader = readerOf(account, worldId);
			if (!reader) return null;
			const nothing: SearchResults = { total: 0, hits: [] };
			const match = matchQuery(query);
			if (!match) return nothing;
			const rows = matchingRows(worldId, match).filter((row) => canSee(reader, row));
			if (!rows.length) return nothing;

			const entries = new Map(visibleEntries(reader, worldId).map((e) => [e.id, e]));
			const notes = new Map(visibleNotes(reader, worldId).map((n) => [n.id, n]));
			const tiers: IndexSource[] = ['name', 'alias', 'text'];

			// Les lignes viennent par pertinence : la première d'un niveau en est la meilleure.
			const entryHits = new Map<string, { tier: number; order: number; hit: SearchHit }>();
			const noteHits = new Map<string, { order: number; title: string | null; excerpt: string | null }>();
			for (const [order, row] of rows.entries()) {
				if (row.entryId) {
					const listed = entries.get(row.entryId);
					if (!listed) continue;
					const tier = tiers.indexOf(row.source);
					if ((entryHits.get(row.entryId)?.tier ?? Infinity) <= tier) continue;
					entryHits.set(row.entryId, {
						tier,
						order,
						hit: {
							type: 'entry',
							id: listed.id,
							name: row.source === 'name' ? highlighted(row.marked) : plain(listed.name),
							kind: listed.kind,
							found:
								row.source === 'alias'
									? { alias: highlighted(row.marked) }
									: row.source === 'text'
										? { excerpt: paragraphExcerpt(row.marked) }
										: null
						}
					});
				} else if (row.noteId && notes.has(row.noteId)) {
					const noteHit = noteHits.get(row.noteId) ?? { order, title: null, excerpt: null };
					if (row.source === 'title') noteHit.title ??= row.marked;
					else noteHit.excerpt ??= row.marked;
					noteHits.set(row.noteId, noteHit);
				}
			}

			const hits: SearchHit[] = [
				...[...entryHits.values()].sort((a, b) => a.tier - b.tier || a.order - b.order).map((e) => e.hit),
				...[...noteHits.entries()]
					.sort(([, a], [, b]) => a.order - b.order)
					.map(([noteId, { title, excerpt }]): SearchHit => {
						const listed = notes.get(noteId)!;
						return {
							type: 'note',
							id: listed.id,
							title: title ? highlighted(title) : plain(listed.title),
							kind: listed.kind,
							createdAt: listed.createdAt,
							excerpt: excerpt ? paragraphExcerpt(excerpt) : openingExcerpt(listed)
						};
					})
			];
			return { total: hits.length, hits: options.limit === undefined ? hits : hits.slice(0, options.limit) };
		},

		/**
		 * Les Fiches à proposer pour une Mention `@` : celles que le lecteur voit, trouvées
		 * par leur nom ou un Alias avec la correspondance de la recherche (chaque mot en
		 * préfixe, sans casse ni accents, tous exigés). Celles trouvées par le nom d'abord,
		 * puis par un Alias, par pertinence dans chaque niveau. `null` pour qui n'est pas Membre.
		 */
		suggestMentions(account: Account, worldId: string, query: string): MentionSuggestion[] | null {
			const reader = readerOf(account, worldId);
			if (!reader) return null;
			const match = matchQuery(query);
			if (!match) return [];
			const rows = matchingRows(worldId, match).filter(
				(row) => (row.source === 'name' || row.source === 'alias') && canSee(reader, row)
			);
			if (!rows.length) return [];
			const entries = new Map(visibleEntries(reader, worldId).map((e) => [e.id, e]));
			const found = new Map<string, { tier: number; order: number; suggestion: MentionSuggestion }>();
			for (const [order, row] of rows.entries()) {
				const listed = row.entryId ? entries.get(row.entryId) : undefined;
				const tier = row.source === 'name' ? 0 : 1;
				if (!listed || (found.get(listed.id)?.tier ?? Infinity) <= tier) continue;
				const alias =
					row.source === 'alias'
						? highlighted(row.marked)
								.map((part) => part.text)
								.join('')
						: null;
				found.set(listed.id, {
					tier,
					order,
					suggestion: { id: listed.id, name: listed.name, kind: listed.kind, alias }
				});
			}
			return [...found.values()]
				.sort((a, b) => a.tier - b.tier || a.order - b.order)
				.slice(0, mentionSuggestionCount)
				.map((f) => f.suggestion);
		},

		/**
		 * Les Fiches qu'un `@Nom` écrit en texte simple (la correction sur téléphone) peut
		 * viser : celles que le lecteur voit, hors Corbeille ; `null` pour qui n'est pas
		 * Membre du Monde.
		 */
		mentionTargets(account: Account, worldId: string): MentionTarget[] | null {
			const reader = readerOf(account, worldId);
			if (!reader) return null;
			return visibleEntries(reader, worldId)
				.map(({ id, name, aliases }) => ({ id, name, aliases }))
				.sort((a, b) => byName.compare(a.name, b.name));
		},

		/** Ajoute un Type de Fiche à la fin de la liste du Monde ; tout Membre le peut. */
		addKind(account: Account, worldId: string, input: { name: string }): AddKindResult {
			return addKindTo(kind, account, worldId, input);
		},

		/** Ajoute un Type de Note à la fin de la liste des Types de Note du Monde, comme `addKind`. */
		addNoteKind(account: Account, worldId: string, input: { name: string }): AddKindResult {
			return addKindTo(noteKind, account, worldId, input);
		},

		/** Crée un Monde, dont la personne devient Membre et MJ. */
		createWorld(account: Account, input: { name: string; memberName: string }): CreateWorldResult {
			const name = input.name.trim();
			if (!name) return { problem: 'world-name-required' };
			const worldId = randomId();
			const checked = checkMemberName(worldId, input.memberName);
			if ('problem' in checked) return checked;
			db.transaction((tx) => {
				tx.insert(world).values({ id: worldId, name, inviteToken: randomId(), createdBy: account.id }).run();
				tx.insert(member)
					.values({ id: randomId(), worldId, userId: account.id, ...checked, isGameMaster: true })
					.run();
				tx.insert(kind)
					.values(startingKinds.map((name, position) => ({ id: randomId(), worldId, name, position })))
					.run();
				tx.insert(noteKind)
					.values(startingNoteKinds.map((name, position) => ({ id: randomId(), worldId, name, position })))
					.run();
			});
			return { id: worldId };
		},

		/** Les Mondes dont la personne est Membre (non retiré). */
		listMyWorlds(account: Account): WorldSummary[] {
			return worldsOf(account).orderBy(asc(world.name)).all();
		},

		/** Ouvre un Monde dont la personne est Membre ; `null` (introuvable) sinon. */
		openWorld(account: Account, worldId: string): OpenedWorld | null {
			const found = worldsOf(account, eq(world.id, worldId)).get();
			if (!found) return null;
			const settings = db.select().from(world).where(eq(world.id, worldId)).get()!;
			return {
				...found,
				kinds: kindsOf(kind, worldId),
				noteKinds: kindsOf(noteKind, worldId),
				myMemberId: activeMemberOf(account, worldId)!.id,
				eraLabels: { positive: settings.eraLabelPositive, negative: settings.eraLabelNegative },
				currentDate:
					settings.currentYear === null
						? null
						: {
								year: settings.currentYear,
								month: settings.currentMonth,
								day: settings.currentDay,
								approximate: false
							}
			};
		},

		/**
		 * Le MJ règle les libellés d'ère et la Date en cours du Monde (`null` l'efface).
		 * Un réglage du Monde, sans Version ; la Date en cours se vérifie comme une Datation.
		 */
		setTimelineSettings(account: Account, worldId: string, input: TimelineSettingsInput): SetTimelineSettingsResult {
			if (!isGameMasterOf(account, worldId)) return { problem: 'not-found' };
			const date = input.currentDate && {
				year: input.currentDate.year,
				month: input.currentDate.month,
				day: input.currentDate.day,
				approximate: false
			};
			const problem = date && datingProblem({ form: 'instant', start: date });
			if (problem) return { problem };
			const label = (typed: string) => typed.trim() || null;
			db.update(world)
				.set({
					eraLabelPositive: label(input.eraLabels.positive),
					eraLabelNegative: label(input.eraLabels.negative),
					currentYear: date?.year ?? null,
					currentMonth: date?.month ?? null,
					currentDay: date?.day ?? null
				})
				.where(eq(world.id, worldId))
				.run();
			return { ok: true };
		},

		/** Le MJ efface la Date en cours du Monde, sans toucher aux libellés d'ère. */
		clearCurrentDate(account: Account, worldId: string): { ok: true } | { problem: 'not-found' } {
			if (!isGameMasterOf(account, worldId)) return { problem: 'not-found' };
			db.update(world)
				.set({ currentYear: null, currentMonth: null, currentDay: null })
				.where(eq(world.id, worldId))
				.run();
			return { ok: true };
		},

		/** Le jeton de l'Invitation du Monde, pour son MJ seulement ; `null` pour tout autre. */
		viewInvite(account: Account, worldId: string): string | null {
			if (!isGameMasterOf(account, worldId)) return null;
			const found = db.select({ inviteToken: world.inviteToken }).from(world).where(eq(world.id, worldId)).get();
			return found?.inviteToken ?? null;
		},

		/** Remplace l'Invitation par un nouveau jeton (MJ seulement) ; l'ancien cesse de fonctionner. */
		replaceInvite(account: Account, worldId: string): string | null {
			if (!isGameMasterOf(account, worldId)) return null;
			const inviteToken = randomId();
			db.update(world).set({ inviteToken }).where(eq(world.id, worldId)).run();
			return inviteToken;
		},

		/**
		 * L'Invitation mène à un Monde : de quoi ouvrir un compte à qui n'en a pas encore.
		 * Rien n'est dit du Monde.
		 */
		isValidInvite(inviteToken: string): boolean {
			return !!worldOfInvite(inviteToken);
		},

		/**
		 * Le Monde où mène une Invitation ; `null` si elle n'est pas (ou plus) valide.
		 * Pour un Membre retiré, elle est invalide comme un lien inconnu.
		 */
		openInvite(account: Account, inviteToken: string): InvitedWorld | null {
			const invited = worldOfInvite(inviteToken);
			if (!invited) return null;
			const membership = membershipOf(account, invited.id);
			if (membership?.removedAt) return null;
			return { worldId: invited.id, worldName: invited.name, alreadyMember: !!membership };
		},

		/**
		 * Fait entrer la personne dans le Monde de l'Invitation sous le Nom de Membre choisi,
		 * sans validation. Un Membre déjà présent y arrive simplement ; pour un Membre
		 * retiré, l'Invitation est invalide.
		 */
		joinByInvite(account: Account, inviteToken: string, input: { memberName: string }): JoinByInviteResult {
			const invited = worldOfInvite(inviteToken);
			if (!invited) return { problem: 'invalid-invite' };
			const membership = membershipOf(account, invited.id);
			if (membership?.removedAt) return { problem: 'invalid-invite' };
			if (membership) return { worldId: invited.id };
			const checked = checkMemberName(invited.id, input.memberName);
			if ('problem' in checked) return checked;
			db.insert(member)
				.values({ id: randomId(), worldId: invited.id, userId: account.id, ...checked })
				.run();
			return { worldId: invited.id };
		},

		/** Change le Nom de Membre de la personne dans ce Monde. */
		renameMember(account: Account, worldId: string, input: { memberName: string }): RenameMemberResult {
			const membership = membershipOf(account, worldId);
			if (!membership || membership.removedAt) return { problem: 'not-found' };
			const checked = checkMemberName(worldId, input.memberName, membership.id);
			if ('problem' in checked) return checked;
			db.update(member).set(checked).where(eq(member.id, membership.id)).run();
			return { ok: true };
		},

		/** Choisit la Couleur du Monde pour la personne seule ; les autres Membres gardent la leur. */
		chooseWorldColor(account: Account, worldId: string, color: string): ChooseWorldColorResult {
			const membership = membershipOf(account, worldId);
			if (!membership || membership.removedAt) return { problem: 'not-found' };
			if (!isWorldColor(color)) return { problem: 'unknown-color' };
			db.update(member).set({ color }).where(eq(member.id, membership.id)).run();
			return { ok: true };
		},

		/**
		 * Le MJ retire un Membre : il n'a plus aucun accès au Monde, mais il reste dans la
		 * base, Auteur de ce qu'il a créé, son Nom de Membre réservé. Le MJ ne se retire pas lui-même.
		 */
		removeMember(account: Account, worldId: string, memberId: string): RemoveMemberResult {
			if (!isGameMasterOf(account, worldId)) return { problem: 'not-found' };
			const found = db
				.select({ id: member.id, isGameMaster: member.isGameMaster })
				.from(member)
				.where(and(eq(member.worldId, worldId), eq(member.id, memberId), isNull(member.removedAt)))
				.get();
			if (!found) return { problem: 'not-found' };
			if (found.isGameMaster) return { problem: 'cannot-remove-game-master' };
			db.update(member).set({ removedAt: new Date() }).where(eq(member.id, found.id)).run();
			return { ok: true };
		},

		/**
		 * Le MJ réintègre un Membre retiré : même identité, même Nom de Membre, et il
		 * retrouve exactement ce qu'il voyait.
		 */
		reinstateMember(account: Account, worldId: string, memberId: string): ReinstateMemberResult {
			if (!isGameMasterOf(account, worldId)) return { problem: 'not-found' };
			const reinstated = db
				.update(member)
				.set({ removedAt: null })
				.where(and(eq(member.worldId, worldId), eq(member.id, memberId), isNotNull(member.removedAt)))
				.run();
			return reinstated.changes ? { ok: true } : { problem: 'not-found' };
		},

		/** Les Membres du Monde (non retirés), le MJ d'abord ; `null` pour qui n'en est pas Membre. */
		listMembers(account: Account, worldId: string): WorldMember[] | null {
			if (!worldsOf(account, eq(world.id, worldId)).get()) return null;
			return membersWhere(account, worldId, isNull(member.removedAt));
		},

		/** Les Membres retirés du Monde, pour son MJ seulement ; `null` pour tout autre. */
		listRemovedMembers(account: Account, worldId: string): WorldMember[] | null {
			if (!isGameMasterOf(account, worldId)) return null;
			return membersWhere(account, worldId, isNotNull(member.removedAt));
		}
	};
}
