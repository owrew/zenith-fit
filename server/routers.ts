import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import { sdk } from "./_core/sdk";
import {
  getWorkoutPlanByDay,
  getExercisesByWorkoutPlan,
  getDailyProgress,
  upsertDailyProgress,
  getExerciseCompletion,
  upsertExerciseCompletion,
  getDayExerciseCompletions,
  getUserStreak,
  upsertUserStreak,
  getUserAchievements,
  getUserSettings,
  upsertUserSettings,
  getMealsByDate,
  addMeal as dbAddMeal,
  deleteMeal as dbDeleteMeal,
  getDailyNutrition,
  upsertDailyNutrition,
  getUserByEmail,
  getUserByOpenId,
  addExercise as dbAddExercise,
  updateExerciseNotes,
  updateDayNotes,
  getMonthlyProgress,
  getGlobalStats,
  getBodyMetrics,
  addBodyMetric,
  getWaterIntake,
  addWaterIntake,
  addBodyMeasurement,
  getBodyMeasurements,
  addProgressPhoto,
  getProgressPhotos,
  updateFitnessGoal,
  addQuickProtein as dbAddQuickProtein,
  checkAndUnlockAchievements,
  getDb,
  checkNewPR,
  handleStreakUpdate,
  createUser,
  upsertUser
} from "./db";
import { eq, and, gte, sql } from "drizzle-orm";
import { dailyNutrition, workoutPlans, meals } from "../drizzle/schema";

