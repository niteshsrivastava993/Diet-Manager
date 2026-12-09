import mongoose, { Document, Schema, Model } from 'mongoose';
import fs from 'fs';
import path from 'path';
import { isMongoDBConnected } from '../config/db';

export type MealType = 'Breakfast' | 'Lunch' | 'Snack' | 'Dinner';

export interface IMealDocument extends Document {
  _id: any;
  userId: any;
  mealType: MealType;
  foodId: any;
  foodName: string;
  foodCategory?: string;
  icon?: string;
  quantity: number; // in grams or base units
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  date: string; // YYYY-MM-DD
  time?: string;
  createdAt: Date;
  updatedAt: Date;
}

const mealSchema = new Schema<IMealDocument>(
  {
    userId: {
      type: Schema.Types.Mixed,
      required: [true, 'User ID is required for meal'],
      index: true,
    },
    mealType: {
      type: String,
      enum: ['Breakfast', 'Lunch', 'Snack', 'Dinner'],
      required: [true, 'Meal type is required (Breakfast, Lunch, Snack, Dinner)'],
      index: true,
    },
    foodId: {
      type: Schema.Types.Mixed,
      required: [true, 'Food ID reference is required'],
    },
    foodName: {
      type: String,
      required: [true, 'Food name is required'],
      trim: true,
    },
    foodCategory: {
      type: String,
      default: 'Lunch',
    },
    icon: {
      type: String,
      default: '🥗',
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      min: 1,
    },
    calories: {
      type: Number,
      required: [true, 'Calculated calories are required'],
      min: 0,
    },
    protein: {
      type: Number,
      required: [true, 'Calculated protein is required'],
      min: 0,
    },
    carbs: {
      type: Number,
      required: [true, 'Calculated carbs are required'],
      min: 0,
    },
    fat: {
      type: Number,
      required: [true, 'Calculated fat is required'],
      min: 0,
    },
    date: {
      type: String,
      required: [true, 'Date (YYYY-MM-DD) is required'],
      index: true,
    },
    time: {
      type: String,
      default: () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  },
  {
    timestamps: true,
  }
);

mealSchema.index({ userId: 1, date: 1 });

export const MongooseMeal: Model<IMealDocument> =
  mongoose.models.Meal || mongoose.model<IMealDocument>('Meal', mealSchema);

// ==========================================
// Local Offline Storage Support
// ==========================================

export interface MealItemData {
  _id: string;
  id?: string;
  userId: string;
  mealType: MealType;
  foodId: string;
  foodName: string;
  foodCategory?: string;
  icon?: string;
  quantity: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  date: string;
  time?: string;
  createdAt?: string | Date;
  updatedAt?: string | Date;
}

const DATA_DIR = path.join(process.cwd(), 'data');
const MEAL_FILE = path.join(DATA_DIR, 'meals.json');

function ensureMealFile(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(MEAL_FILE)) {
      fs.writeFileSync(MEAL_FILE, JSON.stringify([], null, 2), 'utf-8');
    }
  } catch (err) {
    console.warn('Could not initialize meals.json file:', err);
  }
}

function loadOfflineMeals(): MealItemData[] {
  ensureMealFile();
  try {
    if (fs.existsSync(MEAL_FILE)) {
      const content = fs.readFileSync(MEAL_FILE, 'utf-8');
      return JSON.parse(content || '[]');
    }
  } catch {
    // fallback
  }
  return [];
}

function saveOfflineMeals(meals: MealItemData[]): void {
  ensureMealFile();
  try {
    fs.writeFileSync(MEAL_FILE, JSON.stringify(meals, null, 2), 'utf-8');
  } catch (err) {
    console.warn('Could not save meals.json file:', err);
  }
}

export class MealModel {
  static async findByUserAndDate(userId: string, date?: string): Promise<MealItemData[]> {
    const targetDate = date || new Date().toISOString().split('T')[0];

    if (isMongoDBConnected()) {
      try {
        const filter: any = { userId: String(userId) };
        if (date) {
          filter.date = date;
        }
        const docs = await MongooseMeal.find(filter).sort({ createdAt: -1 }).lean();
        return docs.map(d => ({ ...d, _id: d._id.toString(), id: d._id.toString() }));
      } catch (err) {
        console.warn('Mongoose Meal find fallback:', err);
      }
    }

    const all = loadOfflineMeals();
    return all
      .filter(m => String(m.userId) === String(userId) && (!date || m.date === targetDate))
      .map(m => ({ ...m, id: m._id }));
  }

  static async findByUser(userId: string): Promise<MealItemData[]> {
    if (isMongoDBConnected()) {
      try {
        const docs = await MongooseMeal.find({ userId: String(userId) }).sort({ date: -1, createdAt: -1 }).lean();
        return docs.map(d => ({ ...d, _id: d._id.toString(), id: d._id.toString() }));
      } catch (err) {
        console.warn('Mongoose Meal findByUser fallback:', err);
      }
    }

    const all = loadOfflineMeals();
    return all
      .filter(m => String(m.userId) === String(userId))
      .map(m => ({ ...m, id: m._id }))
      .sort((a, b) => b.date.localeCompare(a.date));
  }

