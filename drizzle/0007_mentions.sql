CREATE TABLE `text_mention` (
	`id` text PRIMARY KEY NOT NULL,
	`segment_id` text NOT NULL,
	`entry_id` text NOT NULL,
	`name` text NOT NULL,
	FOREIGN KEY (`segment_id`) REFERENCES `text_segment`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`entry_id`) REFERENCES `entry`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `text_mention_segment_id_idx` ON `text_mention` (`segment_id`);--> statement-breakpoint
CREATE INDEX `text_mention_entry_id_idx` ON `text_mention` (`entry_id`);