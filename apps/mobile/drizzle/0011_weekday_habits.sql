ALTER TABLE `habit` ADD `weekdays` text DEFAULT '[0,1,2,3,4,5,6]' NOT NULL;--> statement-breakpoint
ALTER TABLE `habit` ADD `count` integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE `habit` ADD `reminder_minute` integer;--> statement-breakpoint
ALTER TABLE `habit` DROP COLUMN `frequency`;--> statement-breakpoint
ALTER TABLE `habit` DROP COLUMN `target`;--> statement-breakpoint
ALTER TABLE `habit_check_in` ADD `times_done` integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE `habit_check_in` ADD `required_count` integer DEFAULT 1 NOT NULL;