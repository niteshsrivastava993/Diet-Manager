import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import { MealModel } from '../models/Meal';
import { WaterLogModel } from '../models/WaterLog';
import { ExerciseLogModel } from '../models/ExerciseLog';
import { WeightLogModel } from '../models/WeightLog';

/**
 * Returns the last 7 dates in chronological order (ending today)
 * Formatted strictly as YYYY-MM-DD avoiding timezone offsets
 */
export function getLast7Dates(): string[] {
  const dates: string[] = [];
  const now = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    dates.push(`${year}-${month}-${day}`);
  }
  return dates;
}

export interface DailyCalorieReport {
  date: string;
  caloriesConsumed: number;
  dailyCalorieTarget: number;
  mealCount: number;
}

export interface DailyWaterReport {
  date: string;
  totalWaterMl: number;
  waterTargetMl: number;
  hydrationPercentage: number;
  logCount: number;
}

export interface DailyExerciseReport {
  date: string;
  caloriesBurned: number;
  durationMinutes: number;
  sessionCount: number;
}

export interface DailyConsistencyReport {
  date: string;
  mealsCompleted: boolean;
  waterCompleted: boolean;
  exerciseCompleted: boolean;
  dayScore: number;
}

export interface WeeklyReportResponse {
  period: {
    startDate: string;
    endDate: string;
    dates: string[];
  };
  calories: {
    daily: DailyCalorieReport[];
    total: number;
    average: number;
    highestDay: { date: string; calories: number } | null;
    lowestDay: { date: string; calories: number } | null;
    averageTarget: number;
  };
  water: {
    daily: DailyWaterReport[];
    totalMl: number;
    averageMl: number;
    averagePercentage: number;
    bestDay: { date: string; totalWaterMl: number; percentage: number } | null;
  };
  exercise: {
    daily: DailyExerciseReport[];
    totalCaloriesBurned: number;
    totalDuration: number;
    totalSessions: number;
    averageDailyDuration: number;
    averageDailyBurn: number;
  };
  weight: {
    startingWeight: number | null;
    latestWeight: number | null;
    targetWeight: number | null;
    change: number | null;
    goalType: string;
    history: any[];
  };
  consistency: {
    score: number;
    explanation: string;
    daily: DailyConsistencyReport[];
  };
  summary: {
    averageCalories: number;
    averageWater: string;
    averageWaterMl: number;
    exerciseMinutes: number;
    caloriesBurned: number;
    weightChange: number | null;
    consistencyScore: number;
  };
}

/**
 * @desc    Get aggregated 7-day weekly report for authenticated user
 * @route   GET /api/reports/weekly
 * @access  Protected (derived strictly from req.user)
 */
