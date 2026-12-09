import mongoose, { Document, Schema, Model } from 'mongoose';
import fs from 'fs';
import path from 'path';
import { isMongoDBConnected } from '../config/db';
import { SUPPORTED_ACTIVITIES, calculateExerciseCalories } from '../utils/calculations';

export interface IExerciseLogDocument extends Document {
  _id: any;
  userId: mongoose.Types.ObjectId | string;
  activity: 'Walking' | 'Running' | 'Cycling' | 'Gym' | 'Yoga' | string;
  duration: number; // in minutes
  caloriesBurned: number;
  date: string; // YYYY-MM-DD
  time: string; // e.g. "10:30 AM"
  createdAt: Date;
  updatedAt: Date;
}

export interface ExerciseLogItemData {
  _id: string;
  id: string;
  userId: string;
  activity: string;
  duration: number;
  durationMin?: number;
  caloriesBurned: number;
  date: string;
  time: string;
  createdAt: string;
  updatedAt: string;
  // Compatibility aliases
  name?: string;
  category?: string;
  intensity?: string;
}

export interface ExerciseTodaySummary {
  date: string;
  totalCaloriesBurned: number;
  totalDurationMin: number;
  targetCalories: number;
  percentage: number;
  remainingCalories: number;
  count: number;
  logs: ExerciseLogItemData[];
}

