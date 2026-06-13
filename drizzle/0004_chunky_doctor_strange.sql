RENAME TABLE `bodyMetrics` TO `bodymetrics`;--> statement-breakpoint
RENAME TABLE `dailyNutrition` TO `dailynutrition`;--> statement-breakpoint
RENAME TABLE `dailyProgress` TO `dailyprogress`;--> statement-breakpoint
RENAME TABLE `exerciseCompletion` TO `exercisecompletion`;--> statement-breakpoint
RENAME TABLE `userSettings` TO `usersettings`;--> statement-breakpoint
RENAME TABLE `waterIntake` TO `waterintake`;--> statement-breakpoint
RENAME TABLE `workoutPlans` TO `workoutplans`;--> statement-breakpoint
ALTER TABLE `usersettings` DROP INDEX `userSettings_userId_unique`;--> statement-breakpoint
ALTER TABLE `bodymetrics` DROP PRIMARY KEY;--> statement-breakpoint
ALTER TABLE `dailynutrition` DROP PRIMARY KEY;--> statement-breakpoint
ALTER TABLE `dailyprogress` DROP PRIMARY KEY;--> statement-breakpoint
ALTER TABLE `exercisecompletion` DROP PRIMARY KEY;--> statement-breakpoint
ALTER TABLE `usersettings` DROP PRIMARY KEY;--> statement-breakpoint
ALTER TABLE `waterintake` DROP PRIMARY KEY;--> statement-breakpoint
ALTER TABLE `workoutplans` DROP PRIMARY KEY;--> statement-breakpoint
ALTER TABLE `bodymetrics` ADD PRIMARY KEY(`id`);--> statement-breakpoint
ALTER TABLE `dailynutrition` ADD PRIMARY KEY(`id`);--> statement-breakpoint
ALTER TABLE `dailyprogress` ADD PRIMARY KEY(`id`);--> statement-breakpoint
ALTER TABLE `exercisecompletion` ADD PRIMARY KEY(`id`);--> statement-breakpoint
ALTER TABLE `usersettings` ADD PRIMARY KEY(`id`);--> statement-breakpoint
ALTER TABLE `waterintake` ADD PRIMARY KEY(`id`);--> statement-breakpoint
ALTER TABLE `workoutplans` ADD PRIMARY KEY(`id`);--> statement-breakpoint
ALTER TABLE `dailyprogress` ADD `notes` text;--> statement-breakpoint
ALTER TABLE `usersettings` ADD CONSTRAINT `usersettings_userId_unique` UNIQUE(`userId`);