import { sql } from 'drizzle-orm';
import { index, integer, sqliteTable, text, unique } from 'drizzle-orm/sqlite-core';
import { user } from './auth.schema.ts';

const createdAt = () =>
	integer('created_at', { mode: 'timestamp_ms' })
		.notNull()
		.default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`);

export const world = sqliteTable('world', {
	id: text('id').primaryKey(),
	name: text('name').notNull(),
	createdBy: text('created_by')
		.notNull()
		.references(() => user.id),
	createdAt: createdAt()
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
		isGameMaster: integer('is_game_master', { mode: 'boolean' }).notNull().default(false),
		removedAt: integer('removed_at', { mode: 'timestamp_ms' }),
		createdAt: createdAt()
	},
	(t) => [unique().on(t.worldId, t.userId), index('member_user_id_idx').on(t.userId)]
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

export * from './auth.schema.ts';
