import { sql } from 'drizzle-orm';
import { index, integer, sqliteTable, text, unique, uniqueIndex } from 'drizzle-orm/sqlite-core';
import type { Dating } from '../../dating.ts';
import type { TextDocument } from '../../text/document.ts';
import type { VisibilityLevel } from '../../visibility.ts';
import type { WorldColor } from '../../world-colors.ts';
import { user } from './auth.schema.ts';

const createdAt = () =>
	integer('created_at', { mode: 'timestamp_ms' })
		.notNull()
		.default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`);

export const world = sqliteTable('world', {
	id: text('id').primaryKey(),
	name: text('name').notNull(),
	/** Le jeton de l'Invitation actuelle ; le remplacer rend l'ancien lien invalide. */
	inviteToken: text('invite_token').notNull().unique(),
	createdBy: text('created_by')
		.notNull()
		.references(() => user.id),
	createdAt: createdAt(),
	/** Le libellé d'ère des années ≥ 0 (« ap. C. »), réglé par le MJ ; `null` : sans libellé. */
	eraLabelPositive: text('era_label_positive'),
	/** Le libellé d'ère des années < 0 (« av. C. »), réglé par le MJ ; `null` : « -120 ». */
	eraLabelNegative: text('era_label_negative'),
	/** La Date en cours du Monde, réglée par le MJ : son année (`null` : pas de Date en cours), son mois et son jour facultatifs. */
	currentYear: integer('current_year'),
	currentMonth: integer('current_month'),
	currentDay: integer('current_day')
});

export const member = sqliteTable(
	'member',
	{
		id: text('id').primaryKey(),
		worldId: text('world_id')
			.notNull()
			.references(() => world.id),
		userId: text('user_id')
			.notNull()
			.references(() => user.id),
		name: text('name').notNull(),
		/** Le Nom de Membre sans majuscules : unique dans le Monde, Membres retirés compris. */
		nameKey: text('name_key').notNull(),
		isGameMaster: integer('is_game_master', { mode: 'boolean' }).notNull().default(false),
		/** La Couleur que ce Membre a choisie pour le Monde, pour lui seul ; `null` : celle par défaut. */
		color: text('color').$type<WorldColor>(),
		removedAt: integer('removed_at', { mode: 'timestamp_ms' }),
		createdAt: createdAt()
	},
	(t) => [
		unique().on(t.worldId, t.userId),
		uniqueIndex('member_world_id_name_key_unique').on(t.worldId, t.nameKey),
		index('member_user_id_idx').on(t.userId)
	]
);

export const kind = sqliteTable(
	'kind',
	{
		id: text('id').primaryKey(),
		worldId: text('world_id')
			.notNull()
			.references(() => world.id),
		name: text('name').notNull(),
		position: integer('position').notNull(),
		createdAt: createdAt()
	},
	(t) => [index('kind_world_id_idx').on(t.worldId)]
);

/** Un Type de Note : la liste des Types de Note d'un Monde est à part de celle des Fiches (`kind`). */
export const noteKind = sqliteTable(
	'note_kind',
	{
		id: text('id').primaryKey(),
		worldId: text('world_id')
			.notNull()
			.references(() => world.id),
		name: text('name').notNull(),
		position: integer('position').notNull(),
		createdAt: createdAt()
	},
	(t) => [index('note_kind_world_id_idx').on(t.worldId)]
);

/**
 * Une Fiche : son identité dans le Monde. Son contenu est dans ses Versions ; la
 * Version courante est la dernière enregistrée.
 */
export const entry = sqliteTable(
	'entry',
	{
		id: text('id').primaryKey(),
		worldId: text('world_id')
			.notNull()
			.references(() => world.id),
		/** L'Auteur : le Membre qui a créé la Fiche. */
		authorId: text('author_id')
			.notNull()
			.references(() => member.id),
		currentRevisionId: text('current_revision_id').notNull(),
		/** La suppression douce : quand, et par quel Membre ; `null` tant qu'elle est là. */
		deletedAt: integer('deleted_at', { mode: 'timestamp_ms' }),
		deletedById: text('deleted_by_id').references(() => member.id),
		/**
		 * Sa place sur la Frise parmi les faits de même rang (le plus petit en tête) : l'ordre
		 * manuel. Hors de la Version ; une Fiche qui reçoit un rang prend une place après toutes
		 * celles du Monde. `null` pour une Fiche qui n'a jamais été datée.
		 */
		timelinePlace: integer('timeline_place'),
		createdAt: createdAt()
	},
	(t) => [index('entry_world_id_idx').on(t.worldId)]
);

/**
 * La nature d'une Version : ce qui l'a créée. `restore` : la restauration d'une Version
 * ancienne, telle que la voyait qui l'a restaurée. `narrowing` : les passages plus larges que
 * le texte, resserrés par intersection juste après l'enregistrement qui l'a restreint.
 * `deletion` : la suppression (douce) de l'élément ; `recovery` : son retour de la Corbeille.
 * L'une et l'autre reprennent telle quelle la Version d'avant.
 */
export type RevisionNature = 'save' | 'restore' | 'narrowing' | 'deletion' | 'recovery';

/** Une Version de Fiche : un état complet et immuable, fixé par un enregistrement. */
export const entryRevision = sqliteTable(
	'entry_revision',
	{
		id: text('id').primaryKey(),
		entryId: text('entry_id')
			.notNull()
			.references(() => entry.id),
		/** Le Membre qui a fait l'enregistrement. */
		authorId: text('author_id')
			.notNull()
			.references(() => member.id),
		nature: text('nature').$type<RevisionNature>().notNull(),
		name: text('name').notNull(),
		kindId: text('kind_id')
			.notNull()
			.references(() => kind.id),
		aliases: text('aliases', { mode: 'json' }).$type<string[]>().notNull(),
		/** La Visibilité, relative à l'Auteur de la Fiche. */
		visibility: text('visibility').$type<VisibilityLevel>().notNull().default('world'),
		/** Les Membres choisis (sans l'Auteur), pour la Visibilité `chosen_members`. */
		chosenMemberIds: text('chosen_member_ids', { mode: 'json' })
			.$type<string[]>()
			.notNull()
			.default(sql`'[]'`),
		/** Le texte : le JSON ProseMirror complet. */
		text: text('text', { mode: 'json' }).$type<TextDocument>().notNull(),
		/** Le fichier de l'Illustration (nom aléatoire, dans le dossier des Illustrations) ; `null` sans Illustration. */
		illustrationFile: text('illustration_file'),
		/**
		 * L'adresse où la servir (aléatoire) : reprise de la Version d'avant tant que ni le
		 * fichier ni la Visibilité ne changent, nouvelle sinon.
		 */
		illustrationAddress: text('illustration_address'),
		/** La Datation (spec Frise), qui place la Fiche sur la Frise ; `null` sans Datation. */
		dating: text('dating', { mode: 'json' }).$type<Dating>(),
		createdAt: createdAt()
	},
	(t) => [index('entry_revision_entry_id_idx').on(t.entryId)]
);

/**
 * Une Note : son identité dans le Monde. Son contenu est dans ses Versions ; la
 * Version courante est la dernière enregistrée.
 */
export const note = sqliteTable(
	'note',
	{
		id: text('id').primaryKey(),
		worldId: text('world_id')
			.notNull()
			.references(() => world.id),
		/** L'Auteur : le Membre qui a écrit la Note. */
		authorId: text('author_id')
			.notNull()
			.references(() => member.id),
		currentRevisionId: text('current_revision_id').notNull(),
		/** La suppression douce : quand, et par quel Membre ; `null` tant qu'elle est là. */
		deletedAt: integer('deleted_at', { mode: 'timestamp_ms' }),
		deletedById: text('deleted_by_id').references(() => member.id),
		/** La date de la Note, qui ordonne la liste des Notes. */
		createdAt: createdAt()
	},
	(t) => [index('note_world_id_idx').on(t.worldId)]
);

/** Une Version de Note : un état complet et immuable, fixé par un enregistrement. */
export const noteRevision = sqliteTable(
	'note_revision',
	{
		id: text('id').primaryKey(),
		noteId: text('note_id')
			.notNull()
			.references(() => note.id),
		/** Le Membre qui a fait l'enregistrement. */
		authorId: text('author_id')
			.notNull()
			.references(() => member.id),
		nature: text('nature').$type<RevisionNature>().notNull(),
		title: text('title').notNull(),
		kindId: text('kind_id')
			.notNull()
			.references(() => noteKind.id),
		/** La Visibilité, relative à l'Auteur de la Note. */
		visibility: text('visibility').$type<VisibilityLevel>().notNull(),
		/** Les Membres choisis (sans l'Auteur), pour la Visibilité `chosen_members`. */
		chosenMemberIds: text('chosen_member_ids', { mode: 'json' }).$type<string[]>().notNull(),
		/** Le texte : le JSON ProseMirror complet. */
		text: text('text', { mode: 'json' }).$type<TextDocument>().notNull(),
		createdAt: createdAt()
	},
	(t) => [index('note_revision_note_id_idx').on(t.noteId)]
);

/**
 * Un segment courant d'un texte (ADR 0004), dérivé de la Version courante d'une Fiche ou
 * d'une Note : le texte hors passage, ou un Passage restreint, avec sa Visibilité. Les
 * segments sont remplacés à chaque nouvelle Version ; la recherche et les Mentions s'en servent.
 */
export const textSegment = sqliteTable(
	'text_segment',
	{
		id: text('id').primaryKey(),
		worldId: text('world_id')
			.notNull()
			.references(() => world.id),
		/** Le texte d'une Fiche, ou (`noteId`) d'une Note. */
		entryId: text('entry_id').references(() => entry.id),
		noteId: text('note_id').references(() => note.id),
		/** Le passage, ou `null` pour le texte hors passage. */
		passageId: text('passage_id'),
		/** L'Auteur du segment : celui du texte, ou celui du passage. */
		authorId: text('author_id')
			.notNull()
			.references(() => member.id),
		visibility: text('visibility').$type<VisibilityLevel>().notNull(),
		chosenMemberIds: text('chosen_member_ids', { mode: 'json' }).$type<string[]>().notNull(),
		/** Le texte brut du segment. */
		plainText: text('plain_text').notNull()
	},
	(t) => [index('text_segment_entry_id_idx').on(t.entryId), index('text_segment_note_id_idx').on(t.noteId)]
);

/**
 * Une Mention d'un segment courant (ADR 0004) : la Fiche visée et le nom figé au moment où
 * elle a été écrite. Remplacée avec son segment ; « Notes qui la mentionnent » s'en sert.
 */
export const textMention = sqliteTable(
	'text_mention',
	{
		id: text('id').primaryKey(),
		segmentId: text('segment_id')
			.notNull()
			.references(() => textSegment.id),
		/** La Fiche visée. */
		entryId: text('entry_id')
			.notNull()
			.references(() => entry.id),
		/** Le nom figé de la Mention. */
		name: text('name').notNull()
	},
	(t) => [index('text_mention_segment_id_idx').on(t.segmentId), index('text_mention_entry_id_idx').on(t.entryId)]
);

/**
 * Une Relation : un lien orienté entre deux Fiches, de `fromEntryId` vers `toEntryId`.
 * Ses extrémités sont fixes ; son contenu (libellés, Visibilité) est dans ses Versions.
 */
export const relation = sqliteTable(
	'relation',
	{
		id: text('id').primaryKey(),
		worldId: text('world_id')
			.notNull()
			.references(() => world.id),
		/** L'Auteur : le Membre qui a créé la Relation. */
		authorId: text('author_id')
			.notNull()
			.references(() => member.id),
		fromEntryId: text('from_entry_id')
			.notNull()
			.references(() => entry.id),
		toEntryId: text('to_entry_id')
			.notNull()
			.references(() => entry.id),
		currentRevisionId: text('current_revision_id').notNull(),
		/** La suppression douce : quand, et par quel Membre ; `null` tant qu'elle est là. */
		deletedAt: integer('deleted_at', { mode: 'timestamp_ms' }),
		deletedById: text('deleted_by_id').references(() => member.id),
		createdAt: createdAt()
	},
	(t) => [
		index('relation_world_id_idx').on(t.worldId),
		index('relation_from_entry_id_idx').on(t.fromEntryId),
		index('relation_to_entry_id_idx').on(t.toEntryId)
	]
);

/** Une Version de Relation : un état complet et immuable, fixé par un enregistrement. */
export const relationRevision = sqliteTable(
	'relation_revision',
	{
		id: text('id').primaryKey(),
		relationId: text('relation_id')
			.notNull()
			.references(() => relation.id),
		/** Le Membre qui a fait l'enregistrement. */
		authorId: text('author_id')
			.notNull()
			.references(() => member.id),
		nature: text('nature').$type<RevisionNature>().notNull(),
		/** Le libellé, lu de la Fiche de départ vers l'autre : « sœur de ». */
		label: text('label').notNull(),
		/** Le libellé inverse, lu dans l'autre sens : « frère de » ; `null` s'il n'y en a pas. */
		inverseLabel: text('inverse_label'),
		/** La Visibilité, relative à l'Auteur de la Relation. */
		visibility: text('visibility').$type<VisibilityLevel>().notNull(),
		/** Les Membres choisis (sans l'Auteur), pour la Visibilité `chosen_members`. */
		chosenMemberIds: text('chosen_member_ids', { mode: 'json' }).$type<string[]>().notNull(),
		createdAt: createdAt()
	},
	(t) => [index('relation_revision_relation_id_idx').on(t.relationId)]
);

export * from './auth.schema.ts';
