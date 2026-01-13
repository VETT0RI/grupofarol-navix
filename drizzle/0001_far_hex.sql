CREATE TABLE `email_configurations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`influencerId` int NOT NULL,
	`inboundEmail` varchar(320) NOT NULL,
	`isActive` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `email_configurations_id` PRIMARY KEY(`id`),
	CONSTRAINT `email_configurations_influencerId_unique` UNIQUE(`influencerId`)
);
--> statement-breakpoint
CREATE TABLE `influencer_assignments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`influencerId` int NOT NULL,
	`userId` int NOT NULL,
	`isPrimary` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `influencer_assignments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `influencers` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`email` varchar(320) NOT NULL,
	`instagramHandle` varchar(100),
	`youtubeChannel` varchar(255),
	`tiktokHandle` varchar(100),
	`followers` int DEFAULT 0,
	`category` varchar(100),
	`notes` text,
	`isActive` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `influencers_id` PRIMARY KEY(`id`),
	CONSTRAINT `influencers_email_unique` UNIQUE(`email`)
);
--> statement-breakpoint
CREATE TABLE `proposal_interactions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`proposalId` int NOT NULL,
	`userId` int,
	`type` enum('status_change','email_sent','email_received','note_added','assignment_change','classification_change') NOT NULL,
	`description` text,
	`metadata` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `proposal_interactions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `proposals` (
	`id` int AUTO_INCREMENT NOT NULL,
	`influencerId` int NOT NULL,
	`senderEmail` varchar(320) NOT NULL,
	`senderName` varchar(255),
	`subject` varchar(500),
	`bodyText` text,
	`bodyHtml` text,
	`attachments` json,
	`classification` enum('proposta_comercial','spam','fa','parceria','outros') DEFAULT 'proposta_comercial',
	`aiSummary` text,
	`aiConfidence` int,
	`brandName` varchar(255),
	`proposedValue` varchar(100),
	`campaignType` varchar(100),
	`status` enum('nova','em_analise','proposta_enviada','em_negociacao','fechada','recusada','arquivada') NOT NULL DEFAULT 'nova',
	`assignedToId` int,
	`receivedAt` timestamp NOT NULL DEFAULT (now()),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `proposals_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `response_templates` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`subject` varchar(500) NOT NULL,
	`bodyHtml` text NOT NULL,
	`bodyText` text,
	`variables` json,
	`category` varchar(100),
	`isActive` boolean NOT NULL DEFAULT true,
	`createdById` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `response_templates_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `users` MODIFY COLUMN `role` enum('admin','diretor','colaborador') NOT NULL DEFAULT 'colaborador';--> statement-breakpoint
ALTER TABLE `users` ADD `isActive` boolean DEFAULT true NOT NULL;