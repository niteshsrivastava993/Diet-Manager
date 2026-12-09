import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import { ExerciseLogModel, ExerciseTodaySummary } from '../models/ExerciseLog';
import { UserModel } from '../models/User';
import { SUPPORTED_ACTIVITIES, calculateExerciseCalories } from '../utils/calculations';

// Rapid double-submission protection cache
// Map of userId -> { timestamp: number, activity: string, duration: number }
const recentSubmissions = new Map<string, { timestamp: number; activity: string; duration: number }>();

function isRapidDuplicate(userId: string, activity: string, duration: number): boolean {
  const now = Date.now();
  const last = recentSubmissions.get(userId);
  if (
    last &&
    last.activity === activity &&
    last.duration === duration &&
    now - last.timestamp < 350
  ) {
    return true;
  }
  recentSubmissions.set(userId, { timestamp: now, activity, duration });
  return false;
}

/**
 * Helper to compute today's exercise summary for an authenticated user
 */
async function computeTodaySummary(userId: string, targetDate?: string): Promise<ExerciseTodaySummary> {
  const dateStr = targetDate || new Date().toISOString().split('T')[0];
  const logs = await ExerciseLogModel.findToday(userId, dateStr);

  const user = await UserModel.findById(userId);
  // Default active burn target: 500 kcal
  const targetCalories = (user as any)?.exerciseCalorieTarget || (user as any)?.exerciseTarget || 500;

  const totalCaloriesBurned = logs.reduce((sum, log) => sum + (log.caloriesBurned || 0), 0);
  const totalDurationMin = logs.reduce((sum, log) => sum + (log.duration || log.durationMin || 0), 0);
  const percentage = targetCalories > 0 ? Math.round((totalCaloriesBurned / targetCalories) * 100) : 0;
  const remainingCalories = Math.max(0, targetCalories - totalCaloriesBurned);

  return {
    date: dateStr,
    totalCaloriesBurned,
    totalDurationMin,
    targetCalories,
    percentage,
    remainingCalories,
    count: logs.length,
    logs,
  };
}

/**
 * @desc    Get today's exercise summary and logs for authenticated user
 * @route   GET /api/exercises/today
 * @access  Protected
 */
export async function getTodayExercise(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const userId = String(req.user._id || req.user.id);
    const dateQuery = typeof req.query.date === 'string' ? req.query.date : undefined;

    const summary = await computeTodaySummary(userId, dateQuery);

    res.json({
      success: true,
      data: summary,
    });
  } catch (error) {
    console.error('Error in getTodayExercise:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve today’s exercise activities',
      error: (error as Error).message,
    });
  }
}

/**
 * @desc    Get full exercise history for authenticated user
 * @route   GET /api/exercises/history
 * @access  Protected
 */
export async function getExerciseHistory(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const userId = String(req.user._id || req.user.id);
    const limit = parseInt(req.query.limit as string) || 60;

    const allLogs = await ExerciseLogModel.findByUser(userId);
    const sliced = allLogs.slice(0, limit);

    res.json({
      success: true,
      data: sliced,
      count: sliced.length,
    });
  } catch (error) {
    console.error('Error in getExerciseHistory:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve exercise history',
      error: (error as Error).message,
    });
  }
}

/**
 * @desc    Log a new physical exercise session for authenticated user
 * @route   POST /api/exercises
 * @access  Protected
 */
export async function createExercise(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const userId = String(req.user._id || req.user.id);
    const { activity, duration, date, time } = req.body;

    // 1. Validation: Activity
    if (!activity || typeof activity !== 'string') {
      res.status(400).json({
        success: false,
        message: 'Activity is required and must be a valid text string.',
      });
      return;
    }

    const trimmedActivity = activity.trim();
    const matchedActivity = SUPPORTED_ACTIVITIES.find(
      a => a.toLowerCase() === trimmedActivity.toLowerCase()
    );

    if (!matchedActivity) {
      res.status(400).json({
        success: false,
        message: `Invalid activity "${trimmedActivity}". Supported activities are: ${SUPPORTED_ACTIVITIES.join(', ')}.`,
      });
      return;
    }

    // 2. Validation: Duration
    const durationNum = Number(duration);
    if (isNaN(durationNum) || durationNum <= 0) {
      res.status(400).json({
        success: false,
        message: 'Duration must be a positive number of minutes.',
      });
      return;
    }

    if (durationNum > 1440) {
      res.status(400).json({
        success: false,
        message: 'Duration cannot exceed 1440 minutes (24 hours).',
      });
      return;
    }

    // 3. Validation: Date (if provided)
    let finalDate = date;
    if (finalDate) {
      const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
      if (!dateRegex.test(finalDate) || isNaN(Date.parse(finalDate))) {
        res.status(400).json({
          success: false,
          message: 'Invalid date format. Expected YYYY-MM-DD.',
        });
        return;
      }
    } else {
      finalDate = new Date().toISOString().split('T')[0];
    }

    // 4. Double-click debounce check
    if (isRapidDuplicate(userId, matchedActivity, durationNum)) {
      const existingSummary = await computeTodaySummary(userId, finalDate);
      res.status(200).json({
        success: true,
        data: {
          log: existingSummary.logs[0] || null,
          summary: existingSummary,
        },
        message: 'Duplicate submission debounced.',
      });
      return;
    }

    // 5. Deterministic Calorie Calculation
    const user = await UserModel.findById(userId);
    const userWeight = user?.weight || 70;
    const calculatedCalories = calculateExerciseCalories(matchedActivity, durationNum, userWeight);

    // 6. Create Record
    const createdLog = await ExerciseLogModel.create({
      userId,
      activity: matchedActivity,
      duration: durationNum,
      caloriesBurned: calculatedCalories,
      date: finalDate,
      time: time || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    });

    const summary = await computeTodaySummary(userId, finalDate);

    res.status(201).json({
      success: true,
      data: {
        log: createdLog,
        summary,
      },
      message: `Successfully logged ${durationNum} min of ${matchedActivity} (+${calculatedCalories} kcal)`,
    });
  } catch (error) {
    console.error('Error in createExercise:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to record workout',
      error: (error as Error).message,
    });
  }
}

