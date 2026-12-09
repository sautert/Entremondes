CREATE TABLE `note_kind` (
	`id` text PRIMARY KEY NOT NULL,
	`world_id` text NOT NULL,
	`name` text NOT NULL,
	`position` integer NOT NULL,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	FOREIGN KEY (`world_id`) REFERENCES `world`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `note_kind_world_id_idx` ON `note_kind` (`world_id`);--> statement-breakpoint
-- La liste de départ des Types de Note (`startingNoteKinds`), pour chaque Monde existant.
INSERT INTO `note_kind` (`id`, `world_id`, `name`, `position`)
	SELECT lower(hex(randomblob(11))), `world`.`id`, `starting`.`name`, `starting`.`position`
	FROM `world`
	CROSS JOIN (
		SELECT 'Séance' AS `name`, 0 AS `position`
		UNION ALL SELECT 'Théorie', 1
		UNION ALL SELECT 'Réflexion perso', 2
		UNION ALL SELECT 'Autre', 3
	) AS `starting`;
--> statement-breakpoint
-- Le Type entre dans chaque Version de Note ; les Versions existantes reçoivent « Autre ».
-- La table est refaite (SQLite n'ajoute pas de colonne obligatoire à une table remplie),
-- dans l'ordre des lignes : l'historique s'ordonne par date, puis par rowid.
CREATE TABLE `__new_note_revision` (
	`id` text PRIMARY KEY NOT NULL,
	`note_id` text NOT NULL,
	`author_id` text NOT NULL,
	`nature` text NOT NULL,
	`title` text NOT NULL,
	`kind_id` text NOT NULL,
	`visibility` text NOT NULL,
	`chosen_member_ids` text NOT NULL,
	`text` text NOT NULL,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	FOREIGN KEY (`note_id`) REFERENCES `note`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`author_id`) REFERENCES `member`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`kind_id`) REFERENCES `note_kind`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
INSERT INTO `__new_note_revision`
	(`id`, `note_id`, `author_id`, `nature`, `title`, `kind_id`, `visibility`, `chosen_member_ids`, `text`, `created_at`)
	SELECT `r`.`id`, `r`.`note_id`, `r`.`author_id`, `r`.`nature`, `r`.`title`,
		(SELECT `k`.`id` FROM `note_kind` AS `k` INNER JOIN `note` AS `n` ON `n`.`world_id` = `k`.`world_id`
			WHERE `n`.`id` = `r`.`note_id` AND `k`.`name` = 'Autre'),
		`r`.`visibility`, `r`.`chosen_member_ids`, `r`.`text`, `r`.`created_at`
	FROM `note_revision` AS `r`
	ORDER BY `r`.`rowid`;
--> statement-breakpoint
DROP TABLE `note_revision`;--> statement-breakpoint
ALTER TABLE `__new_note_revision` RENAME TO `note_revision`;--> statement-breakpoint
CREATE INDEX `note_revision_note_id_idx` ON `note_revision` (`note_id`);
