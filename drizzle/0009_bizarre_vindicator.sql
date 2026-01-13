CREATE TABLE `email_attachments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`proposalId` int NOT NULL,
	`emailMessageId` int,
	`fileName` varchar(255) NOT NULL,
	`fileType` varchar(100),
	`fileSize` int,
	`fileUrl` varchar(1000) NOT NULL,
	`fileKey` varchar(500) NOT NULL,
	`direction` enum('inbound','outbound') NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `email_attachments_id` PRIMARY KEY(`id`)
);
