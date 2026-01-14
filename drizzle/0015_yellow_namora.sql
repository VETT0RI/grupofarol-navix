CREATE TABLE `email_notes` (
	`id` int AUTO_INCREMENT NOT NULL,
	`emailMessageId` int NOT NULL,
	`proposalId` int NOT NULL,
	`userId` int NOT NULL,
	`content` text NOT NULL,
	`mentions` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `email_notes_id` PRIMARY KEY(`id`)
);
