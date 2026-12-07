CREATE TABLE `relation` (
	`id` text PRIMARY KEY NOT NULL,
	`world_id` text NOT NULL,
	`author_id` text NOT NULL,
	`from_entry_id` text NOT NULL,
	`to_entry_id` text NOT NULL,
	`current_revision_id` text NOT NULL,
	`deleted_at` integer,
	`deleted_by_id` text,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	FOREIGN KEY (`world_id`) REFERENCES `world`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`author_id`) REFERENCES `member`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`from_entry_id`) REFERENCES `entry`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`to_entry_id`) REFERENCES `entry`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`deleted_by_id`) REFERENCES `member`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `relation_world_id_idx` ON `relation` (`world_id`);--> statement-breakpoint
CREATE INDEX `relation_from_entry_id_idx` ON `relation` (`from_entry_id`);--> statement-breakpoint
CREATE INDEX `relation_to_entry_id_idx` ON `relation` (`to_entry_id`);--> statement-breakpoint
CREATE TABLE `relation_revision` (
	`id` text PRIMARY KEY NOT NULL,
	`relation_id` text NOT NULL,
	`author_id` text NOT NULL,
	`nature` text NOT NULL,
	`label` text NOT NULL,
	`inverse_label` text,
	`visibility` text NOT NULL,
	`chosen_member_ids` text NOT NULL,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	FOREIGN KEY (`relation_id`) REFERENCES `relation`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`author_id`) REFERENCES `member`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `relation_revision_relation_id_idx` ON `relation_revision` (`relation_id`);