import mongoose, { Document, Schema, Model } from 'mongoose';
import fs from 'fs';
import path from 'path';
import { isMongoDBConnected } from '../config/db';

export interface IFoodDocument extends Document {
  _id: any;
  foodCode?: string;
  name: string;
  category: string;
  calories: number; // per 100g
  protein: number;  // per 100g
  carbs: number;    // per 100g
  fat: number;      // per 100g
  icon?: string;
  servingUnit?: string;
  createdAt: Date;
  updatedAt: Date;
}

const foodSchema = new Schema<IFoodDocument>(
  {
    foodCode: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Food name is required'],
      trim: true,
      index: true,
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true,
    },
    calories: {
      type: Number,
      required: [true, 'Calories per 100g are required'],
      min: 0,
    },
    protein: {
      type: Number,
      required: [true, 'Protein per 100g is required'],
      min: 0,
    },
    carbs: {
      type: Number,
      required: [true, 'Carbs per 100g are required'],
      min: 0,
    },
    fat: {
      type: Number,
      required: [true, 'Fat per 100g is required'],
      min: 0,
    },
    icon: {
      type: String,
      default: '🥑',
    },
    servingUnit: {
      type: String,
      default: 'g',
    },
  },
  {
    timestamps: true,
  }
);

foodSchema.index({ name: 1, category: 1 });

export const MongooseFood: Model<IFoodDocument> =
  mongoose.models.Food || mongoose.model<IFoodDocument>('Food', foodSchema);

// ==========================================
// Seed Data & Local Offline Storage Support
// ==========================================

export interface FoodItemData {
  _id?: string;
  id?: string;
  foodCode?: string;
  name: string;
  category: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  icon?: string;
  servingUnit?: string;
  createdAt?: string | Date;
  updatedAt?: string | Date;
}

