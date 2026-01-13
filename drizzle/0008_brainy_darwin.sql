ALTER TABLE `proposals` ADD `proposalNumber` int;--> statement-breakpoint
ALTER TABLE `proposals` ADD CONSTRAINT `proposals_proposalNumber_unique` UNIQUE(`proposalNumber`);