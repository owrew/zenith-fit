import { eq, and, gte, lte, desc, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import { 
  InsertUser, 
  users, 
  workoutPlans, 
  exercises, 
  InsertExercise,
  dailyProgress, 
  exerciseCompletion, 
  streaks, 
  achievements, 
  userSettings, 
  meals, 
  dailyNutrition, 
  InsertMeal, 
  InsertDailyNutrition,
  bodyMetrics,
  InsertBodyMetric,
  waterIntake,
  InsertWaterIntake,
  bodyMeasurements,
  InsertBodyMeasurement,
  progressPhotos,
  InsertProgressPhoto
} from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: any = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && ENV.databaseUrl) {
    try {
      const pool = mysql.createPool(ENV.databaseUrl);
      _db = drizzle(pool);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

// User queries
export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db
    .select()
    .from(users)
    .where(eq(users.openId, openId))
    .limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function getUserByEmail(email: string) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function createUser(user: InsertUser) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.insert(users).values(user);
  return { ...user, id: result[0].insertId } as any;
}

export async function upsertUser(user: Partial<InsertUser> & { openId: string }) {
  const db = await getDb();
  if (!db) return undefined;

  const existing = await getUserByOpenId(user.openId);
  
  if (existing) {
    await db
      .update(users)
      .set({ ...user, updatedAt: new Date() })
      .where(eq(users.id, existing.id));
    return { ...existing, ...user };
  } else {
    const result = await db.insert(users).values(user as InsertUser);
    return { ...user, id: result[0].insertId };
  }
}

// Workout Plan queries
export async function getWorkoutPlanByDay(userId: number, dayOfWeek: string) {
  const db = await getDb();
  if (!db) return undefined;

  const validDayOfWeek = dayOfWeek as 'Sunday' | 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday';

  const result = await db
    .select()
    .from(workoutPlans)
    .where(and(eq(workoutPlans.userId, userId), eq(workoutPlans.dayOfWeek, validDayOfWeek)))
    .limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function getExercisesByWorkoutPlan(workoutPlanId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(exercises)
    .where(eq(exercises.workoutPlanId, workoutPlanId))
    .orderBy(exercises.order);
}

// Progress queries
export async function getDailyProgress(userId: number, date: string) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db
    .select()
    .from(dailyProgress)
    .where(and(eq(dailyProgress.userId, userId), eq(dailyProgress.date, date)))
    .limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function upsertDailyProgress(userId: number, date: string, dayOfWeek: string, completionPercentage: number, isCompleted: boolean) {
  const db = await getDb();
  if (!db) return undefined;

  const existing = await getDailyProgress(userId, date);
  const validDayOfWeek = dayOfWeek as 'Sunday' | 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday';
  
  if (existing) {
    await db
      .update(dailyProgress)
      .set({ completionPercentage: completionPercentage as any, isCompleted, updatedAt: new Date() })
      .where(eq(dailyProgress.id, existing.id));
    return { ...existing, completionPercentage, isCompleted };
  } else {
    const result = await db
      .insert(dailyProgress)
      .values({ userId, date, dayOfWeek: validDayOfWeek, completionPercentage: completionPercentage as any, isCompleted });
    return { id: result[0].insertId, userId, date, dayOfWeek, completionPercentage, isCompleted };
  }
}

// Exercise Completion queries
export async function getExerciseCompletion(userId: number, exerciseId: number, date: string) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db
    .select()
    .from(exerciseCompletion)
    .where(and(
      eq(exerciseCompletion.userId, userId),
      eq(exerciseCompletion.exerciseId, exerciseId),
      eq(exerciseCompletion.date, date)
    ))
    .limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function upsertExerciseCompletion(userId: number, exerciseId: number, date: string, isCompleted: boolean, setsCompleted: number, weight?: number) {
  const db = await getDb();
  if (!db) return undefined;

  const existing = await getExerciseCompletion(userId, exerciseId, date);
  
  if (existing) {
    await db
      .update(exerciseCompletion)
      .set({ isCompleted, setsCompleted, weight: weight ? weight.toString() : undefined, updatedAt: new Date() })
      .where(eq(exerciseCompletion.id, existing.id));
    return { ...existing, isCompleted, setsCompleted, weight };
  } else {
    const result = await db
      .insert(exerciseCompletion)
      .values({ userId, exerciseId, date, isCompleted, setsCompleted, weight: weight ? weight.toString() : undefined });
    return { id: result[0].insertId, userId, exerciseId, date, isCompleted, setsCompleted, weight };
  }
}

export async function checkNewPR(userId: number, exerciseId: number, weight: number) {
  const db = await getDb();
  if (!db) return false;

  const previousMax = await db
    .select({ maxWeight: sql<string>`max(weight)` })
    .from(exerciseCompletion)
    .where(and(
      eq(exerciseCompletion.userId, userId),
      eq(exerciseCompletion.exerciseId, exerciseId)
    ));
  
  if (previousMax[0]?.maxWeight && weight > parseFloat(previousMax[0].maxWeight)) {
    return true;
  } else if (!previousMax[0]?.maxWeight) {
    return true; // First time logging weight is a PR
  }
  return false;
}

export async function getDayExerciseCompletions(userId: number, date: string) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(exerciseCompletion)
    .where(and(eq(exerciseCompletion.userId, userId), eq(exerciseCompletion.date, date)));
}

// Streak queries
export async function getUserStreak(userId: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db
    .select()
    .from(streaks)
    .where(eq(streaks.userId, userId))
    .limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function upsertUserStreak(userId: number, currentStreak: number, longestStreak: number, lastWorkoutDate: string) {
  const db = await getDb();
  if (!db) return undefined;

  const existing = await getUserStreak(userId);
  
  if (existing) {
    await db
      .update(streaks)
      .set({ currentStreak, longestStreak, lastWorkoutDate, updatedAt: new Date() })
      .where(eq(streaks.id, existing.id));
    return { ...existing, currentStreak, longestStreak, lastWorkoutDate };
  } else {
    const result = await db
      .insert(streaks)
      .values({ userId, currentStreak, longestStreak, lastWorkoutDate });
    return { id: result[0].insertId, userId, currentStreak, longestStreak, lastWorkoutDate };
  }
}

export async function handleStreakUpdate(userId: number, date: string) {
  const db = await getDb();
  if (!db) return undefined;

  const streak = await getUserStreak(userId);
  const today = new Date(date);
  
  if (!streak) {
    await upsertUserStreak(userId, 1, 1, date);
    return;
  }

  const lastDate = streak.lastWorkoutDate ? new Date(streak.lastWorkoutDate) : null;
  
  if (lastDate) {
    const diffTime = Math.abs(today.getTime() - lastDate.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 1) {
      // Consecutive day
      const newStreak = streak.currentStreak + 1;
      await upsertUserStreak(userId, newStreak, Math.max(newStreak, streak.longestStreak), date);
    } else if (diffDays > 1) {
      // Streak broken
      await upsertUserStreak(userId, 1, streak.longestStreak, date);
    }
  } else {
    await upsertUserStreak(userId, 1, 1, date);
  }
}

// Achievements queries
export async function getUserAchievements(userId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(achievements)
    .where(eq(achievements.userId, userId));
}

export async function unlockAchievement(userId: number, type: string) {
  const db = await getDb();
  if (!db) return undefined;

  const existing = await db
    .select()
    .from(achievements)
    .where(and(eq(achievements.userId, userId), eq(achievements.type, type as any)))
    .limit(1);

  if (existing.length === 0) {
    const result = await db
      .insert(achievements)
      .values({ userId, type: type as any });
    return { id: result[0].insertId, userId, type };
  }
  return existing[0];
}

export async function checkAndUnlockAchievements(userId: number) {
  const db = await getDb();
  if (!db) return [];

  const streak = await getUserStreak(userId);
  const unlocked = [];

  if (streak) {
    if (streak.currentStreak >= 7) {
      const a = await unlockAchievement(userId, "streak_7");
      if (a && !(a as any).id) unlocked.push(a);
    }
    if (streak.currentStreak >= 30) {
      const a = await unlockAchievement(userId, "streak_30");
      if (a && !(a as any).id) unlocked.push(a);
    }
    if (streak.currentStreak >= 100) {
      const a = await unlockAchievement(userId, "streak_100");
      if (a && !(a as any).id) unlocked.push(a);
    }
  }

  const allProgress = await db
    .select()
    .from(dailyProgress)
    .where(and(eq(dailyProgress.userId, userId), eq(dailyProgress.isCompleted, true)));

  if (allProgress.length >= 1) {
    const a = await unlockAchievement(userId, "first_workout");
    if (a && !(a as any).id) unlocked.push(a);
  }
  if (allProgress.length >= 50) {
    const a = await unlockAchievement(userId, "workouts_50");
    if (a && !(a as any).id) unlocked.push(a);
  }
  if (allProgress.length >= 100) {
    const a = await unlockAchievement(userId, "workouts_100");
    if (a && !(a as any).id) unlocked.push(a);
  }

  return unlocked;
}

// Settings queries
export async function getUserSettings(userId: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db
    .select()
    .from(userSettings)
    .where(eq(userSettings.userId, userId))
    .limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function upsertUserSettings(userId: number, theme: 'light' | 'dark', notificationsEnabled: boolean, soundEnabled: boolean, reminderTime?: string) {
  const db = await getDb();
  if (!db) return undefined;

  const existing = await getUserSettings(userId);
  
  if (existing) {
    await db
      .update(userSettings)
      .set({ theme: theme as any, notificationsEnabled, soundEnabled, reminderTime, updatedAt: new Date() })
      .where(eq(userSettings.id, existing.id));
    return { ...existing, theme, notificationsEnabled, soundEnabled, reminderTime };
  } else {
    const result = await db
      .insert(userSettings)
      .values({ userId, theme: theme as any, notificationsEnabled, soundEnabled, reminderTime });
    return { id: result[0].insertId, userId, theme, notificationsEnabled, soundEnabled, reminderTime };
  }
}

export async function updateFitnessGoal(userId: number, goal: string) {
  const db = await getDb();
  if (!db) return undefined;

  const existing = await getUserSettings(userId);
  if (existing) {
    await db
      .update(userSettings)
      .set({ fitnessGoal: goal as any, updatedAt: new Date() })
      .where(eq(userSettings.id, existing.id));
  } else {
    await db
      .insert(userSettings)
      .values({ userId, fitnessGoal: goal as any });
  }
  return { success: true };
}

// Exercise queries
export async function addExercise(exercise: InsertExercise) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.insert(exercises).values(exercise);
  return { ...exercise, id: result[0].insertId };
}

export async function updateExerciseNotes(userId: number, exerciseId: number, notes: string) {
  const db = await getDb();
  if (!db) return undefined;

  await db
    .update(exercises)
    .set({ notes, updatedAt: new Date() })
    .where(eq(exercises.id, exerciseId));
  
  return { success: true };
}

export async function getGlobalStats(userId: number) {
  const db = await getDb();
  if (!db) return { totalCompleted: 0, weekCompletion: 0, monthCompletion: 0 };

  const allCompleted = await db
    .select()
    .from(dailyProgress)
    .where(and(eq(dailyProgress.userId, userId), eq(dailyProgress.isCompleted, true)));

  // Calculate week completion
  const now = new Date();
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  const weekProgress = await db
    .select()
    .from(dailyProgress)
    .where(and(eq(dailyProgress.userId, userId), gte(dailyProgress.date, weekAgo)));
  
  const weekComp = weekProgress.length > 0 
    ? (weekProgress.filter((p: any) => p.isCompleted).length / weekProgress.length) * 100 
    : 0;

  // Calculate month completion
  const monthAgo = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
  const monthProgress = await db
    .select()
    .from(dailyProgress)
    .where(and(eq(dailyProgress.userId, userId), gte(dailyProgress.date, monthAgo)));
  
  const monthComp = monthProgress.length > 0
    ? (monthProgress.filter((p: any) => p.isCompleted).length / monthProgress.length) * 100
    : 0;

  return {
    totalCompleted: allCompleted.length,
    weekCompletion: Math.round(weekComp),
    monthCompletion: Math.round(monthComp)
  };
}

export async function getMonthlyProgress(userId: number, yearMonth: string) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(dailyProgress)
    .where(and(
      eq(dailyProgress.userId, userId),
      sql`date LIKE ${yearMonth + '%'}`
    ))
    .orderBy(desc(dailyProgress.date));
}

export async function updateDayNotes(userId: number, date: string, notes: string) {
  const db = await getDb();
  if (!db) return undefined;

  const existing = await getDailyProgress(userId, date);
  if (existing) {
    await db
      .update(dailyProgress)
      .set({ notes, updatedAt: new Date() })
      .where(eq(dailyProgress.id, existing.id));
  }
  return { success: true };
}

// Nutrition queries
export async function getMealsByDate(userId: number, date: string) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(meals)
    .where(and(eq(meals.userId, userId), eq(meals.date, date)))
    .orderBy(desc(meals.createdAt));
}

