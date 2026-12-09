import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import { WaterLogModel, DailyWaterSummary } from '../models/WaterLog';
import { UserModel } from '../models/User';

// Duplicate submission prevention cache for rapid button clicking
// Map of userId -> { timestamp: number, amount: number }
const recentSubmissions = new Map<string, { timestamp: number; amount: number }>();

function isRapidDuplicate(userId: string, amount: number): boolean {
  const now = Date.now();
  const last = recentSubmissions.get(userId);
  if (last && last.amount === amount && now - last.timestamp < 350) {
    return true;
  }
  recentSubmissions.set(userId, { timestamp: now, amount });
  return false;
}

/**
 * Helper to compute today's water summary
 */
async function computeTodaySummary(userId: string, targetDate?: string) {
  const dateStr = targetDate || new Date().toISOString().split('T')[0];
  const logs = await WaterLogModel.findToday(userId, dateStr);

  const user = await UserModel.findById(userId);
  const targetMl = user?.waterTarget || 3000;

  const totalMl = logs.reduce((sum, log) => sum + log.amount, 0);
  const percentage = targetMl > 0 ? Math.min(100, Math.max(0, Math.round((totalMl / targetMl) * 100))) : 0;
  const remainingMl = Math.max(0, targetMl - totalMl);

  const totalL = `${(totalMl / 1000).toFixed(2)} L`;
  const targetL = `${(targetMl / 1000).toFixed(2)} L`;
  const display = `${totalL} / ${targetL}`;

  return {
    date: dateStr,
    totalMl,
    targetMl,
    totalL,
    targetL,
    display,
    percentage,
    remainingMl,
    count: logs.length,
    logs,
  };
}

/**
 * @desc    Get today's water intake for authenticated user
 * @route   GET /api/water/today
 * @access  Protected
 */
export async function getTodayWater(req: AuthenticatedRequest, res: Response): Promise<void> {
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
    console.error('Error in getTodayWater:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve today’s water intake',
      error: (error as Error).message,
    });
  }
}

/**
 * @desc    Get water history grouped by day for authenticated user
 * @route   GET /api/water/history
 * @access  Protected
 */
export async function getWaterHistory(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const userId = String(req.user._id || req.user.id);
    const limitDays = req.query.limit ? Number(req.query.limit) : 30;

    const history = await WaterLogModel.getHistory(userId, isNaN(limitDays) ? 30 : limitDays);
    const rawLogs = await WaterLogModel.findByUser(userId);

    res.json({
      success: true,
      count: history.length,
      data: history,
      rawLogs,
    });
  } catch (error) {
    console.error('Error in getWaterHistory:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve water history',
      error: (error as Error).message,
    });
  }
}

/**
 * @desc    Log a new water entry for authenticated user
 * @route   POST /api/water
 * @access  Protected
 */
export async function createWaterLog(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const userId = String(req.user._id || req.user.id);
    const { amount, date, time, beverage } = req.body;

    // Validate amount
    const amountNum = Number(amount);
    if (isNaN(amountNum) || !isFinite(amountNum) || amountNum <= 0) {
      res.status(400).json({
        success: false,
        message: 'Water amount must be a positive number greater than 0 ml',
      });
      return;
    }

    if (amountNum > 5000) {
      res.status(400).json({
        success: false,
        message: 'Water amount cannot exceed 5000 ml in a single entry',
      });
      return;
    }

    // Validate date format if provided
    let targetDate = date;
    if (targetDate) {
      const parsed = new Date(targetDate);
      if (isNaN(parsed.getTime())) {
        res.status(400).json({
          success: false,
          message: 'Invalid date format. Expected YYYY-MM-DD',
        });
        return;
      }
    } else {
      targetDate = new Date().toISOString().split('T')[0];
    }

    // Guard against rapid duplicate double-clicks (< 350ms)
    if (isRapidDuplicate(userId, amountNum)) {
      // Return today's existing summary without double-recording
      const summary = await computeTodaySummary(userId, targetDate);
      res.status(200).json({
        success: true,
        message: 'Ignored duplicate rapid click',
        data: summary,
      });
      return;
    }

    const newLog = await WaterLogModel.create({
      userId,
      amount: Math.round(amountNum),
      date: targetDate,
      time,
      beverage: beverage || 'water',
    });

    const summary = await computeTodaySummary(userId, targetDate);

    res.status(201).json({
      success: true,
      message: 'Water logged successfully',
      data: newLog,
      summary,
    });
  } catch (error) {
    console.error('Error in createWaterLog:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to record water entry',
      error: (error as Error).message,
    });
  }
}

/**
 * @desc    Update an existing water entry
 * @route   PUT /api/water/:id
 * @access  Protected
 */
export async function updateWaterLog(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const userId = String(req.user._id || req.user.id);
    const { id } = req.params;
    const { amount, date, time, beverage } = req.body;

    const existing = await WaterLogModel.findById(id, userId);
    if (!existing) {
      res.status(404).json({
        success: false,
        message: 'Water entry not found or unauthorized',
      });
      return;
    }

    const updates: any = {};
    if (amount !== undefined) {
      const amountNum = Number(amount);
      if (isNaN(amountNum) || amountNum <= 0 || amountNum > 5000) {
        res.status(400).json({
          success: false,
          message: 'Water amount must be a positive number up to 5000 ml',
        });
        return;
      }
      updates.amount = Math.round(amountNum);
    }

    if (date !== undefined) {
      const parsed = new Date(date);
      if (isNaN(parsed.getTime())) {
        res.status(400).json({ success: false, message: 'Invalid date format' });
        return;
      }
      updates.date = date;
    }

    if (time !== undefined) updates.time = time;
    if (beverage !== undefined) updates.beverage = beverage;

    const updated = await WaterLogModel.update(id, userId, updates);
    const summary = await computeTodaySummary(userId, updated?.date || existing.date);

    res.json({
      success: true,
      message: 'Water entry updated successfully',
      data: updated,
      summary,
    });
  } catch (error) {
    console.error('Error in updateWaterLog:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update water entry',
      error: (error as Error).message,
    });
  }
}

/**
 * @desc    Delete an existing water entry
 * @route   DELETE /api/water/:id
 * @access  Protected
 */
export async function deleteWaterLog(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const userId = String(req.user._id || req.user.id);
    const { id } = req.params;

    const existing = await WaterLogModel.findById(id, userId);
    if (!existing) {
      res.status(404).json({
        success: false,
        message: 'Water entry not found or unauthorized to delete',
      });
      return;
    }

    await WaterLogModel.delete(id, userId);
    const summary = await computeTodaySummary(userId, existing.date);

    res.json({
      success: true,
      message: 'Water entry deleted successfully',
      summary,
    });
  } catch (error) {
    console.error('Error in deleteWaterLog:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete water entry',
      error: (error as Error).message,
    });
  }
}
