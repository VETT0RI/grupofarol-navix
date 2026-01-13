CREATE TABLE `email_messages` (
	`id` int AUTO_INCREMENT NOT NULL,
	`proposalId` int NOT NULL,
	`direction` enum('inbound','outbound') NOT NULL,
	`fromEmail` varchar(320) NOT NULL,
	`fromName` varchar(255),
	`toEmail` varchar(320) NOT NULL,
	`subject` varchar(500),
	`bodyText` text,
	`bodyHtml` text,
	`sentByUserId` int,
	`sentAt` timestamp NOT NULL DEFAULT (now()),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `email_messages_id` PRIMARY KEY(`id`)
);