export async function addMeal(meal: InsertMeal) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.insert(meals).values(meal);
  return { ...meal, id: result[0].insertId };
}

export async function getDailyNutrition(userId: number, date: string) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db
    .select()
    .from(dailyNutrition)
    .where(and(eq(dailyNutrition.userId, userId), eq(dailyNutrition.date, date)))
    .limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function upsertDailyNutrition(userId: number, date: string, nutrition: Partial<InsertDailyNutrition>) {
  const db = await getDb();
  if (!db) return undefined;

  const existing = await getDailyNutrition(userId, date);
  
  if (existing) {
    await db
      .update(dailyNutrition)
      .set({ ...nutrition, updatedAt: new Date() })
      .where(eq(dailyNutrition.id, existing.id));
    return { ...existing, ...nutrition };
  } else {
    const result = await db
      .insert(dailyNutrition)
      .values({ userId, date, ...nutrition as any });
    return { id: result[0].insertId, userId, date, ...nutrition };
  }
}

export async function addQuickProtein(userId: number, date: string, amount: number) {
  const db = await getDb();
  if (!db) return undefined;

  const current = await getDailyNutrition(userId, date);
  const calories = amount * 4; // 1g protein = 4kcal

  if (current) {
    const totalProtein = Number(current.totalProtein) + amount;
    const totalCalories = current.totalCalories + calories;
    await upsertDailyNutrition(userId, date, { totalProtein: totalProtein.toString(), totalCalories });
  } else {
    await upsertDailyNutrition(userId, date, { totalProtein: amount.toString(), totalCalories: calories });
  }
  return { success: true };
}

