ALTER TABLE `entry` ADD `deleted_at` integer;--> statement-breakpoint
ALTER TABLE `entry` ADD `deleted_by_id` text REFERENCES member(id);--> statement-breakpoint
ALTER TABLE `note` ADD `deleted_at` integer;--> statement-breakpoint
ALTER TABLE `note` ADD `deleted_by_id` text REFERENCES member(id);