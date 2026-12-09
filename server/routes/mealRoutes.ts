import express, { Response } from 'express';
import { protect, AuthenticatedRequest } from '../middleware/auth';
import { MealModel, MealType } from '../models/Meal';
import { FoodModel } from '../models/Food';

const router = express.Router();

// Apply auth protect to all meal routes
router.use(protect);

function normalizeMealType(type: string): MealType {
  const lower = String(type || '').trim().toLowerCase();
  if (lower === 'breakfast') return 'Breakfast';
  if (lower === 'dinner') return 'Dinner';
  if (lower === 'snack') return 'Snack';
  return 'Lunch';
}

function calculateNutrition(food: { calories: number; protein: number; carbs: number; fat: number }, quantity: number) {
  const factor = quantity / 100;
  return {
    calories: Math.round(food.calories * factor),
    protein: Math.round((food.protein * factor) * 10) / 10,
    carbs: Math.round((food.carbs * factor) * 10) / 10,
    fat: Math.round((food.fat * factor) * 10) / 10,
  };
}

/**
 * @route   GET /api/meals
 * @desc    Get all meals for authenticated user (optional ?date=YYYY-MM-DD)
 * @access  Private
 */
router.get('/', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user._id || req.user.id;
    const date = typeof req.query.date === 'string' ? req.query.date : undefined;

    const meals = await MealModel.findByUserAndDate(String(userId), date);

    res.json({
      success: true,
      count: meals.length,
      meals,
    });
  } catch (error) {
    console.error('Error fetching user meals:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve meals',
      error: (error as Error).message,
    });
  }
});

/**
 * @route   GET /api/meals/today
 * @desc    Get all meals logged today for authenticated user
 * @access  Private
 */
router.get('/today', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user._id || req.user.id;
    const todayStr = new Date().toISOString().split('T')[0];
    const meals = await MealModel.findByUserAndDate(String(userId), todayStr);
    const totals = await MealModel.getDailyTotals(String(userId), todayStr);

    res.json({
      success: true,
      date: todayStr,
      count: meals.length,
      meals,
      summary: totals,
    });
  } catch (error) {
    console.error('Error fetching today meals:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve today meals',
      error: (error as Error).message,
    });
  }
});

/**
 * @route   GET /api/meals/history
 * @desc    Get meals history for authenticated user
 * @access  Private
 */
router.get('/history', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user._id || req.user.id;
    const meals = await MealModel.findByUser(String(userId));

    res.json({
      success: true,
      count: meals.length,
      meals,
    });
  } catch (error) {
    console.error('Error fetching meal history:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve meal history',
      error: (error as Error).message,
    });
  }
});

/**
 * @route   GET /api/meals/daily-summary
 * @desc    Get daily nutrition totals (consumed, target, remaining, macros) for authenticated user
 * @access  Private
 */
router.get('/daily-summary', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user._id || req.user.id;
    const date = typeof req.query.date === 'string' ? req.query.date : new Date().toISOString().split('T')[0];

    const totals = await MealModel.getDailyTotals(String(userId), date);
    const calorieTarget = Number(req.user.dailyCalorieTarget) || 2100;
    const remainingCalories = Math.max(0, calorieTarget - totals.consumedCalories);

    res.json({
      success: true,
      date,
      consumedCalories: totals.consumedCalories,
      calorieTarget,
      remainingCalories,
      protein: totals.protein,
      carbs: totals.carbs,
      fat: totals.fat,
      mealCount: totals.mealCount,
    });
  } catch (error) {
    console.error('Error fetching daily summary:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve daily summary',
      error: (error as Error).message,
    });
  }
});

/**
 * @route   GET /api/meals/:id
 * @desc    Get specific meal by ID
 * @access  Private
 */
router.get('/:id', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user._id || req.user.id;
    const meal = await MealModel.findById(req.params.id, String(userId));

    if (!meal) {
      res.status(404).json({
        success: false,
        message: 'Meal log not found or access denied',
      });
      return;
    }

    res.json({
      success: true,
      meal,
    });
  } catch (error) {
    console.error('Error fetching meal by ID:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve meal item',
      error: (error as Error).message,
    });
  }
});

/**
 * @route   POST /api/meals
 * @desc    Add a new meal log for authenticated user
 * @access  Private
 */
