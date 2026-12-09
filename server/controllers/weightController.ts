import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import { WeightLogModel } from '../models/WeightLog';
import { UserModel } from '../models/User';
import { calculateGoalProgress, GoalType } from '../utils/calculations';

/**
 * @desc    Get all weight history records for authenticated user
 * @route   GET /api/weights
 * @access  Protected
 */
export async function getWeightHistory(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const userId = req.user._id || req.user.id;
    const records = await WeightLogModel.findByUser(String(userId));

    res.json({
      success: true,
      count: records.length,
      data: records,
    });
  } catch (error) {
    console.error('Error in getWeightHistory:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve weight history',
      error: (error as Error).message,
    });
  }
}

/**
 * @desc    Log a new weight entry for authenticated user
 * @route   POST /api/weights
 * @access  Protected
 */
export async function createWeightEntry(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const userId = String(req.user._id || req.user.id);
    const { weight, date, notes } = req.body;

    // Validate weight input
    const weightNum = Number(weight);
    if (isNaN(weightNum) || !isFinite(weightNum)) {
      res.status(400).json({
        success: false,
        message: 'Weight must be a valid numeric value',
      });
      return;
    }

    if (weightNum < 20 || weightNum > 400) {
      res.status(400).json({
        success: false,
        message: 'Weight must be a realistic value between 20 kg and 400 kg',
      });
      return;
    }

    // Validate date format (optional, default to today)
    let entryDate = date;
    if (!entryDate || typeof entryDate !== 'string') {
      entryDate = new Date().toISOString().split('T')[0];
    } else {
      entryDate = entryDate.trim().split('T')[0];
    }

    // Create weight log entry
    const newEntry = await WeightLogModel.create({
      userId,
      weight: Math.round(weightNum * 10) / 10,
      date: entryDate,
      notes: typeof notes === 'string' ? notes.trim() : '',
    });

    // Update user's current weight in profile
    await UserModel.updateProfile(userId, {
      weight: Math.round(weightNum * 10) / 10,
    });

    // Fetch user and updated goal progress
    const updatedUser = await UserModel.findById(userId);
    const earliestWeight = (await WeightLogModel.getEarliestWeight(userId)) ?? updatedUser?.weight;
    const startingWeight = updatedUser?.startingWeight || earliestWeight || updatedUser?.weight || 64.2;

    const goalProgress = calculateGoalProgress(
      updatedUser?.weight || weightNum,
      updatedUser?.targetWeight || 60.0,
      startingWeight,
      (updatedUser?.goal as GoalType) || 'Weight Loss'
    );

    res.status(201).json({
      success: true,
      message: 'Weight logged successfully',
      data: newEntry,
      currentWeight: updatedUser?.weight || weightNum,
      goal: {
        currentWeight: updatedUser?.weight || weightNum,
        targetWeight: updatedUser?.targetWeight || 60.0,
        startingWeight,
        goalType: updatedUser?.goal || 'Weight Loss',
        progressPercentage: goalProgress.progressPercentage,
        remainingWeight: goalProgress.remainingWeight,
        statusText: goalProgress.statusText,
        isCompleted: goalProgress.isCompleted,
      },
    });
  } catch (error) {
    console.error('Error in createWeightEntry:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to record weight entry',
      error: (error as Error).message,
    });
  }
}

/**
 * @desc    Update existing weight entry
 * @route   PUT /api/weights/:id
 * @access  Protected
 */
export async function updateWeightEntry(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const userId = String(req.user._id || req.user.id);
    const { id } = req.params;
    const { weight, date, notes } = req.body;

    const existing = await WeightLogModel.findById(id, userId);
    if (!existing) {
      res.status(404).json({
        success: false,
        message: 'Weight entry not found or unauthorized to modify',
      });
      return;
    }

    const updates: { weight?: number; date?: string; notes?: string } = {};

    if (weight !== undefined) {
      const weightNum = Number(weight);
      if (isNaN(weightNum) || !isFinite(weightNum) || weightNum < 20 || weightNum > 400) {
        res.status(400).json({
          success: false,
          message: 'Weight must be between 20 kg and 400 kg',
        });
        return;
      }
      updates.weight = Math.round(weightNum * 10) / 10;
    }

    if (date !== undefined && typeof date === 'string') {
      updates.date = date.trim().split('T')[0];
    }

    if (notes !== undefined && typeof notes === 'string') {
      updates.notes = notes.trim();
    }

    const updated = await WeightLogModel.update(id, userId, updates);

    // Sync latest weigh-in to user profile
    const latestWeight = await WeightLogModel.getLatestWeight(userId);
    if (latestWeight) {
      await UserModel.updateProfile(userId, { weight: latestWeight });
    }

    res.json({
      success: true,
      message: 'Weight entry updated successfully',
      data: updated,
    });
  } catch (error) {
    console.error('Error in updateWeightEntry:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update weight entry',
      error: (error as Error).message,
    });
  }
}

/**
 * @desc    Delete weight entry
 * @route   DELETE /api/weights/:id
 * @access  Protected
 */
export async function deleteWeightEntry(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const userId = String(req.user._id || req.user.id);
    const { id } = req.params;

    const existing = await WeightLogModel.findById(id, userId);
    if (!existing) {
      res.status(404).json({
        success: false,
        message: 'Weight record not found or unauthorized to delete',
      });
      return;
    }

    await WeightLogModel.delete(id, userId);

    // Update user profile to the next latest weight if available
    const latestWeight = await WeightLogModel.getLatestWeight(userId);
    if (latestWeight) {
      await UserModel.updateProfile(userId, { weight: latestWeight });
    }

    res.json({
      success: true,
      message: 'Weight entry deleted successfully',
    });
  } catch (error) {
    console.error('Error in deleteWeightEntry:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete weight entry',
      error: (error as Error).message,
    });
  }
}

