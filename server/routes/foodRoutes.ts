import express, { Request, Response } from 'express';
import { FoodModel } from '../models/Food';

const router = express.Router();

/**
 * @route   GET /api/foods
 * @desc    Search and list foods (optional ?q=... & ?category=...)
 * @access  Public
 */
router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q : undefined;
    const category = typeof req.query.category === 'string' ? req.query.category : undefined;

    const foods = await FoodModel.find({ q, category });
    res.json({
      success: true,
      count: foods.length,
      foods,
    });
  } catch (error) {
    console.error('Error fetching foods:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve food items',
      error: (error as Error).message,
    });
  }
});

/**
 * @route   GET /api/foods/:id
 * @desc    Get food item by id
 * @access  Public
 */
router.get('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const food = await FoodModel.findById(req.params.id);
    if (!food) {
      res.status(404).json({
        success: false,
        message: 'Food item not found',
      });
      return;
    }
    res.json({
      success: true,
      food,
    });
  } catch (error) {
    console.error('Error fetching food by id:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve food item',
      error: (error as Error).message,
    });
  }
});

/**
 * @route   POST /api/foods
 * @desc    Create a custom food entry in catalog
 * @access  Public
 */
router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, category, calories, protein, carbs, fat, icon, servingUnit } = req.body;

    if (!name || calories === undefined || protein === undefined || carbs === undefined || fat === undefined) {
      res.status(400).json({
        success: false,
        message: 'Name, calories, protein, carbs, and fat per 100g are required',
      });
      return;
    }

    const newFood = await FoodModel.create({
      name: String(name).trim(),
      category: category || 'Lunch',
      calories: Number(calories),
      protein: Number(protein),
      carbs: Number(carbs),
      fat: Number(fat),
      icon: icon || '🥑',
      servingUnit: servingUnit || 'g',
    });

    res.status(201).json({
      success: true,
      message: 'Food created successfully',
      food: newFood,
    });
  } catch (error) {
    console.error('Error creating food:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create food item',
      error: (error as Error).message,
    });
  }
});

export default router;
