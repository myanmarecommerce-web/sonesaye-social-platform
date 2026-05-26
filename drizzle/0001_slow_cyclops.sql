CREATE TABLE `adsCampaigns` (
	`id` int AUTO_INCREMENT NOT NULL,
	`creatorId` int NOT NULL,
	`title` varchar(255) NOT NULL,
	`description` text,
	`budget` decimal(10,2) NOT NULL,
	`status` enum('active','paused','ended') DEFAULT 'active',
	`impressions` int DEFAULT 0,
	`clicks` int DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`endedAt` timestamp,
	CONSTRAINT `adsCampaigns_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `groupChatMembers` (
	`id` int AUTO_INCREMENT NOT NULL,
	`groupChatId` int NOT NULL,
	`userId` int NOT NULL,
	`joinedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `groupChatMembers_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `groupChats` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255),
	`createdBy` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `groupChats_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `groupMembers` (
	`id` int AUTO_INCREMENT NOT NULL,
	`groupId` int NOT NULL,
	`userId` int NOT NULL,
	`role` enum('admin','moderator','member') DEFAULT 'member',
	`joinedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `groupMembers_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `groupPosts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`groupId` int NOT NULL,
	`userId` int NOT NULL,
	`content` longtext,
	`images` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `groupPosts_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `groups` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`description` text,
	`ownerId` int NOT NULL,
	`privacy` enum('public','private') DEFAULT 'public',
	`coverPhoto` varchar(512),
	`memberCount` int DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `groups_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `liveStreams` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`title` varchar(255) NOT NULL,
	`description` text,
	`status` enum('live','ended','scheduled') DEFAULT 'scheduled',
	`viewerCount` int DEFAULT 0,
	`streamUrl` varchar(512),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`endedAt` timestamp,
	CONSTRAINT `liveStreams_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `messages` (
	`id` int AUTO_INCREMENT NOT NULL,
	`senderId` int NOT NULL,
	`recipientId` int,
	`groupChatId` int,
	`content` longtext,
	`mediaUrl` varchar(512),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `messages_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `postReactions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`postId` int NOT NULL,
	`userId` int NOT NULL,
	`reactionType` enum('like','love','haha','wow','sad','angry') NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `postReactions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `postShares` (
	`id` int AUTO_INCREMENT NOT NULL,
	`postId` int NOT NULL,
	`userId` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `postShares_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `posts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`content` longtext,
	`images` text,
	`videos` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `posts_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `products` (
	`id` int AUTO_INCREMENT NOT NULL,
	`sellerId` int NOT NULL,
	`title` varchar(255) NOT NULL,
	`description` text,
	`price` decimal(10,2) NOT NULL,
	`category` varchar(100),
	`images` text,
	`status` enum('available','sold','removed') DEFAULT 'available',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `products_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `reels` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`videoUrl` varchar(512) NOT NULL,
	`thumbnailUrl` varchar(512),
	`title` varchar(255),
	`description` text,
	`viewCount` int DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `reels_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `savedItems` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`itemType` enum('post','reel','product'),
	`itemId` int NOT NULL,
	`savedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `savedItems_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `stories` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`imageUrl` varchar(512) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`expiresAt` timestamp NOT NULL,
	CONSTRAINT `stories_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `storyViews` (
	`id` int AUTO_INCREMENT NOT NULL,
	`storyId` int NOT NULL,
	`userId` int NOT NULL,
	`viewedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `storyViews_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `users` ADD `bio` text;--> statement-breakpoint
ALTER TABLE `users` ADD `profilePicture` varchar(512);--> statement-breakpoint
ALTER TABLE `users` ADD `coverPhoto` varchar(512);--> statement-breakpoint
ALTER TABLE `users` ADD `isCreator` boolean DEFAULT false;--> statement-breakpoint
CREATE INDEX `creatorId_idx` ON `adsCampaigns` (`creatorId`);--> statement-breakpoint
CREATE INDEX `status_idx` ON `adsCampaigns` (`status`);--> statement-breakpoint
CREATE INDEX `groupChatId_idx` ON `groupChatMembers` (`groupChatId`);--> statement-breakpoint
CREATE INDEX `userId_idx` ON `groupChatMembers` (`userId`);--> statement-breakpoint
CREATE INDEX `createdBy_idx` ON `groupChats` (`createdBy`);--> statement-breakpoint
CREATE INDEX `groupId_idx` ON `groupMembers` (`groupId`);--> statement-breakpoint
CREATE INDEX `userId_idx` ON `groupMembers` (`userId`);--> statement-breakpoint
CREATE INDEX `groupId_idx` ON `groupPosts` (`groupId`);--> statement-breakpoint
CREATE INDEX `userId_idx` ON `groupPosts` (`userId`);--> statement-breakpoint
CREATE INDEX `ownerId_idx` ON `groups` (`ownerId`);--> statement-breakpoint
CREATE INDEX `privacy_idx` ON `groups` (`privacy`);--> statement-breakpoint
CREATE INDEX `userId_idx` ON `liveStreams` (`userId`);--> statement-breakpoint
CREATE INDEX `status_idx` ON `liveStreams` (`status`);--> statement-breakpoint
CREATE INDEX `senderId_idx` ON `messages` (`senderId`);--> statement-breakpoint
CREATE INDEX `recipientId_idx` ON `messages` (`recipientId`);--> statement-breakpoint
CREATE INDEX `groupChatId_idx` ON `messages` (`groupChatId`);--> statement-breakpoint
CREATE INDEX `postId_idx` ON `postReactions` (`postId`);--> statement-breakpoint
CREATE INDEX `userId_idx` ON `postReactions` (`userId`);--> statement-breakpoint
CREATE INDEX `postId_idx` ON `postShares` (`postId`);--> statement-breakpoint
CREATE INDEX `userId_idx` ON `postShares` (`userId`);--> statement-breakpoint
CREATE INDEX `userId_idx` ON `posts` (`userId`);--> statement-breakpoint
CREATE INDEX `createdAt_idx` ON `posts` (`createdAt`);--> statement-breakpoint
CREATE INDEX `sellerId_idx` ON `products` (`sellerId`);--> statement-breakpoint
CREATE INDEX `category_idx` ON `products` (`category`);--> statement-breakpoint
CREATE INDEX `status_idx` ON `products` (`status`);--> statement-breakpoint
CREATE INDEX `userId_idx` ON `reels` (`userId`);--> statement-breakpoint
CREATE INDEX `createdAt_idx` ON `reels` (`createdAt`);--> statement-breakpoint
CREATE INDEX `userId_idx` ON `savedItems` (`userId`);--> statement-breakpoint
CREATE INDEX `itemType_idx` ON `savedItems` (`itemType`);--> statement-breakpoint
CREATE INDEX `userId_idx` ON `stories` (`userId`);--> statement-breakpoint
CREATE INDEX `expiresAt_idx` ON `stories` (`expiresAt`);--> statement-breakpoint
CREATE INDEX `storyId_idx` ON `storyViews` (`storyId`);--> statement-breakpoint
CREATE INDEX `userId_idx` ON `storyViews` (`userId`);--> statement-breakpoint
CREATE INDEX `email_idx` ON `users` (`email`);