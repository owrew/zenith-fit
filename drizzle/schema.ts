import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, json, boolean, decimal } from "drizzle-orm/mysql-core";
import { sql } from "drizzle-orm";

/**
 * Core user table backing auth flow.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Workout plans - stores the weekly workout structure
 */
export const workoutPlans = mysqlTable("workoutplans", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  dayOfWeek: mysqlEnum("dayOfWeek", ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]).notNull(),
  focus: varchar("focus", { length: 255 }).notNull(),
  isRestDay: boolean("isRestDay").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type WorkoutPlan = typeof workoutPlans.$inferSelect;
export type InsertWorkoutPlan = typeof workoutPlans.$inferInsert;

/**
 * Exercises - individual exercises within a workout
 */
export const exercises = mysqlTable("exercises", {
  id: int("id").autoincrement().primaryKey(),
  workoutPlanId: int("workoutPlanId").notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  sets: int("sets").notNull(),
  reps: varchar("reps", { length: 100 }).notNull(),
  restSeconds: int("restSeconds").notNull().default(60),
  notes: text("notes"),
  order: int("order").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Exercise = typeof exercises.$inferSelect;
export type InsertExercise = typeof exercises.$inferInsert;

/**
 * Daily progress - tracks completion status for each day
 */
export const dailyProgress = mysqlTable("dailyprogress", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  date: varchar("date", { length: 10 }).notNull(),
  dayOfWeek: mysqlEnum("dayOfWeek", ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]).notNull(),
  completionPercentage: decimal("completionPercentage", { precision: 5, scale: 2 }).default("0").notNull(),
  isCompleted: boolean("isCompleted").default(false).notNull(),
  notes: text("notes"), // Workout Journal
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type DailyProgress = typeof dailyProgress.$inferSelect;
export type InsertDailyProgress = typeof dailyProgress.$inferInsert;

/**
 * Exercise completion - tracks which exercises were completed
 */
export const exerciseCompletion = mysqlTable("exercisecompletion", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  exerciseId: int("exerciseId").notNull(),
  date: varchar("date", { length: 10 }).notNull(),
  isCompleted: boolean("isCompleted").default(false).notNull(),
  setsCompleted: int("setsCompleted").default(0).notNull(),
  weight: decimal("weight", { precision: 6, scale: 2 }), // Track lift weight for PRs
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type ExerciseCompletion = typeof exerciseCompletion.$inferSelect;
export type InsertExerciseCompletion = typeof exerciseCompletion.$inferInsert;

/**
 * Streaks - tracks workout consistency
 */
export const streaks = mysqlTable("streaks", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  currentStreak: int("currentStreak").default(0).notNull(),
  longestStreak: int("longestStreak").default(0).notNull(),
  lastWorkoutDate: varchar("lastWorkoutDate", { length: 10 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Streak = typeof streaks.$inferSelect;
export type InsertStreak = typeof streaks.$inferInsert;

/**
 * Achievements - badges and milestones
 */
export const achievements = mysqlTable("achievements", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  type: mysqlEnum("type", ["streak_7", "streak_30", "streak_100", "first_workout", "week_complete", "month_complete", "perfect_week", "workouts_50", "workouts_100", "perfect_month"]).notNull(),
  unlockedAt: timestamp("unlockedAt").defaultNow().notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Achievement = typeof achievements.$inferSelect;
export type InsertAchievement = typeof achievements.$inferInsert;

/**
 * User settings - preferences and configuration
 */
export const userSettings = mysqlTable("usersettings", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().unique(),
  theme: mysqlEnum("theme", ["light", "dark"]).default("light").notNull(),
  notificationsEnabled: boolean("notificationsEnabled").default(true).notNull(),
  soundEnabled: boolean("soundEnabled").default(true).notNull(),
  reminderTime: varchar("reminderTime", { length: 5 }),
  fitnessGoal: mysqlEnum("fitnessGoal", ["Muscle Gain", "Fat Loss", "Visible Abs", "Strength", "General Fitness"]).default("General Fitness").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type UserSettings = typeof userSettings.$inferSelect;
export type InsertUserSettings = typeof userSettings.$inferInsert;

/**
 * Body Measurements - tracks physical dimensions
 */
export const bodyMeasurements = mysqlTable("bodymeasurements", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  date: varchar("date", { length: 10 }).notNull(),
  chest: decimal("chest", { precision: 5, scale: 2 }),
  waist: decimal("waist", { precision: 5, scale: 2 }),
  arms: decimal("arms", { precision: 5, scale: 2 }),
  shoulders: decimal("shoulders", { precision: 5, scale: 2 }),
  thighs: decimal("thighs", { precision: 5, scale: 2 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type BodyMeasurement = typeof bodyMeasurements.$inferSelect;
export type InsertBodyMeasurement = typeof bodyMeasurements.$inferInsert;

/**
 * Progress Photos - visual timeline
 */
export const progressPhotos = mysqlTable("progressphotos", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  date: varchar("date", { length: 10 }).notNull(),
  url: text("url").notNull(),
  category: mysqlEnum("category", ["Front", "Side", "Back"]).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ProgressPhoto = typeof progressPhotos.$inferSelect;
export type InsertProgressPhoto = typeof progressPhotos.$inferInsert;

/**
 * Meals - individual meals consumed
 */
export const meals = mysqlTable("meals", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  date: varchar("date", { length: 10 }).notNull(),
  mealName: varchar("mealName", { length: 255 }).notNull(),
  time: varchar("time", { length: 20 }),
  calories: int("calories").default(0).notNull(),
  protein: decimal("protein", { precision: 5, scale: 1 }).default("0").notNull(),
  carbs: decimal("carbs", { precision: 5, scale: 1 }).default("0").notNull(),
  fats: decimal("fats", { precision: 5, scale: 1 }).default("0").notNull(),
  description: text("description"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Meal = typeof meals.$inferSelect;
export type InsertMeal = typeof meals.$inferInsert;

/**
 * Daily Nutrition - daily totals and targets
 */
export const dailyNutrition = mysqlTable("dailynutrition", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  date: varchar("date", { length: 10 }).notNull(),
  totalCalories: int("totalCalories").default(0).notNull(),
  totalProtein: decimal("totalProtein", { precision: 6, scale: 1 }).default("0").notNull(),
  totalCarbs: decimal("totalCarbs", { precision: 6, scale: 1 }).default("0").notNull(),
  totalFats: decimal("totalFats", { precision: 6, scale: 1 }).default("0").notNull(),
  targetCalories: int("targetCalories").default(3200).notNull(),
  targetProtein: int("targetProtein").default(210).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type DailyNutrition = typeof dailyNutrition.$inferSelect;
export type InsertDailyNutrition = typeof dailyNutrition.$inferInsert;

/**
 * Body Metrics - tracks weight and other body measurements
 */
export const bodyMetrics = mysqlTable("bodymetrics", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  date: varchar("date", { length: 10 }).notNull(),
  weight: decimal("weight", { precision: 5, scale: 2 }),
  bodyFatPercentage: decimal("bodyFatPercentage", { precision: 4, scale: 1 }),
  muscleMass: decimal("muscleMass", { precision: 5, scale: 2 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type BodyMetric = typeof bodyMetrics.$inferSelect;
export type InsertBodyMetric = typeof bodyMetrics.$inferInsert;

/**
 * Water Intake - tracks daily water consumption
 */
export const waterIntake = mysqlTable("waterintake", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  date: varchar("date", { length: 10 }).notNull(),
  amountMl: int("amountMl").default(0).notNull(),
  targetMl: int("targetMl").default(3000).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type WaterIntake = typeof waterIntake.$inferSelect;
export type InsertWaterIntake = typeof waterIntake.$inferInsert;