export const initialFoodCatalog: FoodItemData[] = [
  {
    foodCode: 'food_oats',
    name: 'Rolled Oats',
    category: 'Breakfast',
    calories: 389,
    protein: 16.9,
    carbs: 66.3,
    fat: 6.9,
    icon: '🥣',
    servingUnit: 'g',
  },
  {
    foodCode: 'food_greek_yogurt',
    name: 'Greek Yogurt (Plain)',
    category: 'Breakfast',
    calories: 97,
    protein: 10.0,
    carbs: 3.6,
    fat: 5.0,
    icon: '🥛',
    servingUnit: 'g',
  },
  {
    foodCode: 'food_eggs',
    name: 'Whole Eggs (Boiled/Poached)',
    category: 'Breakfast',
    calories: 143,
    protein: 12.6,
    carbs: 0.7,
    fat: 9.5,
    icon: '🥚',
    servingUnit: 'g',
  },
  {
    foodCode: 'food_chicken_breast',
    name: 'Grilled Chicken Breast',
    category: 'Lunch',
    calories: 165,
    protein: 31.0,
    carbs: 0.0,
    fat: 3.6,
    icon: '🍗',
    servingUnit: 'g',
  },
  {
    foodCode: 'food_salmon',
    name: 'Atlantic Salmon Fillet',
    category: 'Dinner',
    calories: 208,
    protein: 20.4,
    carbs: 0.0,
    fat: 13.4,
    icon: '🐟',
    servingUnit: 'g',
  },
  {
    foodCode: 'food_quinoa',
    name: 'Cooked Organic Quinoa',
    category: 'Lunch',
    calories: 120,
    protein: 4.4,
    carbs: 21.3,
    fat: 1.9,
    icon: '🌾',
    servingUnit: 'g',
  },
  {
    foodCode: 'food_brown_rice',
    name: 'Brown Jasmine Rice (Cooked)',
    category: 'Dinner',
    calories: 111,
    protein: 2.6,
    carbs: 23.0,
    fat: 0.9,
    icon: '🍚',
    servingUnit: 'g',
  },
  {
    foodCode: 'food_avocado',
    name: 'Fresh Hass Avocado',
    category: 'Lunch',
    calories: 160,
    protein: 2.0,
    carbs: 8.5,
    fat: 14.7,
    icon: '🥑',
    servingUnit: 'g',
  },
  {
    foodCode: 'food_pistachios',
    name: 'Roasted Shelled Pistachios',
    category: 'Snack',
    calories: 562,
    protein: 20.0,
    carbs: 28.0,
    fat: 45.0,
    icon: '🥜',
    servingUnit: 'g',
  },
  {
    foodCode: 'food_broccoli',
    name: 'Steamed Tender Broccoli',
    category: 'Dinner',
    calories: 35,
    protein: 2.4,
    carbs: 7.2,
    fat: 0.4,
    icon: '🥦',
    servingUnit: 'g',
  },
  {
    foodCode: 'food_spinach',
    name: 'Fresh Baby Spinach',
    category: 'Lunch',
    calories: 23,
    protein: 2.9,
    carbs: 3.6,
    fat: 0.4,
    icon: '🥗',
    servingUnit: 'g',
  },
  {
    foodCode: 'food_sweet_potato',
    name: 'Baked Sweet Potato',
    category: 'Dinner',
    calories: 90,
    protein: 2.0,
    carbs: 20.7,
    fat: 0.2,
    icon: '🍠',
    servingUnit: 'g',
  },
  {
    foodCode: 'food_banana',
    name: 'Ripe Banana',
    category: 'Snack',
    calories: 89,
    protein: 1.1,
    carbs: 22.8,
    fat: 0.3,
    icon: '🍌',
    servingUnit: 'g',
  },
  {
    foodCode: 'food_blueberries',
    name: 'Fresh Blueberries',
    category: 'Snack',
    calories: 57,
    protein: 0.7,
    carbs: 14.5,
    fat: 0.3,
    icon: '🫐',
    servingUnit: 'g',
  },
  {
    foodCode: 'food_cottage_cheese',
    name: 'Low-Fat Cottage Cheese',
    category: 'Snack',
    calories: 84,
    protein: 11.1,
    carbs: 3.4,
    fat: 2.3,
    icon: '🧀',
    servingUnit: 'g',
  },
  {
    foodCode: 'food_tofu',
    name: 'Organic Firm Tofu',
    category: 'Lunch',
    calories: 83,
    protein: 10.0,
    carbs: 2.0,
    fat: 5.0,
    icon: '🧊',
    servingUnit: 'g',
  },
  {
    foodCode: 'food_olive_oil',
    name: 'Extra Virgin Olive Oil',
    category: 'Lunch',
    calories: 884,
    protein: 0.0,
    carbs: 0.0,
    fat: 100.0,
    icon: '🫒',
    servingUnit: 'g',
  },
  {
    foodCode: 'food_apple',
    name: 'Crisp Honeycrisp Apple',
    category: 'Snack',
    calories: 52,
    protein: 0.3,
    carbs: 13.8,
    fat: 0.2,
    icon: '🍎',
    servingUnit: 'g',
  },
  {
    foodCode: 'food_chia_seeds',
    name: 'Black Chia Seeds',
    category: 'Breakfast',
    calories: 486,
    protein: 16.5,
    carbs: 42.1,
    fat: 30.7,
    icon: '🌱',
    servingUnit: 'g',
  },
  {
    foodCode: 'food_whole_wheat_bread',
    name: 'Whole Grain Sourdough Bread',
    category: 'Breakfast',
    calories: 247,
    protein: 13.0,
    carbs: 41.0,
    fat: 3.4,
    icon: '🍞',
    servingUnit: 'g',
  },
  {
    foodCode: 'food_hummus',
    name: 'Traditional Garlic Hummus',
    category: 'Snack',
    calories: 166,
    protein: 7.9,
    carbs: 14.3,
    fat: 9.6,
    icon: '🧆',
    servingUnit: 'g',
  },
  {
    foodCode: 'food_turkey_breast',
    name: 'Roasted Turkey Breast',
    category: 'Lunch',
    calories: 135,
    protein: 30.0,
    carbs: 0.0,
    fat: 1.0,
    icon: '🦃',
    servingUnit: 'g',
  },
  {
    foodCode: 'food_whey_protein',
    name: 'Whey Protein Isolate Powder',
    category: 'Snack',
    calories: 390,
    protein: 78.0,
    carbs: 8.0,
    fat: 4.0,
    icon: '🥤',
    servingUnit: 'g',
  },
  {
    foodCode: 'food_almonds',
    name: 'Raw California Almonds',
    category: 'Snack',
    calories: 579,
    protein: 21.2,
    carbs: 21.6,
    fat: 49.9,
    icon: '🥜',
    servingUnit: 'g',
  },
];

const DATA_DIR = path.join(process.cwd(), 'data');
const FOOD_FILE = path.join(DATA_DIR, 'foods.json');

function ensureFoodFile(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(FOOD_FILE)) {
      const offlineCatalog = initialFoodCatalog.map((item, idx) => ({
        ...item,
        _id: item.foodCode || `food_${idx + 1}`,
        id: item.foodCode || `food_${idx + 1}`,
      }));
      fs.writeFileSync(FOOD_FILE, JSON.stringify(offlineCatalog, null, 2), 'utf-8');
    }
  } catch (err) {
    console.warn('Could not initialize foods.json file:', err);
  }
}

function loadOfflineFoods(): FoodItemData[] {
  ensureFoodFile();
  try {
    if (fs.existsSync(FOOD_FILE)) {
      const content = fs.readFileSync(FOOD_FILE, 'utf-8');
      const parsed = JSON.parse(content || '[]');
      if (parsed && parsed.length > 0) return parsed;
    }
  } catch {
    // fallback
  }
  return initialFoodCatalog.map((item, idx) => ({
    ...item,
    _id: item.foodCode || `food_${idx + 1}`,
    id: item.foodCode || `food_${idx + 1}`,
  }));
}