router.post('/', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user._id || req.user.id;
    const {
      foodId,
      mealType,
      quantity,
      date,
      time,
      customName,
      customCalories,
      customProtein,
      customCarbs,
      customFat,
      icon,
    } = req.body;

    const parsedQuantity = Number(quantity);
    if (!parsedQuantity || parsedQuantity <= 0) {
      res.status(400).json({
        success: false,
        message: 'A valid positive quantity in grams is required',
      });
      return;
    }

    const normalizedType = normalizeMealType(mealType);
    const logDate = date ? String(date) : new Date().toISOString().split('T')[0];
    const logTime = time || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    let finalFoodId = foodId;
    let foodName = customName;
    let foodCategory: string = normalizedType;
    let foodIcon = icon || '🥗';
    let calculatedNutrition: { calories: number; protein: number; carbs: number; fat: number };

    // If foodId provided, lookup food from catalog
    if (foodId) {
      const food = await FoodModel.findById(String(foodId));
      if (!food) {
        res.status(404).json({
          success: false,
          message: 'Selected food item not found in catalog',
        });
        return;
      }
      finalFoodId = food._id || food.id || String(foodId);
      foodName = food.name;
      foodCategory = food.category;
      foodIcon = food.icon || '🥗';
      calculatedNutrition = calculateNutrition(food, parsedQuantity);
    } else if (customName) {
      // Direct custom food entry
      finalFoodId = 'custom_' + Date.now();
      const baseCal = Number(customCalories) || 0;
      const baseProt = Number(customProtein) || 0;
      const baseCarb = Number(customCarbs) || 0;
      const baseFat = Number(customFat) || 0;
      // If base macros entered as per 100g or as total:
      // If quantity is provided, we can treat them as per 100g if entered that way, or scale
      calculatedNutrition = {
        calories: Math.round(baseCal),
        protein: Math.round(baseProt * 10) / 10,
        carbs: Math.round(baseCarb * 10) / 10,
        fat: Math.round(baseFat * 10) / 10,
      };
    } else {
      res.status(400).json({
        success: false,
        message: 'Please provide either a foodId or a food name',
      });
      return;
    }

    const createdMeal = await MealModel.create({
      userId: String(userId),
      mealType: normalizedType,
      foodId: String(finalFoodId),
      foodName: foodName || 'Meal Entry',
      foodCategory: foodCategory || normalizedType,
      icon: foodIcon,
      quantity: parsedQuantity,
      calories: calculatedNutrition.calories,
      protein: calculatedNutrition.protein,
      carbs: calculatedNutrition.carbs,
      fat: calculatedNutrition.fat,
      date: logDate,
      time: logTime,
    });

    res.status(201).json({
      success: true,
      message: 'Meal logged successfully',
      meal: createdMeal,
    });
  } catch (error) {
    console.error('Error creating meal:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create meal log',
      error: (error as Error).message,
    });
  }
});

/**
 * @route   PUT /api/meals/:id
 * @desc    Edit an existing meal log
 * @access  Private
 */
router.put('/:id', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user._id || req.user.id;
    const mealId = req.params.id;

    const existingMeal = await MealModel.findById(mealId, String(userId));
    if (!existingMeal) {
      res.status(404).json({
        success: false,
        message: 'Meal log not found or unauthorized to edit',
      });
      return;
    }

    const { mealType, quantity, foodId, date, time } = req.body;
    const updates: any = {};

    if (mealType) {
      updates.mealType = normalizeMealType(mealType);
    }
    if (date) {
      updates.date = String(date);
    }
    if (time) {
      updates.time = String(time);
    }

    // Check if food changed or quantity changed
    const targetFoodId = foodId !== undefined ? String(foodId) : existingMeal.foodId;
    const targetQuantity = quantity !== undefined ? Number(quantity) : existingMeal.quantity;

    if (quantity !== undefined || foodId !== undefined) {
      if (targetQuantity <= 0) {
        res.status(400).json({
          success: false,
          message: 'Quantity must be greater than 0',
        });
        return;
      }
      updates.quantity = targetQuantity;

      // Look up target food to recalculate nutrition
      const food = await FoodModel.findById(targetFoodId);
      if (food) {
        updates.foodId = food._id || food.id;
        updates.foodName = food.name;
        updates.foodCategory = food.category;
        updates.icon = food.icon || existingMeal.icon;
        const newNutrition = calculateNutrition(food, targetQuantity);
        updates.calories = newNutrition.calories;
        updates.protein = newNutrition.protein;
        updates.carbs = newNutrition.carbs;
        updates.fat = newNutrition.fat;
      } else if (existingMeal.quantity > 0) {
        // Recalculate relative to original ratio if food not in catalog
        const ratio = targetQuantity / existingMeal.quantity;
        updates.calories = Math.round(existingMeal.calories * ratio);
        updates.protein = Math.round(existingMeal.protein * ratio * 10) / 10;
        updates.carbs = Math.round(existingMeal.carbs * ratio * 10) / 10;
        updates.fat = Math.round(existingMeal.fat * ratio * 10) / 10;
      }
    }

    const updatedMeal = await MealModel.update(mealId, String(userId), updates);

    res.json({
      success: true,
      message: 'Meal updated successfully',
      meal: updatedMeal,
    });
  } catch (error) {
    console.error('Error updating meal:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update meal log',
      error: (error as Error).message,
    });
  }
});

/**
 * @route   DELETE /api/meals/:id
 * @desc    Delete a meal log
 * @access  Private
 */
router.delete('/:id', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user._id || req.user.id;
    const mealId = req.params.id;

    const deleted = await MealModel.delete(mealId, String(userId));
    if (!deleted) {
      res.status(404).json({
        success: false,
        message: 'Meal log not found or unauthorized to delete',
      });
      return;
    }

    res.json({
      success: true,
      message: 'Meal log deleted successfully',
      deletedId: mealId,
    });
  } catch (error) {
    console.error('Error deleting meal:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete meal log',
      error: (error as Error).message,
    });
  }
});

export default router;