// Body Metrics queries
export async function getBodyMetrics(userId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(bodyMetrics)
    .where(eq(bodyMetrics.userId, userId))
    .orderBy(desc(bodyMetrics.date));
}

export async function addBodyMetric(metric: InsertBodyMetric) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.insert(bodyMetrics).values(metric);
  return { ...metric, id: result[0].insertId };
}

// Water Intake queries
export async function getWaterIntake(userId: number, date: string) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db
    .select()
    .from(waterIntake)
    .where(and(eq(waterIntake.userId, userId), eq(waterIntake.date, date)))
    .limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function addWaterIntake(userId: number, date: string, amountMl: number) {
  const db = await getDb();
  if (!db) return undefined;

  const current = await getWaterIntake(userId, date);
  
  if (current) {
    await db
      .update(waterIntake)
      .set({ amountMl: current.amountMl + amountMl, updatedAt: new Date() })
      .where(eq(waterIntake.id, current.id));
  } else {
    await db
      .insert(waterIntake)
      .values({ userId, date, amountMl });
  }
  return { success: true };
}

export async function addBodyMeasurement(measurement: InsertBodyMeasurement) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.insert(bodyMeasurements).values(measurement);
  return { ...measurement, id: result[0].insertId };
}

export async function getBodyMeasurements(userId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(bodyMeasurements)
    .where(eq(bodyMeasurements.userId, userId))
    .orderBy(desc(bodyMeasurements.date));
}

export async function addProgressPhoto(photo: InsertProgressPhoto) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.insert(progressPhotos).values(photo);
  return { ...photo, id: result[0].insertId };
}

export async function deleteMeal(mealId: number) {
  const db = await getDb();
  if (!db) return undefined;

  await db
    .delete(meals)
    .where(eq(meals.id, mealId));
  
  return { success: true };
}

export async function getProgressPhotos(userId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(progressPhotos)
    .where(eq(progressPhotos.userId, userId))
    .orderBy(desc(progressPhotos.date));
}