/**
 * @desc    Get current user goal data and dynamic progress
 * @route   GET /api/goals
 * @access  Protected
 */
export async function getCurrentGoal(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const userId = String(req.user._id || req.user.id);
    const user = await UserModel.findById(userId);

    if (!user) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }

    const earliestWeight = await WeightLogModel.getEarliestWeight(userId);
    const startingWeight = user.startingWeight || earliestWeight || user.weight || 64.2;
    const currentWeight = user.weight || 64.2;
    const targetWeight = user.targetWeight || 60.0;
    const goalType = (user.goal as GoalType) || 'Weight Loss';

    const goalProgress = calculateGoalProgress(
      currentWeight,
      targetWeight,
      startingWeight,
      goalType
    );

    res.json({
      success: true,
      data: {
        currentWeight,
        targetWeight,
        startingWeight,
        goalType,
        bmi: user.bmi,
        dailyCalorieTarget: user.dailyCalorieTarget,
        progressPercentage: goalProgress.progressPercentage,
        remainingWeight: goalProgress.remainingWeight,
        statusText: goalProgress.statusText,
        isCompleted: goalProgress.isCompleted,
        dailyStreak: 14,
        proteinTarget: 130,
        carbsTarget: 220,
        fatTarget: 65,
        waterTargetMl: user.waterTarget || 3000,
        exerciseCalorieTarget: 500,
      },
    });
  } catch (error) {
    console.error('Error in getCurrentGoal:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to load goal metrics',
      error: (error as Error).message,
    });
  }
}

/**
 * @desc    Update current user goal parameters
 * @route   PUT /api/goals
 * @access  Protected
 */
export async function updateGoal(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const userId = String(req.user._id || req.user.id);
    const { currentWeight, targetWeight, goalType, startingWeight } = req.body;

    const updates: any = {};

    if (currentWeight !== undefined) {
      const curNum = Number(currentWeight);
      if (isNaN(curNum) || curNum < 20 || curNum > 400) {
        res.status(400).json({ success: false, message: 'Current weight must be between 20 kg and 400 kg' });
        return;
      }
      updates.weight = Math.round(curNum * 10) / 10;
    }

    if (targetWeight !== undefined) {
      const tgtNum = Number(targetWeight);
      if (isNaN(tgtNum) || tgtNum < 20 || tgtNum > 400) {
        res.status(400).json({ success: false, message: 'Target weight must be between 20 kg and 400 kg' });
        return;
      }
      updates.targetWeight = Math.round(tgtNum * 10) / 10;
    }

    const validGoals: GoalType[] = ['Weight Loss', 'Maintain Weight', 'Weight Gain'];
    if (goalType !== undefined) {
      if (!validGoals.includes(goalType)) {
        res.status(400).json({
          success: false,
          message: 'Invalid goal type. Allowed: Weight Loss, Maintain Weight, Weight Gain',
        });
        return;
      }
      updates.goal = goalType;
    }

    if (startingWeight !== undefined) {
      const startNum = Number(startingWeight);
      if (!isNaN(startNum) && startNum >= 20 && startNum <= 400) {
        updates.startingWeight = Math.round(startNum * 10) / 10;
      }
    }

    if (req.body.waterTargetMl !== undefined || req.body.waterTarget !== undefined) {
      const waterNum = Number(req.body.waterTargetMl || req.body.waterTarget);
      if (!isNaN(waterNum) && waterNum >= 500 && waterNum <= 10000) {
        updates.waterTarget = Math.round(waterNum);
      }
    }

    const updatedUser = await UserModel.updateProfile(userId, updates);
    if (!updatedUser) {
      res.status(404).json({ success: false, message: 'User profile not found' });
      return;
    }

    // If current weight was updated, also append a weight entry if none exists for today
    if (updates.weight !== undefined) {
      const today = new Date().toISOString().split('T')[0];
      const todayWeights = await WeightLogModel.findByUser(userId);
      const existingToday = todayWeights.find(w => w.date === today);
      if (!existingToday) {
        await WeightLogModel.create({
          userId,
          weight: updates.weight,
          date: today,
          notes: 'Goal adjustment weigh-in',
        });
      }
    }

    const earliestWeight = await WeightLogModel.getEarliestWeight(userId);
    const finalStart = updatedUser.startingWeight || earliestWeight || updatedUser.weight || 64.2;
    const finalCur = updatedUser.weight || 64.2;
    const finalTgt = updatedUser.targetWeight || 60.0;
    const finalGoal = (updatedUser.goal as GoalType) || 'Weight Loss';

    const goalProgress = calculateGoalProgress(
      finalCur,
      finalTgt,
      finalStart,
      finalGoal
    );

    res.json({
      success: true,
      message: 'Goal parameters updated successfully',
      data: {
        currentWeight: finalCur,
        targetWeight: finalTgt,
        startingWeight: finalStart,
        goalType: finalGoal,
        bmi: updatedUser.bmi,
        dailyCalorieTarget: updatedUser.dailyCalorieTarget,
        progressPercentage: goalProgress.progressPercentage,
        remainingWeight: goalProgress.remainingWeight,
        statusText: goalProgress.statusText,
        isCompleted: goalProgress.isCompleted,
        waterTargetMl: updatedUser.waterTarget || 3000,
      },
      user: typeof updatedUser.toJSON === 'function' ? updatedUser.toJSON() : updatedUser,
    });
  } catch (error) {
    console.error('Error in updateGoal:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update goal parameters',
      error: (error as Error).message,
    });
  }
}
