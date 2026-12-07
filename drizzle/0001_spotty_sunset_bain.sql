CREATE TABLE `activation_codes` (
	`id` int AUTO_INCREMENT NOT NULL,
	`codeHash` varchar(64) NOT NULL,
	`codeSuffix` varchar(6) NOT NULL,
	`plan` enum('day','week','month','lifetime') NOT NULL,
	`durationDays` int,
	`status` enum('active','suspended') NOT NULL DEFAULT 'active',
	`maxDevices` int NOT NULL DEFAULT 1,
	`note` varchar(255),
	`createdBy` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`firstActivatedAt` timestamp,
	`expiresAt` timestamp,
	CONSTRAINT `activation_codes_id` PRIMARY KEY(`id`),
	CONSTRAINT `activation_codes_code_hash_unique` UNIQUE(`codeHash`)
);
--> statement-breakpoint
CREATE TABLE `activation_devices` (
	`id` int AUTO_INCREMENT NOT NULL,
	`codeId` int NOT NULL,
	`deviceHash` varchar(64) NOT NULL,
	`deviceLabel` varchar(120),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`lastSeenAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `activation_devices_id` PRIMARY KEY(`id`),
	CONSTRAINT `activation_devices_code_device_unique` UNIQUE(`codeId`,`deviceHash`)
);
--> statement-breakpoint
CREATE TABLE `activation_sessions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`tokenHash` varchar(64) NOT NULL,
	`codeId` int NOT NULL,
	`deviceHash` varchar(64) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`lastSeenAt` timestamp NOT NULL DEFAULT (now()),
	`expiresAt` timestamp NOT NULL,
	`revokedAt` timestamp,
	CONSTRAINT `activation_sessions_id` PRIMARY KEY(`id`),
	CONSTRAINT `activation_sessions_token_hash_unique` UNIQUE(`tokenHash`)
);
--> statement-breakpoint
ALTER TABLE `activation_codes` ADD CONSTRAINT `activation_codes_createdBy_users_id_fk` FOREIGN KEY (`createdBy`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `activation_devices` ADD CONSTRAINT `activation_devices_codeId_activation_codes_id_fk` FOREIGN KEY (`codeId`) REFERENCES `activation_codes`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `activation_sessions` ADD CONSTRAINT `activation_sessions_codeId_activation_codes_id_fk` FOREIGN KEY (`codeId`) REFERENCES `activation_codes`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `activation_codes_created_at_idx` ON `activation_codes` (`createdAt`);--> statement-breakpoint
CREATE INDEX `activation_codes_status_idx` ON `activation_codes` (`status`);--> statement-breakpoint
CREATE INDEX `activation_devices_code_id_idx` ON `activation_devices` (`codeId`);--> statement-breakpoint
CREATE INDEX `activation_sessions_code_device_idx` ON `activation_sessions` (`codeId`,`deviceHash`);--> statement-breakpoint
CREATE INDEX `activation_sessions_expiry_idx` ON `activation_sessions` (`expiresAt`);