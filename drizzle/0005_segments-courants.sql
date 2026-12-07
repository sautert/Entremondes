CREATE TABLE `text_segment` (
	`id` text PRIMARY KEY NOT NULL,
	`world_id` text NOT NULL,
	`entry_id` text,
	`note_id` text,
	`passage_id` text,
	`author_id` text NOT NULL,
	`visibility` text NOT NULL,
	`chosen_member_ids` text NOT NULL,
	`plain_text` text NOT NULL,
	FOREIGN KEY (`world_id`) REFERENCES `world`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`entry_id`) REFERENCES `entry`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`note_id`) REFERENCES `note`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`author_id`) REFERENCES `member`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `text_segment_entry_id_idx` ON `text_segment` (`entry_id`);--> statement-breakpoint
CREATE INDEX `text_segment_note_id_idx` ON `text_segment` (`note_id`);