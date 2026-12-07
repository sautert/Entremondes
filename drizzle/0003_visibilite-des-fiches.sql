ALTER TABLE `entry_revision` ADD `visibility` text DEFAULT 'world' NOT NULL;--> statement-breakpoint
ALTER TABLE `entry_revision` ADD `chosen_member_ids` text DEFAULT '[]' NOT NULL;