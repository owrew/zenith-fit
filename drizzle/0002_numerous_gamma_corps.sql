CREATE TABLE `dailyNutrition` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`date` varchar(10) NOT NULL,
	`totalCalories` int NOT NULL DEFAULT 0,
	`totalProtein` decimal(6,1) NOT NULL DEFAULT '0',
	`totalCarbs` decimal(6,1) NOT NULL DEFAULT '0',
	`totalFats` decimal(6,1) NOT NULL DEFAULT '0',
	`targetCalories` int NOT NULL DEFAULT 3200,
	`targetProtein` int NOT NULL DEFAULT 210,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `dailyNutrition_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `meals` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`date` varchar(10) NOT NULL,
	`mealName` varchar(255) NOT NULL,
	`time` varchar(20),
	`calories` int NOT NULL DEFAULT 0,
	`protein` decimal(5,1) NOT NULL DEFAULT '0',
	`carbs` decimal(5,1) NOT NULL DEFAULT '0',
	`fats` decimal(5,1) NOT NULL DEFAULT '0',
	`description` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `meals_id` PRIMARY KEY(`id`)
);