  static async findByUserAndDateRange(userId: string, startDate: string, endDate: string): Promise<MealItemData[]> {
    if (isMongoDBConnected()) {
      try {
        const docs = await MongooseMeal.find({
          userId: String(userId),
          date: { $gte: startDate, $lte: endDate },
        })
          .sort({ date: 1, createdAt: 1 })
          .lean();
        return docs.map(d => ({ ...d, _id: d._id.toString(), id: d._id.toString() }));
      } catch (err) {
        console.warn('Mongoose Meal findByUserAndDateRange fallback:', err);
      }
    }

    const all = loadOfflineMeals();
    return all
      .filter(m => String(m.userId) === String(userId) && m.date >= startDate && m.date <= endDate)
      .map(m => ({ ...m, id: m._id }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  static async findById(mealId: string, userId?: string): Promise<MealItemData | null> {
    if (isMongoDBConnected()) {
      try {
        if (mongoose.Types.ObjectId.isValid(mealId)) {
          const filter: any = { _id: mealId };
          if (userId) filter.userId = String(userId);
          const doc = await MongooseMeal.findOne(filter).lean();
          if (doc) return { ...doc, _id: doc._id.toString(), id: doc._id.toString() };
        }
      } catch {
        // fallback
      }
    }

    const all = loadOfflineMeals();
    const found = all.find(m => (m._id === mealId || m.id === mealId) && (!userId || String(m.userId) === String(userId)));
    return found ? { ...found, id: found._id } : null;
  }

  static async create(data: Omit<MealItemData, '_id' | 'id'>): Promise<MealItemData> {
    if (isMongoDBConnected()) {
      try {
        const doc = await MongooseMeal.create(data);
        return {
          ...doc.toJSON(),
          _id: doc._id.toString(),
          id: doc._id.toString(),
        };
      } catch (err) {
        console.warn('Mongoose Meal create fallback:', err);
      }
    }

    const all = loadOfflineMeals();
    const newMeal: MealItemData = {
      ...data,
      _id: 'meal_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    newMeal.id = newMeal._id;
    all.unshift(newMeal);
    saveOfflineMeals(all);
    return newMeal;
  }

  static async update(mealId: string, userId: string, updates: Partial<MealItemData>): Promise<MealItemData | null> {
    if (isMongoDBConnected()) {
      try {
        if (mongoose.Types.ObjectId.isValid(mealId)) {
          const updated = await MongooseMeal.findOneAndUpdate(
            { _id: mealId, userId: String(userId) },
            { $set: updates },
            { returnDocument: 'after' }
          ).lean();
          if (updated) {
            return {
              ...updated,
              _id: updated._id.toString(),
              id: updated._id.toString(),
            };
          }
        }
      } catch (err) {
        console.warn('Mongoose Meal update fallback:', err);
      }
    }

    const all = loadOfflineMeals();
    const index = all.findIndex(m => (m._id === mealId || m.id === mealId) && String(m.userId) === String(userId));
    if (index === -1) return null;

    all[index] = {
      ...all[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    saveOfflineMeals(all);
    return { ...all[index], id: all[index]._id };
  }

  static async delete(mealId: string, userId: string): Promise<boolean> {
    if (isMongoDBConnected()) {
      try {
        if (mongoose.Types.ObjectId.isValid(mealId)) {
          const res = await MongooseMeal.deleteOne({ _id: mealId, userId: String(userId) });
          if (res.deletedCount && res.deletedCount > 0) return true;
        }
      } catch (err) {
        console.warn('Mongoose Meal delete fallback:', err);
      }
    }

    const all = loadOfflineMeals();
    const filtered = all.filter(m => !((m._id === mealId || m.id === mealId) && String(m.userId) === String(userId)));
    if (filtered.length !== all.length) {
      saveOfflineMeals(filtered);
      return true;
    }
    return false;
  }

  static async getDailyTotals(userId: string, date?: string): Promise<{
    date: string;
    consumedCalories: number;
    protein: number;
    carbs: number;
    fat: number;
    mealCount: number;
  }> {
    const targetDate = date || new Date().toISOString().split('T')[0];
    const meals = await this.findByUserAndDate(userId, targetDate);

    const totals = meals.reduce(
      (acc, m) => {
        acc.consumedCalories += m.calories || 0;
        acc.protein += m.protein || 0;
        acc.carbs += m.carbs || 0;
        acc.fat += m.fat || 0;
        return acc;
      },
      { consumedCalories: 0, protein: 0, carbs: 0, fat: 0 }
    );

    return {
      date: targetDate,
      consumedCalories: Math.round(totals.consumedCalories),
      protein: Math.round(totals.protein * 10) / 10,
      carbs: Math.round(totals.carbs * 10) / 10,
      fat: Math.round(totals.fat * 10) / 10,
      mealCount: meals.length,
    };
  }
}