const appRouter = router({
  system: systemRouter,

  auth: router({
    me: publicProcedure.query(async ({ ctx }) => {
      return ctx.user;
    }),

    login: publicProcedure
      .input(z.object({ email: z.string().email() }))
      .mutation(async ({ input, ctx }) => {
        let user: any = await getUserByEmail(input.email);
        
        if (!user) {
          user = await createUser({
            openId: Math.random().toString(36).substring(7),
            email: input.email,
            name: input.email.split('@')[0],
            loginMethod: 'local'
          });
        }

        if (!user) {
          throw new Error("Failed to create/fetch user");
        }

        const token = await sdk.createSessionToken(user.openId, { name: user.name || "" });

        const cookieOptions = getSessionCookieOptions(ctx.req);
        ctx.res.cookie(COOKIE_NAME, token, cookieOptions);

        return { success: true };
      }),

    logout: publicProcedure.mutation(async ({ ctx }) => {
      ctx.res.clearCookie(COOKIE_NAME);
      return { success: true };
    }),
  }),

  // Workout tracking
  workout: router({
    // Get plan for a specific day
    getDayPlan: protectedProcedure
      .input(z.object({ dayOfWeek: z.string() }))
      .query(async ({ ctx, input }) => {
        const plan = await getWorkoutPlanByDay(ctx.user.id, input.dayOfWeek);
        if (!plan) return { focus: "Rest Day", isRestDay: true, exercises: [] };

        const exercises = await getExercisesByWorkoutPlan(plan.id);
        return { ...plan, exercises };
      }),

    // Get the full week plan
    getWeeklyPlan: protectedProcedure.query(async ({ ctx }) => {
      const db = await getDb();
      if (!db) return [];
      return await db.select().from(workoutPlans).where(eq(workoutPlans.userId, ctx.user.id));
    }),

    addExercise: protectedProcedure
      .input(z.object({
        dayOfWeek: z.string(),
        name: z.string(),
        description: z.string().optional(),
        sets: z.number(),
        reps: z.string(),
        restSeconds: z.number(),
        notes: z.string().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        let plan = await getWorkoutPlanByDay(ctx.user.id, input.dayOfWeek);
        if (!plan) {
          const db = await getDb();
          if (db) {
            const result = await db.insert(workoutPlans).values({
              userId: ctx.user.id,
              dayOfWeek: input.dayOfWeek as any,
              focus: input.dayOfWeek + " Workout",
              isRestDay: false,
            });
            const planId = result[0].insertId;
            plan = { id: planId, userId: ctx.user.id, dayOfWeek: input.dayOfWeek as any, focus: input.dayOfWeek + " Workout", isRestDay: false } as any;
          }
        }

        if (!plan) throw new Error("Could not find or create workout plan");

        const existingExercises = await getExercisesByWorkoutPlan(plan.id);
        const nextOrder = existingExercises.length;

        return await dbAddExercise({
          workoutPlanId: plan.id,
          name: input.name,
          description: input.description,
          sets: input.sets,
          reps: input.reps,
          restSeconds: input.restSeconds,
          notes: input.notes,
          order: nextOrder,
        });
      }),
  }),

  // Progress tracking
  progress: router({
    // Get today's progress
    getTodayProgress: protectedProcedure.query(async ({ ctx }) => {
      const today = new Date().toISOString().split('T')[0];
      const progress = await getDailyProgress(ctx.user.id, today);

      if (!progress) {
        return {
          date: today,
          completionPercentage: 0,
          isCompleted: false,
          exercises: [],
          notes: "",
        };
      }

      const exercises = await getDayExerciseCompletions(ctx.user.id, today);
      return { ...progress, exercises };
    }),

    // Get progress for specific date
    getDateProgress: protectedProcedure
      .input(z.object({ date: z.string() }))
      .query(async ({ ctx, input }) => {
        const progress = await getDailyProgress(ctx.user.id, input.date);

        if (!progress) {
          return {
            date: input.date,
            completionPercentage: 0,
            isCompleted: false,
            exercises: [],
            notes: "",
          };
        }

        const exercises = await getDayExerciseCompletions(ctx.user.id, input.date);
        return { ...progress, exercises };
      }),

    getMonthlyHistory: protectedProcedure
      .input(z.object({ month: z.string() }))
      .query(async ({ ctx, input }) => {
        return await getMonthlyProgress(ctx.user.id, input.month);
      }),

    // Update exercise completion
    updateExerciseCompletion: protectedProcedure
      .input(z.object({
        exerciseId: z.number(),
        date: z.string(),
        isCompleted: z.boolean(),
        setsCompleted: z.number().optional(),
        weight: z.number().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        let isPR = false;
        if (input.weight) {
          isPR = await checkNewPR(ctx.user.id, input.exerciseId, input.weight);
        }

        const result = await upsertExerciseCompletion(
          ctx.user.id,
          input.exerciseId,
          input.date,
          input.isCompleted,
          input.setsCompleted || 0,
          input.weight
        );

        // Recalculate daily progress
        const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
        const date = new Date(input.date);
        const dayOfWeek = days[date.getDay()];

        const plan = await getWorkoutPlanByDay(ctx.user.id, dayOfWeek);
        const totalExercises = plan ? (await getExercisesByWorkoutPlan(plan.id)).length : 0;

        const completions = await getDayExerciseCompletions(ctx.user.id, input.date);
        const completedCount = completions.filter((c: any) => c.isCompleted).length;
        const percentage = totalExercises > 0 ? (completedCount / totalExercises) * 100 : 0;

        await upsertDailyProgress(
          ctx.user.id,
          input.date,
          dayOfWeek,
          percentage,
          percentage === 100
        );

        let unlocked: any[] = [];
        if (percentage === 100) {
          unlocked = await handleStreakUpdate(ctx.user.id, input.date) || [];
        }

        return { ...result, unlocked, isPR };
      }),

    // Mark all exercises complete for today
    markAllComplete: protectedProcedure.mutation(async ({ ctx }) => {
      const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
      const todayDate = new Date();
      const todayStr = todayDate.toISOString().split('T')[0];
      const dayOfWeek = days[todayDate.getDay()];

      const plan = await getWorkoutPlanByDay(ctx.user.id, dayOfWeek);
      if (!plan) return { success: false };

      const planExercises = await getExercisesByWorkoutPlan(plan.id);
      
      for (const ex of planExercises) {
        await upsertExerciseCompletion(ctx.user.id, ex.id, todayStr, true, ex.sets);
      }

      await upsertDailyProgress(ctx.user.id, todayStr, dayOfWeek, 100, true);
      const unlocked = await handleStreakUpdate(ctx.user.id, todayStr) || [];

      return { success: true, unlocked };
    }),

    // Reset progress for a specific day
    resetDay: protectedProcedure
      .input(z.object({ date: z.string() }))
      .mutation(async ({ ctx, input }) => {
        const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
        const date = new Date(input.date);
        const dayOfWeek = days[date.getDay()];

        // Find all completions for this date
        const completions = await getDayExerciseCompletions(ctx.user.id, input.date);
        for (const comp of completions) {
          await upsertExerciseCompletion(ctx.user.id, comp.exerciseId, input.date, false, 0);
        }

        await upsertDailyProgress(ctx.user.id, input.date, dayOfWeek, 0, false);
        return { success: true };
      }),

    updateDayNotes: protectedProcedure
      .input(z.object({ date: z.string(), notes: z.string() }))
      .mutation(async ({ ctx, input }) => {
        return await updateDayNotes(ctx.user.id, input.date, input.notes);
      }),

    updateExerciseNotes: protectedProcedure
      .input(z.object({ exerciseId: z.number(), notes: z.string() }))
      .mutation(async ({ ctx, input }) => {
        return await updateExerciseNotes(ctx.user.id, input.exerciseId, input.notes);
      }),

    getGlobalStats: protectedProcedure.query(async ({ ctx }) => {
      return await getGlobalStats(ctx.user.id);
    }),

    getReportData: protectedProcedure.query(async ({ ctx }) => {
      const stats = await getGlobalStats(ctx.user.id);
      const now = new Date();
      const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
      
      const history = await getMonthlyProgress(ctx.user.id, now.toISOString().substring(0, 7));
      const measurements = await getBodyMeasurements(ctx.user.id);
      const metrics = await getBodyMetrics(ctx.user.id);
      const achievements = await getUserAchievements(ctx.user.id);
      
      // Get nutrition for the current month for averages
      const db = await getDb();
      let nutritionHistory: any[] = [];
      if (db) {
        nutritionHistory = await db
          .select()
          .from(dailyNutrition)
          .where(and(
            eq(dailyNutrition.userId, ctx.user.id),
            gte(dailyNutrition.date, firstDayOfMonth)
          ));
      }
      
      return {
        stats,
        history,
        measurements,
        metrics,
        achievements,
        nutritionHistory
      };
    }),
  }),

  // Streak tracking
  streak: router({
    // Get user's streak
    getStreak: protectedProcedure.query(async ({ ctx }) => {
      const streak = await getUserStreak(ctx.user.id);
      return streak || { currentStreak: 0, longestStreak: 0, lastWorkoutDate: null };
    }),

    // Update streak (called when workout is completed)
    updateStreak: protectedProcedure
      .input(z.object({ date: z.string() }))
      .mutation(async ({ ctx, input }) => {
        await handleStreakUpdate(ctx.user.id, input.date);
        return { success: true };
      }),
  }),

  // Achievements
  achievements: router({
    // Get user's achievements
    getAchievements: protectedProcedure.query(async ({ ctx }) => {
      return await getUserAchievements(ctx.user.id);
    }),
  }),

  // User settings
  settings: router({
    // Get user settings
    getSettings: protectedProcedure.query(async ({ ctx }) => {
      const settings = await getUserSettings(ctx.user.id);
      return settings || { theme: 'dark', notificationsEnabled: true, soundEnabled: true, fitnessGoal: 'General Fitness' };
    }),

    // Update user settings
    updateSettings: protectedProcedure
      .input(z.object({
        theme: z.enum(['light', 'dark']).optional(),
        notificationsEnabled: z.boolean().optional(),
        soundEnabled: z.boolean().optional(),
        reminderTime: z.string().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const current = await getUserSettings(ctx.user.id);
        return await upsertUserSettings(
          ctx.user.id,
          input.theme || current?.theme || 'dark',
          input.notificationsEnabled !== undefined ? input.notificationsEnabled : current?.notificationsEnabled ?? true,
          input.soundEnabled !== undefined ? input.soundEnabled : current?.soundEnabled ?? true,
          input.reminderTime || current?.reminderTime || undefined
        );
      }),

    updateGoal: protectedProcedure
      .input(z.object({ goal: z.string() }))
      .mutation(async ({ ctx, input }) => {
        return await updateFitnessGoal(ctx.user.id, input.goal);
      }),
  }),

  // Nutrition tracker
  nutrition: router({
    getDailyMeals: protectedProcedure
      .input(z.object({ date: z.string() }))
      .query(async ({ ctx, input }) => {
        return await getMealsByDate(ctx.user.id, input.date);
      }),

    getDailyNutrition: protectedProcedure
      .input(z.object({ date: z.string() }))
      .query(async ({ ctx, input }) => {
        const nutrition = await getDailyNutrition(ctx.user.id, input.date);
        return nutrition || {
          totalCalories: 0,
          totalProtein: 0,
          totalCarbs: 0,
          totalFats: 0,
          targetCalories: 3200,
          targetProtein: 210,
        };
      }),

    addQuickProtein: protectedProcedure
      .input(z.object({ date: z.string(), amount: z.number() }))
      .mutation(async ({ ctx, input }) => {
        return await dbAddQuickProtein(ctx.user.id, input.date, input.amount);
      }),

    addMeal: protectedProcedure
      .input(z.object({
        date: z.string(),
        mealName: z.string(),
        time: z.string().optional(),
        calories: z.number(),
        protein: z.number(),
        carbs: z.number(),
        fats: z.number(),
        description: z.string().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const meal = await dbAddMeal({
          userId: ctx.user.id,
          date: input.date,
          mealName: input.mealName,
          time: input.time,
          calories: input.calories,
          protein: input.protein as any,
          carbs: input.carbs as any,
          fats: input.fats as any,
          description: input.description,
        });

        // Update daily totals
        const userMeals = await getMealsByDate(ctx.user.id, input.date);
        const totals = userMeals.reduce((acc: any, m: any) => ({
          totalCalories: acc.totalCalories + m.calories,
          totalProtein: Number(acc.totalProtein) + Number(m.protein),
          totalCarbs: Number(acc.totalCarbs) + Number(m.carbs),
          totalFats: Number(acc.totalFats) + Number(m.fats),
        }), { totalCalories: 0, totalProtein: 0, totalCarbs: 0, totalFats: 0 });

        await upsertDailyNutrition(ctx.user.id, input.date, totals as any);

        return meal;
      }),

    deleteMeal: protectedProcedure
      .input(z.object({
        mealId: z.number(),
        date: z.string(),
      }))
      .mutation(async ({ ctx, input }) => {
        const result = await dbDeleteMeal(input.mealId);
        
        // Update daily totals
        const userMeals = await getMealsByDate(ctx.user.id, input.date);
        const totals = userMeals.reduce((acc: any, m: any) => ({
          totalCalories: acc.totalCalories + m.calories,
          totalProtein: Number(acc.totalProtein) + Number(m.protein),
          totalCarbs: Number(acc.totalCarbs) + Number(m.carbs),
          totalFats: Number(acc.totalFats) + Number(m.fats),
        }), { totalCalories: 0, totalProtein: 0, totalCarbs: 0, totalFats: 0 });

        await upsertDailyNutrition(ctx.user.id, input.date, totals as any);
        
        return result;
      }),

    updateMeal: protectedProcedure
      .input(z.object({
        mealId: z.number(),
        date: z.string(),
        mealName: z.string().optional(),
        time: z.string().optional(),
        calories: z.number(),
        protein: z.number(),
        carbs: z.number(),
        fats: z.number(),
        description: z.string().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const { mealId, ...updateData } = input;
        const db = await getDb();
        if (db) {
          // Update meal in DB
          await db.update(meals).set(updateData as any).where(eq(meals.id, mealId));
        }

        // Update daily totals
        const userMeals = await getMealsByDate(ctx.user.id, input.date);
        const totals = userMeals.reduce((acc: any, m: any) => ({
          totalCalories: acc.totalCalories + m.calories,
          totalProtein: Number(acc.totalProtein) + Number(m.protein),
          totalCarbs: Number(acc.totalCarbs) + Number(m.carbs),
          totalFats: Number(acc.totalFats) + Number(m.fats),
        }), { totalCalories: 0, totalProtein: 0, totalCarbs: 0, totalFats: 0 });

        await upsertDailyNutrition(ctx.user.id, input.date, totals as any);

        return { success: true };
      }),

    updateNutritionTargets: protectedProcedure
      .input(z.object({
        date: z.string(),
        targetCalories: z.number(),
        targetProtein: z.number(),
      }))
      .mutation(async ({ ctx, input }) => {
        return await upsertDailyNutrition(ctx.user.id, input.date, {
          targetCalories: input.targetCalories,
          targetProtein: input.targetProtein,
        } as any);
      }),
  }),

  // Body Metrics
  metrics: router({
    getHistory: protectedProcedure.query(async ({ ctx }) => {
      return await getBodyMetrics(ctx.user.id);
    }),

    add: protectedProcedure
      .input(z.object({
        date: z.string(),
        weight: z.number(),
        bodyFatPercentage: z.number().optional(),
        muscleMass: z.number().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        return await addBodyMetric({
          userId: ctx.user.id,
          ...input,
          weight: input.weight.toString(),
          bodyFatPercentage: input.bodyFatPercentage?.toString(),
          muscleMass: input.muscleMass?.toString(),
        });
      }),

    addMeasurement: protectedProcedure
      .input(z.object({
        date: z.string(),
        chest: z.number(),
        waist: z.number(),
        arms: z.number(),
        shoulders: z.number(),
        thighs: z.number(),
      }))
      .mutation(async ({ ctx, input }) => {
        return await addBodyMeasurement({
          userId: ctx.user.id,
          ...input,
          chest: input.chest.toString(),
          waist: input.waist.toString(),
          arms: input.arms.toString(),
          shoulders: input.shoulders.toString(),
          thighs: input.thighs.toString(),
        });
      }),

    getMeasurements: protectedProcedure.query(async ({ ctx }) => {
      return await getBodyMeasurements(ctx.user.id);
    }),

    addPhoto: protectedProcedure
      .input(z.object({
        date: z.string(),
        url: z.string(),
        category: z.enum(["Front", "Side", "Back"]),
      }))
      .mutation(async ({ ctx, input }) => {
        return await addProgressPhoto({
          userId: ctx.user.id,
          ...input,
        });
      }),

    getPhotos: protectedProcedure.query(async ({ ctx }) => {
      return await getProgressPhotos(ctx.user.id);
    }),
  }),

  // Water intake
  water: router({
    getDaily: protectedProcedure
      .input(z.object({ date: z.string() }))
      .query(async ({ ctx, input }) => {
        const result = await getWaterIntake(ctx.user.id, input.date);
        return result || { amountMl: 0, targetMl: 3000 };
      }),

    add: protectedProcedure
      .input(z.object({
        date: z.string(),
        amountMl: z.number(),
      }))
      .mutation(async ({ ctx, input }) => {
        return await addWaterIntake(ctx.user.id, input.date, input.amountMl);
      }),
  }),
});

export type AppRouter = typeof appRouter;
export { appRouter };
