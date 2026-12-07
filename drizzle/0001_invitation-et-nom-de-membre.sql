-- Retouchée à la main : les colonnes NOT NULL reçoivent un défaut provisoire, puis les
-- lignes existantes sont remplies avant la création des index uniques.
ALTER TABLE `member` ADD `name_key` text DEFAULT '' NOT NULL;--> statement-breakpoint
UPDATE `member` SET `name_key` = lower(`name`);--> statement-breakpoint
CREATE UNIQUE INDEX `member_world_id_name_key_unique` ON `member` (`world_id`,`name_key`);--> statement-breakpoint
ALTER TABLE `world` ADD `invite_token` text DEFAULT '' NOT NULL;--> statement-breakpoint
UPDATE `world` SET `invite_token` = lower(hex(randomblob(16)));--> statement-breakpoint
CREATE UNIQUE INDEX `world_invite_token_unique` ON `world` (`invite_token`);