const exerciseLogSchema = new Schema<IExerciseLogDocument>(
  {
    userId: {
      type: Schema.Types.Mixed,
      ref: 'User',
      required: [true, 'Exercise log must belong to a user'],
      index: true,
    },
    activity: {
      type: String,
      required: [true, 'Please specify an activity name'],
      enum: {
        values: ['Walking', 'Running', 'Cycling', 'Gym', 'Yoga'],
        message: '{VALUE} is not a supported activity. Please choose Walking, Running, Cycling, Gym, or Yoga.',
      },
      trim: true,
    },
    duration: {
      type: Number,
      required: [true, 'Duration is required'],
      min: [1, 'Duration must be at least 1 minute'],
      max: [1440, 'Duration cannot exceed 1440 minutes (24 hours)'],
    },
    caloriesBurned: {
      type: Number,
      required: [true, 'Calories burned is required'],
      min: [1, 'Calories burned must be at least 1'],
    },
    date: {
      type: String,
      required: true,
      index: true,
      default: () => new Date().toISOString().split('T')[0],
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

// Compound index for user and date queries
exerciseLogSchema.index({ userId: 1, date: -1 });

export const MongooseExerciseLog: Model<IExerciseLogDocument> =
  mongoose.models.ExerciseLog || mongoose.model<IExerciseLogDocument>('ExerciseLog', exerciseLogSchema);

// Offline file storage fallback
const DATA_DIR = path.join(process.cwd(), 'data');
const EXERCISE_FILE = path.join(DATA_DIR, 'exercises.json');

function ensureExerciseFile(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(EXERCISE_FILE)) {
      fs.writeFileSync(EXERCISE_FILE, JSON.stringify([]), 'utf-8');
    }
  } catch (err) {
    console.warn('Could not initialize exercises.json file:', err);
  }
}

function loadOfflineExercises(): ExerciseLogItemData[] {
  ensureExerciseFile();
  try {
    const raw = fs.readFileSync(EXERCISE_FILE, 'utf-8');
    return JSON.parse(raw) as ExerciseLogItemData[];
  } catch (err) {
    console.warn('Could not read exercises.json file:', err);
  }
  return [];
}

function saveOfflineExercises(logs: ExerciseLogItemData[]): void {
  ensureExerciseFile();
  try {
    fs.writeFileSync(EXERCISE_FILE, JSON.stringify(logs, null, 2), 'utf-8');
  } catch (err) {
    console.warn('Could not save exercises.json file:', err);
  }
}

function mapDocToItem(doc: any): ExerciseLogItemData {
  const idStr = doc._id ? doc._id.toString() : doc.id;
  const dur = Number(doc.duration || doc.durationMin || 0);
  const act = doc.activity || doc.name || 'Walking';
  return {
    _id: idStr,
    id: idStr,
    userId: String(doc.userId),
    activity: act,
    duration: dur,
    durationMin: dur,
    caloriesBurned: Number(doc.caloriesBurned || 0),
    date: doc.date,
    time: doc.time || new Date(doc.createdAt || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    createdAt: doc.createdAt instanceof Date ? doc.createdAt.toISOString() : String(doc.createdAt || new Date().toISOString()),
    updatedAt: doc.updatedAt instanceof Date ? doc.updatedAt.toISOString() : String(doc.updatedAt || new Date().toISOString()),
    name: act,
    category: act === 'Gym' ? 'Strength' : act === 'Yoga' ? 'Flexibility' : 'Cardio',
    intensity: 'Moderate',
  };
}

export class ExerciseLogModel {
  /**
   * Find today's exercise logs for a specific authenticated user
   */
  static async findToday(userId: string, todayDate?: string): Promise<ExerciseLogItemData[]> {
    const targetDate = todayDate || new Date().toISOString().split('T')[0];

    if (isMongoDBConnected()) {
      try {
        const docs = await MongooseExerciseLog.find({
          userId: String(userId),
          date: targetDate,
        })
          .sort({ createdAt: -1 })
          .lean();

        return docs.map(mapDocToItem);
      } catch (err) {
        console.warn('Mongoose ExerciseLog findToday fallback:', err);
      }
    }

    const all = loadOfflineExercises();
    return all
      .filter(e => String(e.userId) === String(userId) && e.date === targetDate)
      .map(mapDocToItem)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  /**
   * Find all exercise logs for a specific authenticated user (sorted newest first)
   */
  static async findByUser(userId: string): Promise<ExerciseLogItemData[]> {
    if (isMongoDBConnected()) {
      try {
        const docs = await MongooseExerciseLog.find({ userId: String(userId) })
          .sort({ date: -1, createdAt: -1 })
          .lean();

        return docs.map(mapDocToItem);
      } catch (err) {
        console.warn('Mongoose ExerciseLog findByUser fallback:', err);
      }
    }

    const all = loadOfflineExercises();
    return all
      .filter(e => String(e.userId) === String(userId))
      .map(mapDocToItem)
      .sort((a, b) => {
        const dateDiff = b.date.localeCompare(a.date);
        if (dateDiff !== 0) return dateDiff;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
  }

  /**
   * Find exercise logs for user within a date range (YYYY-MM-DD)
   */
  static async findByUserAndDateRange(userId: string, startDate: string, endDate: string): Promise<ExerciseLogItemData[]> {
    if (isMongoDBConnected()) {
      try {
        const docs = await MongooseExerciseLog.find({
          userId: String(userId),
          date: { $gte: startDate, $lte: endDate },
        })
          .sort({ date: 1, createdAt: 1 })
          .lean();

        return docs.map(mapDocToItem);
      } catch (err) {
        console.warn('Mongoose ExerciseLog findByUserAndDateRange fallback:', err);
      }
    }

    const all = loadOfflineExercises();
    return all
      .filter(e => String(e.userId) === String(userId) && e.date >= startDate && e.date <= endDate)
      .map(mapDocToItem)
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  /**
   * Find a single exercise log by ID, strictly scoped to the authenticated user
   */
  static async findById(id: string, userId?: string): Promise<ExerciseLogItemData | null> {
    if (isMongoDBConnected()) {
      try {
        const idConditions: any[] = [{ _id: id }];
        if (mongoose.Types.ObjectId.isValid(id)) {
          idConditions.push({ _id: new mongoose.Types.ObjectId(id) });
        }
        const query: any = { $or: idConditions };
        if (userId) {
          const userConditions: any[] = [{ userId: String(userId) }];
          if (mongoose.Types.ObjectId.isValid(userId)) {
            userConditions.push({ userId: new mongoose.Types.ObjectId(userId) });
          }
          query.$and = [{ $or: userConditions }];
        }
        const doc = await MongooseExerciseLog.findOne(query).lean();
        if (doc) {
          return mapDocToItem(doc);
        }
      } catch {
        // fallback to offline
      }
    }

    const all = loadOfflineExercises();
    const found = all.find(e => (e._id === id || e.id === id) && (!userId || String(e.userId) === String(userId)));
    if (!found) return null;
    return mapDocToItem(found);
  }

  /**
   * Create a new exercise log for an authenticated user
   */
  static async create(data: {
    userId: string;
    activity: string;
    duration: number;
    caloriesBurned: number;
    date?: string;
    time?: string;
  }): Promise<ExerciseLogItemData> {
    const targetDate = data.date || new Date().toISOString().split('T')[0];
    const targetTime = data.time || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    if (isMongoDBConnected()) {
      try {
        const doc = await MongooseExerciseLog.create({
          userId: String(data.userId),
          activity: data.activity,
          duration: Number(data.duration),
          caloriesBurned: Number(data.caloriesBurned),
          date: targetDate,
          time: targetTime,
        });

        return mapDocToItem(doc.toObject());
      } catch (err) {
        console.warn('Mongoose ExerciseLog create fallback:', err);
      }
    }

    // Local JSON fallback
    const all = loadOfflineExercises();
    const newId = 'ex_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7);
    const nowIso = new Date().toISOString();

    const newRecord: ExerciseLogItemData = {
      _id: newId,
      id: newId,
      userId: String(data.userId),
      activity: data.activity,
      duration: Number(data.duration),
      durationMin: Number(data.duration),
      caloriesBurned: Number(data.caloriesBurned),
      date: targetDate,
      time: targetTime,
      createdAt: nowIso,
      updatedAt: nowIso,
      name: data.activity,
      category: data.activity === 'Gym' ? 'Strength' : data.activity === 'Yoga' ? 'Flexibility' : 'Cardio',
      intensity: 'Moderate',
    };

    all.push(newRecord);
    saveOfflineExercises(all);
    return newRecord;
  }

  /**
   * Update an existing exercise log, strictly verifying user ownership
   */
  static async update(
    id: string,
    userId: string,
    updates: Partial<{ activity: string; duration: number; caloriesBurned: number; date: string; time: string }>
  ): Promise<ExerciseLogItemData | null> {
    if (isMongoDBConnected()) {
      try {
        if (mongoose.Types.ObjectId.isValid(id)) {
          const doc = await MongooseExerciseLog.findOneAndUpdate(
            { _id: id, userId: String(userId) },
            { $set: updates },
            { returnDocument: 'after', runValidators: true }
          ).lean();

          if (doc) {
            return mapDocToItem(doc);
          }
        }
      } catch (err) {
        console.warn('Mongoose ExerciseLog update fallback:', err);
      }
    }

    const all = loadOfflineExercises();
    const index = all.findIndex(e => (e._id === id || e.id === id) && String(e.userId) === String(userId));
    if (index === -1) return null;

    const existing = all[index];
    const updatedRecord: ExerciseLogItemData = {
      ...existing,
      ...updates,
      durationMin: updates.duration !== undefined ? Number(updates.duration) : existing.duration,
      name: updates.activity || existing.activity,
      updatedAt: new Date().toISOString(),
    };

    all[index] = updatedRecord;
    saveOfflineExercises(all);
    return mapDocToItem(updatedRecord);
  }

  /**
   * Delete an exercise log, strictly verifying user ownership
   */
  static async delete(id: string, userId: string): Promise<boolean> {
    if (isMongoDBConnected()) {
      try {
        const idConditions: any[] = [{ _id: id }];
        if (mongoose.Types.ObjectId.isValid(id)) {
          idConditions.push({ _id: new mongoose.Types.ObjectId(id) });
        }
        const userConditions: any[] = [{ userId: String(userId) }];
        if (mongoose.Types.ObjectId.isValid(userId)) {
          userConditions.push({ userId: new mongoose.Types.ObjectId(userId) });
        }

        const res = await MongooseExerciseLog.deleteOne({
          $or: idConditions,
          $and: [{ $or: userConditions }],
        });
        if (res.deletedCount && res.deletedCount > 0) {
          return true;
        }
      } catch (err) {
        console.warn('Mongoose ExerciseLog delete fallback:', err);
      }
    }

    const all = loadOfflineExercises();
    const filtered = all.filter(e => !( (e._id === id || e.id === id) && String(e.userId) === String(userId) ));
    if (filtered.length !== all.length) {
      saveOfflineExercises(filtered);
      return true;
    }

    return false;
  }
}
