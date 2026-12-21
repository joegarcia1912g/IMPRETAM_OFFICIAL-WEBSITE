CREATE TABLE `models` (
	`id` text PRIMARY KEY NOT NULL,
	`user` text NOT NULL,
	`info` text NOT NULL,
	`bytes` integer NOT NULL,
	`created` integer NOT NULL,
	`locked` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE INDEX `owner_files` ON `models` (`user`,`created`);--> statement-breakpoint
CREATE TABLE `orders` (
	`id` text PRIMARY KEY NOT NULL,
	`user` text NOT NULL,
	`ticket` text NOT NULL,
	`created` integer NOT NULL,
	`details` text NOT NULL,
	`total` integer NOT NULL,
	`state` text NOT NULL,
	`provider` text NOT NULL,
	`pay` text,
	`receipt` text
);
--> statement-breakpoint
CREATE INDEX `owner_orders` ON `orders` (`user`,`created`);--> statement-breakpoint
CREATE UNIQUE INDEX `per_checkout` ON `orders` (`user`,`ticket`);--> statement-breakpoint
CREATE TABLE `settings` (
	`key` text PRIMARY KEY NOT NULL,
	`config` text NOT NULL
);
