CREATE TABLE `deck_revisions` (
	`id` text PRIMARY KEY NOT NULL,
	`deck_id` text NOT NULL,
	`revision` integer NOT NULL,
	`source_text` text NOT NULL,
	`snapshot_json` text NOT NULL,
	`analysis_json` text,
	`engine_version` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`deck_id`) REFERENCES `decks`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_deck_revisions_deck_revision` ON `deck_revisions` (`deck_id`,`revision`);--> statement-breakpoint
CREATE TABLE `decks` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_id` text,
	`name` text NOT NULL,
	`format` text NOT NULL,
	`locale` text DEFAULT 'fr' NOT NULL,
	`current_revision` integer DEFAULT 1 NOT NULL,
	`share_token` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_decks_owner_updated` ON `decks` (`owner_id`,`updated_at`);--> statement-breakpoint
CREATE UNIQUE INDEX `idx_decks_share_token` ON `decks` (`share_token`);--> statement-breakpoint
CREATE TABLE `feedback` (
	`id` text PRIMARY KEY NOT NULL,
	`response_id` text,
	`rating` integer NOT NULL,
	`correction` text,
	`consent_to_anonymized_use` integer DEFAULT false NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_feedback_response_id` ON `feedback` (`response_id`);--> statement-breakpoint
CREATE TABLE `guests` (
	`id` text PRIMARY KEY NOT NULL,
	`locale` text DEFAULT 'fr' NOT NULL,
	`daily_usage` integer DEFAULT 0 NOT NULL,
	`usage_date` text NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `response_events` (
	`id` text PRIMARY KEY NOT NULL,
	`model` text NOT NULL,
	`route` text NOT NULL,
	`latency_ms` integer NOT NULL,
	`input_tokens` integer,
	`output_tokens` integer,
	`estimated_cost_usd_micros` integer,
	`citation_count` integer DEFAULT 0 NOT NULL,
	`success` integer NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_response_events_created_at` ON `response_events` (`created_at`);