function saveOfflineFoods(foods: FoodItemData[]): void {
  ensureFoodFile();
  try {
    fs.writeFileSync(FOOD_FILE, JSON.stringify(foods, null, 2), 'utf-8');
  } catch (err) {
    console.warn('Could not save foods.json file:', err);
  }
}

// Unified Food Model Interface
export class FoodModel {
  static async find(query: { q?: string; category?: string } = {}): Promise<FoodItemData[]> {
    if (isMongoDBConnected()) {
      try {
        const filter: any = {};
        if (query.q) {
          filter.name = { $regex: query.q, $options: 'i' };
        }
        if (query.category && query.category !== 'all') {
          filter.category = { $regex: new RegExp(`^${query.category}$`, 'i') };
        }
        const docs = await MongooseFood.find(filter).lean();
        return docs.map(d => ({ ...d, _id: d._id.toString(), id: d._id.toString() }));
      } catch (err) {
        console.warn('Mongoose Food find fallback to offline store:', err);
      }
    }

    let list = loadOfflineFoods();
    if (query.q) {
      const qLower = query.q.toLowerCase();
      list = list.filter(f => f.name.toLowerCase().includes(qLower));
    }
    if (query.category && query.category !== 'all') {
      const catLower = query.category.toLowerCase();
      list = list.filter(f => f.category.toLowerCase() === catLower);
    }
    return list.map(f => ({ ...f, id: f._id || f.id || f.foodCode || '' }));
  }

  static async findById(id: string): Promise<FoodItemData | null> {
    if (isMongoDBConnected()) {
      try {
        if (mongoose.Types.ObjectId.isValid(id)) {
          const doc = await MongooseFood.findById(id).lean();
          if (doc) return { ...doc, _id: doc._id.toString(), id: doc._id.toString() };
        }
        // Also allow lookup by stable foodCode if a string identifier was used
        const docByCode = await MongooseFood.findOne({ foodCode: id }).lean();
        if (docByCode) {
          return { ...docByCode, _id: docByCode._id.toString(), id: docByCode._id.toString() };
        }
      } catch {
        // fallback
      }
    }

    const list = loadOfflineFoods();
    const found = list.find(f => f._id === id || f.id === id || f.foodCode === id);
    return found ? { ...found, id: found._id || found.id || found.foodCode || '' } : null;
  }

  static async create(data: Partial<FoodItemData>): Promise<FoodItemData> {
    if (isMongoDBConnected()) {
      try {
        const doc = await MongooseFood.create(data);
        return {
          ...doc.toJSON(),
          _id: doc._id.toString(),
          id: doc._id.toString(),
        };
      } catch (err) {
        console.warn('Mongoose Food create fallback to offline store:', err);
      }
    }

    const list = loadOfflineFoods();
    const newFood: FoodItemData = {
      _id: 'food_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      name: data.name || 'Custom Food',
      category: data.category || 'Lunch',
      calories: Number(data.calories) || 0,
      protein: Number(data.protein) || 0,
      carbs: Number(data.carbs) || 0,
      fat: Number(data.fat) || 0,
      icon: data.icon || '🥑',
      servingUnit: data.servingUnit || 'g',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    newFood.id = newFood._id;
    list.unshift(newFood);
    saveOfflineFoods(list);
    return newFood;
  }

  static async seedInitialFoods(): Promise<void> {
    if (isMongoDBConnected()) {
      try {
        // Safe rerun & duplicate prevention: Upsert by stable foodCode
        // This ensures existing records are preserved and valid ObjectIds are assigned by Mongoose
        const bulkOps = initialFoodCatalog.map(item => ({
          updateOne: {
            filter: { foodCode: item.foodCode },
            update: {
              $setOnInsert: {
                foodCode: item.foodCode,
                name: item.name,
                category: item.category,
                calories: item.calories,
                protein: item.protein,
                carbs: item.carbs,
                fat: item.fat,
                icon: item.icon,
                servingUnit: item.servingUnit,
              },
            },
            upsert: true,
          },
        }));

        const result = await MongooseFood.bulkWrite(bulkOps as any, { ordered: false });
        const upsertedCount = result.upsertedCount || 0;
        const totalCount = await MongooseFood.countDocuments();
        if (upsertedCount > 0) {
          console.log(`✅ Seeded MongoDB with ${upsertedCount} new Food items (Total in DB: ${totalCount}).`);
        } else {
          console.log(`ℹ️ Food catalog up to date in MongoDB (${totalCount} items present, no duplicates created).`);
        }
      } catch (err) {
        console.error('❌ Failed to seed MongoDB foods:', (err as Error).message);
        throw err;
      }
    }
    ensureFoodFile();
  }
}
