ALTER TABLE `email_messages` ADD `messageId` varchar(255);--> statement-breakpoint
ALTER TABLE `email_messages` ADD `inReplyTo` varchar(255);--> statement-breakpoint
ALTER TABLE `email_messages` ADD `references` text;