ALTER TABLE `influencers` ADD `followersInstagram` int DEFAULT 0;--> statement-breakpoint
ALTER TABLE `influencers` ADD `followersYoutube` int DEFAULT 0;--> statement-breakpoint
ALTER TABLE `influencers` ADD `followersTiktok` int DEFAULT 0;--> statement-breakpoint
ALTER TABLE `influencers` DROP COLUMN `followers`;