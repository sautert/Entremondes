-- L'index de recherche (spec, module 4) : FTS5, une ligne par segment courant d'un texte,
-- et une par nom de Fiche, par Alias et par titre de Note. Chaque ligne porte la Visibilité
-- de ce qu'elle indexe ; celle de son conteneur est vérifiée par la porte.
CREATE VIRTUAL TABLE `search_index` USING fts5(
	`body`,
	`world_id` UNINDEXED,
	`entry_id` UNINDEXED,
	`note_id` UNINDEXED,
	`source` UNINDEXED,
	`author_id` UNINDEXED,
	`visibility` UNINDEXED,
	`chosen_member_ids` UNINDEXED,
	tokenize = 'unicode61 remove_diacritics 2',
	prefix = '2 3'
);
--> statement-breakpoint
INSERT INTO `search_index` (`body`, `world_id`, `entry_id`, `note_id`, `source`, `author_id`, `visibility`, `chosen_member_ids`)
SELECT r.`name`, e.`world_id`, e.`id`, NULL, 'name', e.`author_id`, r.`visibility`, r.`chosen_member_ids`
FROM `entry` e JOIN `entry_revision` r ON r.`id` = e.`current_revision_id`;
--> statement-breakpoint
INSERT INTO `search_index` (`body`, `world_id`, `entry_id`, `note_id`, `source`, `author_id`, `visibility`, `chosen_member_ids`)
SELECT a.`value`, e.`world_id`, e.`id`, NULL, 'alias', e.`author_id`, r.`visibility`, r.`chosen_member_ids`
FROM `entry` e JOIN `entry_revision` r ON r.`id` = e.`current_revision_id`, json_each(r.`aliases`) a;
--> statement-breakpoint
INSERT INTO `search_index` (`body`, `world_id`, `entry_id`, `note_id`, `source`, `author_id`, `visibility`, `chosen_member_ids`)
SELECT r.`title`, n.`world_id`, NULL, n.`id`, 'title', n.`author_id`, r.`visibility`, r.`chosen_member_ids`
FROM `note` n JOIN `note_revision` r ON r.`id` = n.`current_revision_id`;
--> statement-breakpoint
INSERT INTO `search_index` (`body`, `world_id`, `entry_id`, `note_id`, `source`, `author_id`, `visibility`, `chosen_member_ids`)
SELECT s.`plain_text`, s.`world_id`, s.`entry_id`, s.`note_id`, 'text', s.`author_id`, s.`visibility`, s.`chosen_member_ids`
FROM `text_segment` s;