/**
 * @desc    Update an existing exercise log
 * @route   PUT /api/exercises/:id
 * @access  Protected
 */
export async function updateExercise(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const userId = String(req.user._id || req.user.id);
    const { id } = req.params;

    if (!id) {
      res.status(400).json({ success: false, message: 'Exercise log ID is required' });
      return;
    }

    // Verify ownership
    const existing = await ExerciseLogModel.findById(id, userId);
    if (!existing) {
      res.status(404).json({
        success: false,
        message: 'Exercise record not found or does not belong to your account',
      });
      return;
    }

    const { activity, duration, date, time } = req.body;
    const updates: Partial<{
      activity: string;
      duration: number;
      caloriesBurned: number;
      date: string;
      time: string;
    }> = {};

    let targetActivity = existing.activity;
    if (activity !== undefined) {
      const trimmed = String(activity).trim();
      const matched = SUPPORTED_ACTIVITIES.find(a => a.toLowerCase() === trimmed.toLowerCase());
      if (!matched) {
        res.status(400).json({
          success: false,
          message: `Invalid activity "${trimmed}". Supported activities are: ${SUPPORTED_ACTIVITIES.join(', ')}.`,
        });
        return;
      }
      targetActivity = matched;
      updates.activity = matched;
    }

    let targetDuration = existing.duration;
    if (duration !== undefined) {
      const durNum = Number(duration);
      if (isNaN(durNum) || durNum <= 0) {
        res.status(400).json({
          success: false,
          message: 'Duration must be a positive number of minutes.',
        });
        return;
      }
      if (durNum > 1440) {
        res.status(400).json({
          success: false,
          message: 'Duration cannot exceed 1440 minutes (24 hours).',
        });
        return;
      }
      targetDuration = durNum;
      updates.duration = durNum;
    }

    if (date !== undefined) {
      const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
      if (!dateRegex.test(date) || isNaN(Date.parse(date))) {
        res.status(400).json({
          success: false,
          message: 'Invalid date format. Expected YYYY-MM-DD.',
        });
        return;
      }
      updates.date = date;
    }

    if (time !== undefined) {
      updates.time = String(time);
    }

    // Recalculate calories burned if activity or duration changed
    if (updates.activity !== undefined || updates.duration !== undefined) {
      const user = await UserModel.findById(userId);
      const userWeight = user?.weight || 70;
      updates.caloriesBurned = calculateExerciseCalories(targetActivity, targetDuration, userWeight);
    }

    const updatedLog = await ExerciseLogModel.update(id, userId, updates);
    if (!updatedLog) {
      res.status(404).json({
        success: false,
        message: 'Could not update exercise record',
      });
      return;
    }

    const targetDate = updates.date || existing.date;
    const summary = await computeTodaySummary(userId, targetDate);

    res.json({
      success: true,
      data: {
        log: updatedLog,
        summary,
      },
      message: 'Exercise record updated successfully',
    });
  } catch (error) {
    console.error('Error in updateExercise:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update exercise log',
      error: (error as Error).message,
    });
  }
}

/**
 * @desc    Delete an exercise log
 * @route   DELETE /api/exercises/:id
 * @access  Protected
 */
export async function deleteExercise(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const userId = String(req.user._id || req.user.id);
    const { id } = req.params;

    if (!id) {
      res.status(400).json({ success: false, message: 'Exercise log ID is required' });
      return;
    }

    const existing = await ExerciseLogModel.findById(id, userId);
    if (!existing) {
      res.status(404).json({
        success: false,
        message: 'Exercise record not found or does not belong to your account',
      });
      return;
    }

    const deleted = await ExerciseLogModel.delete(id, userId);
    if (!deleted) {
      res.status(500).json({
        success: false,
        message: 'Failed to delete workout record',
      });
      return;
    }

    const summary = await computeTodaySummary(userId);

    res.json({
      success: true,
      data: {
        summary,
        deletedId: id,
      },
      message: 'Workout record deleted successfully',
    });
  } catch (error) {
    console.error('Error in deleteExercise:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete exercise log',
      error: (error as Error).message,
    });
  }
}