export async function getWeeklyReport(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Not authorized, please log in',
      });
      return;
    }

    const userId = String(req.user._id || req.user.id);
    const user = req.user;

    // Targets from user profile
    const dailyCalorieTarget = Number(user.dailyCalorieTarget) || 2000;
    const waterTargetMl = Number(user.waterTarget || user.waterTargetMl) || 3000;
    const targetWeight = user.targetWeight !== undefined && user.targetWeight !== null ? Number(user.targetWeight) : null;
    const userStartingWeight = user.startingWeight !== undefined && user.startingWeight !== null 
      ? Number(user.startingWeight) 
      : (user.weight !== undefined && user.weight !== null ? Number(user.weight) : null);
    const goalType = user.goal || 'Weight Loss';

    // Date range: 7 days ending today
    const last7Dates = getLast7Dates();
    const startDate = last7Dates[0];
    const endDate = last7Dates[last7Dates.length - 1];

    // Concurrently fetch records isolated to authenticated user
    const [meals, waterLogs, exerciseLogs, weightLogs] = await Promise.all([
      MealModel.findByUserAndDateRange(userId, startDate, endDate),
      WaterLogModel.findByUserAndDateRange(userId, startDate, endDate),
      ExerciseLogModel.findByUserAndDateRange(userId, startDate, endDate),
      WeightLogModel.findByUser(userId),
    ]);

    // 1. Calories aggregation
    const caloriesDaily: DailyCalorieReport[] = last7Dates.map(date => {
      const dayMeals = meals.filter(m => m.date === date);
      const caloriesConsumed = dayMeals.reduce((sum, m) => sum + (Number(m.calories) || 0), 0);
      return {
        date,
        caloriesConsumed,
        dailyCalorieTarget,
        mealCount: dayMeals.length,
      };
    });

    const totalCaloriesConsumed = caloriesDaily.reduce((sum, d) => sum + d.caloriesConsumed, 0);
    const averageCalories = Math.round(totalCaloriesConsumed / 7);

    const nonZeroCalDays = caloriesDaily.filter(d => d.caloriesConsumed > 0);
    let highestCalDay: { date: string; calories: number } | null = null;
    let lowestCalDay: { date: string; calories: number } | null = null;

    if (nonZeroCalDays.length > 0) {
      const sortedByCal = [...nonZeroCalDays].sort((a, b) => b.caloriesConsumed - a.caloriesConsumed);
      highestCalDay = { date: sortedByCal[0].date, calories: sortedByCal[0].caloriesConsumed };
      lowestCalDay = { date: sortedByCal[sortedByCal.length - 1].date, calories: sortedByCal[sortedByCal.length - 1].caloriesConsumed };
    }

    // 2. Water aggregation
    const waterDaily: DailyWaterReport[] = last7Dates.map(date => {
      const dayLogs = waterLogs.filter(w => w.date === date);
      const totalWaterMl = dayLogs.reduce((sum, w) => sum + (Number(w.amount) || 0), 0);
      const hydrationPercentage = waterTargetMl > 0
        ? Math.min(100, Math.max(0, Math.round((totalWaterMl / waterTargetMl) * 100)))
        : 0;
      return {
        date,
        totalWaterMl,
        waterTargetMl,
        hydrationPercentage,
        logCount: dayLogs.length,
      };
    });

    const totalWaterMl = waterDaily.reduce((sum, d) => sum + d.totalWaterMl, 0);
    const averageWaterMl = Math.round(totalWaterMl / 7);
    const averageHydrationPercentage = Math.round(waterDaily.reduce((sum, d) => sum + d.hydrationPercentage, 0) / 7);

    const nonZeroWaterDays = waterDaily.filter(d => d.totalWaterMl > 0);
    let bestWaterDay: { date: string; totalWaterMl: number; percentage: number } | null = null;

    if (nonZeroWaterDays.length > 0) {
      const sortedByWater = [...nonZeroWaterDays].sort((a, b) => b.totalWaterMl - a.totalWaterMl);
      bestWaterDay = {
        date: sortedByWater[0].date,
        totalWaterMl: sortedByWater[0].totalWaterMl,
        percentage: sortedByWater[0].hydrationPercentage,
      };
    }

    // 3. Exercise aggregation
    const exerciseDaily: DailyExerciseReport[] = last7Dates.map(date => {
      const dayLogs = exerciseLogs.filter(e => e.date === date);
      const caloriesBurned = dayLogs.reduce((sum, e) => sum + (Number(e.caloriesBurned) || 0), 0);
      const durationMinutes = dayLogs.reduce((sum, e) => sum + (Number(e.duration || e.durationMin) || 0), 0);
      return {
        date,
        caloriesBurned,
        durationMinutes,
        sessionCount: dayLogs.length,
      };
    });

    const totalCaloriesBurned = exerciseDaily.reduce((sum, d) => sum + d.caloriesBurned, 0);
    const totalDuration = exerciseDaily.reduce((sum, d) => sum + d.durationMinutes, 0);
    const totalSessions = exerciseDaily.reduce((sum, d) => sum + d.sessionCount, 0);
    const averageDailyDuration = Math.round(totalDuration / 7);
    const averageDailyBurn = Math.round(totalCaloriesBurned / 7);

    // 4. Consistency score calculation
    let totalPointsEarned = 0;
    const consistencyDaily: DailyConsistencyReport[] = last7Dates.map((date, idx) => {
      const mealDone = caloriesDaily[idx].mealCount > 0;
      const waterFraction = waterDaily[idx].waterTargetMl > 0 
        ? Math.min(1, waterDaily[idx].totalWaterMl / waterDaily[idx].waterTargetMl)
        : (waterDaily[idx].totalWaterMl > 0 ? 1 : 0);
      const waterDone = waterDaily[idx].totalWaterMl >= waterDaily[idx].waterTargetMl;
      const exerciseDone = exerciseDaily[idx].sessionCount > 0;

      const mealPoints = mealDone ? 1 : 0;
      const exercisePoints = exerciseDone ? 1 : 0;
      const dayEarned = mealPoints + waterFraction + exercisePoints;
      totalPointsEarned += dayEarned;

      const dayScore = Math.round((dayEarned / 3) * 100);

      return {
        date,
        mealsCompleted: mealDone,
        waterCompleted: waterDone,
        exerciseCompleted: exerciseDone,
        dayScore,
      };
    });

    const maxPoints = 7 * 3; // 21
    const consistencyScore = Math.round((totalPointsEarned / maxPoints) * 100);

    // 5. Weight aggregation
    const chronologicalWeights = [...weightLogs].sort((a, b) => a.date.localeCompare(b.date));
    let startingWeight = userStartingWeight;
    let latestWeight = user.weight !== undefined && user.weight !== null ? Number(user.weight) : null;
    let weightChange: number | null = null;

    if (chronologicalWeights.length > 0) {
      if (startingWeight === null || startingWeight === undefined) {
        startingWeight = chronologicalWeights[0].weight;
      }
      latestWeight = chronologicalWeights[chronologicalWeights.length - 1].weight;
      weightChange = Math.round((latestWeight - startingWeight) * 10) / 10;
    } else if (startingWeight !== null && latestWeight !== null) {
      weightChange = Math.round((latestWeight - startingWeight) * 10) / 10;
    }

    // 6. Summary metrics
    const avgWaterLiters = (averageWaterMl / 1000).toFixed(2);

    const reportData: WeeklyReportResponse = {
      period: {
        startDate,
        endDate,
        dates: last7Dates,
      },
      calories: {
        daily: caloriesDaily,
        total: totalCaloriesConsumed,
        average: averageCalories,
        highestDay: highestCalDay,
        lowestDay: lowestCalDay,
        averageTarget: dailyCalorieTarget,
      },
      water: {
        daily: waterDaily,
        totalMl: totalWaterMl,
        averageMl: averageWaterMl,
        averagePercentage: averageHydrationPercentage,
        bestDay: bestWaterDay,
      },
      exercise: {
        daily: exerciseDaily,
        totalCaloriesBurned,
        totalDuration,
        totalSessions,
        averageDailyDuration,
        averageDailyBurn,
      },
      weight: {
        startingWeight,
        latestWeight,
        targetWeight,
        change: weightChange,
        goalType,
        history: weightLogs,
      },
      consistency: {
        score: consistencyScore,
        explanation: 'Based on your meal, hydration and exercise activity over the last 7 days.',
        daily: consistencyDaily,
      },
      summary: {
        averageCalories,
        averageWater: `${avgWaterLiters} L/day`,
        averageWaterMl,
        exerciseMinutes: totalDuration,
        caloriesBurned: totalCaloriesBurned,
        weightChange,
        consistencyScore,
      },
    };

    res.json({
      success: true,
      data: reportData,
    });
  } catch (error) {
    console.error('Error generating weekly report:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate weekly analytics report',
      error: (error as Error).message,
    });
  }
}
