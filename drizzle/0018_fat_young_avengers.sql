ALTER TABLE `influencers` ADD `inboundEmail` varchar(320);--> statement-breakpoint
ALTER TABLE `influencers` ADD CONSTRAINT `influencers_inboundEmail_unique` UNIQUE(`inboundEmail`);