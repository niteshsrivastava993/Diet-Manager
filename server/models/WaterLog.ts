import mongoose, { Document, Schema, Model } from 'mongoose';
import fs from 'fs';
import path from 'path';
import { isMongoDBConnected } from '../config/db';

export interface IWaterLogDocument extends Document {
  _id: any;
  userId: any;
  amount: number; // in milliliters (ml)
  date: string; // YYYY-MM-DD
  time?: string; // e.g. "09:30 AM"
  beverage?: string; // e.g. 'water', 'herbal tea', etc.
  createdAt: Date;
  updatedAt: Date;
}

const waterLogSchema = new Schema<IWaterLogDocument>(
  {
    userId: {
      type: Schema.Types.Mixed,
      required: [true, 'User ID is required for water entry'],
      index: true,
    },
    amount: {
      type: Number,
      required: [true, 'Water amount is required'],
      min: [1, 'Water amount must be at least 1 ml'],
      max: [5000, 'Water amount cannot exceed 5000 ml per single log'],
    },
    date: {
      type: String,
      required: [true, 'Date is required (YYYY-MM-DD)'],
      default: () => new Date().toISOString().split('T')[0],
      index: true,
    },
    time: {
      type: String,
      default: () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
    beverage: {
      type: String,
      trim: true,
      default: 'water',
    },
  },
  {
    timestamps: true,
  }
);

waterLogSchema.index({ userId: 1, date: 1 });

export const MongooseWaterLog: Model<IWaterLogDocument> =
  mongoose.models.WaterLog || mongoose.model<IWaterLogDocument>('WaterLog', waterLogSchema);

// ==========================================
// Offline Local Fallback Store
// ==========================================
export interface WaterLogItemData {
  _id: string;
  id?: string;
  userId: string;
  amount: number;
  date: string;
  time?: string;
  beverage?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DailyWaterSummary {
  date: string;
  totalMl: number;
  totalL: string; // e.g. "2.25 L"
  count: number;
}

const DATA_DIR = path.join(process.cwd(), 'data');
const WATER_FILE = path.join(DATA_DIR, 'water.json');

function ensureWaterFile(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(WATER_FILE)) {
      fs.writeFileSync(WATER_FILE, JSON.stringify([]), 'utf-8');
    }
  } catch (err) {
    console.warn('Could not initialize water.json file:', err);
  }
}

function loadOfflineWater(): WaterLogItemData[] {
  ensureWaterFile();
  try {
    const raw = fs.readFileSync(WATER_FILE, 'utf-8');
    return JSON.parse(raw) as WaterLogItemData[];
  } catch (err) {
    console.warn('Could not read water.json file:', err);
  }
  return [];
}

function saveOfflineWater(logs: WaterLogItemData[]): void {
  ensureWaterFile();
  try {
    fs.writeFileSync(WATER_FILE, JSON.stringify(logs, null, 2), 'utf-8');
  } catch (err) {
    console.warn('Could not save water.json file:', err);
  }
}

export class WaterLogModel {
  /**
   * Find today's water logs for a specific authenticated user
   */
  static async findToday(userId: string, todayDate?: string): Promise<WaterLogItemData[]> {
    const targetDate = todayDate || new Date().toISOString().split('T')[0];

    if (isMongoDBConnected()) {
      try {
        const docs = await MongooseWaterLog.find({
          userId: String(userId),
          date: targetDate,
        })
          .sort({ createdAt: -1 })
          .lean();

        return docs.map(d => ({
          ...d,
          _id: d._id.toString(),
          id: d._id.toString(),
          userId: String(d.userId),
          createdAt: d.createdAt instanceof Date ? d.createdAt.toISOString() : String(d.createdAt),
          updatedAt: d.updatedAt instanceof Date ? d.updatedAt.toISOString() : String(d.updatedAt),
        }));
      } catch (err) {
        console.warn('Mongoose WaterLog findToday fallback:', err);
      }
    }

    const all = loadOfflineWater();
    return all
      .filter(w => String(w.userId) === String(userId) && w.date === targetDate)
      .map(w => ({ ...w, id: w._id }))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  /**
   * Find all water logs for a specific authenticated user
   */
  static async findByUser(userId: string): Promise<WaterLogItemData[]> {
    if (isMongoDBConnected()) {
      try {
        const docs = await MongooseWaterLog.find({ userId: String(userId) })
          .sort({ date: -1, createdAt: -1 })
          .lean();

        return docs.map(d => ({
          ...d,
          _id: d._id.toString(),
          id: d._id.toString(),
          userId: String(d.userId),
          createdAt: d.createdAt instanceof Date ? d.createdAt.toISOString() : String(d.createdAt),
          updatedAt: d.updatedAt instanceof Date ? d.updatedAt.toISOString() : String(d.updatedAt),
        }));
      } catch (err) {
        console.warn('Mongoose WaterLog findByUser fallback:', err);
      }
    }

    const all = loadOfflineWater();
    return all
      .filter(w => String(w.userId) === String(userId))
      .map(w => ({ ...w, id: w._id }))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  /**
   * Find water logs for user within a date range (YYYY-MM-DD)
   */
  static async findByUserAndDateRange(userId: string, startDate: string, endDate: string): Promise<WaterLogItemData[]> {
    if (isMongoDBConnected()) {
      try {
        const docs = await MongooseWaterLog.find({
          userId: String(userId),
          date: { $gte: startDate, $lte: endDate },
        })
          .sort({ date: 1, createdAt: 1 })
          .lean();

        return docs.map(d => ({
          ...d,
          _id: d._id.toString(),
          id: d._id.toString(),
          userId: String(d.userId),
          createdAt: d.createdAt instanceof Date ? d.createdAt.toISOString() : String(d.createdAt),
          updatedAt: d.updatedAt instanceof Date ? d.updatedAt.toISOString() : String(d.updatedAt),
        }));
      } catch (err) {
        console.warn('Mongoose WaterLog findByUserAndDateRange fallback:', err);
      }
    }

    const all = loadOfflineWater();
    return all
      .filter(w => String(w.userId) === String(userId) && w.date >= startDate && w.date <= endDate)
      .map(w => ({ ...w, id: w._id }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  /**
   * Aggregate daily water totals for the user across past days
   */
  static async getHistory(userId: string, limitDays = 30): Promise<DailyWaterSummary[]> {
    const allLogs = await this.findByUser(userId);

    // Group logs by date
    const dateMap = new Map<string, { totalMl: number; count: number }>();
    for (const log of allLogs) {
      const existing = dateMap.get(log.date) || { totalMl: 0, count: 0 };
      existing.totalMl += log.amount;
      existing.count += 1;
      dateMap.set(log.date, existing);
    }

    // Convert map to array sorted by date descending (most recent first)
    const history: DailyWaterSummary[] = Array.from(dateMap.entries())
      .map(([date, data]) => ({
        date,
        totalMl: data.totalMl,
        totalL: `${(data.totalMl / 1000).toFixed(2)} L`,
        count: data.count,
      }))
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, limitDays);

    return history;
  }

  /**
   * Find a single water log by ID, strictly scoped to the authenticated user
   */
  static async findById(id: string, userId?: string): Promise<WaterLogItemData | null> {
    if (isMongoDBConnected()) {
      try {
        if (mongoose.Types.ObjectId.isValid(id)) {
          const filter: any = { _id: id };
          if (userId) filter.userId = String(userId);
          const doc = await MongooseWaterLog.findOne(filter).lean();
          if (doc) {
            return {
              ...doc,
              _id: doc._id.toString(),
              id: doc._id.toString(),
              userId: String(doc.userId),
              createdAt: doc.createdAt instanceof Date ? doc.createdAt.toISOString() : String(doc.createdAt),
              updatedAt: doc.updatedAt instanceof Date ? doc.updatedAt.toISOString() : String(doc.updatedAt),
            };
          }
        }
      } catch {
        // fallback to offline
      }
    }

    const all = loadOfflineWater();
    const found = all.find(w => w._id === id || w.id === id);
    if (!found) return null;
    if (userId && String(found.userId) !== String(userId)) return null;
    return { ...found, id: found._id };
  }

  /**
   * Create a new water log for an authenticated user
   */
  static async create(data: {
    userId: string;
    amount: number;
    date?: string;
    time?: string;
    beverage?: string;
  }): Promise<WaterLogItemData> {
    const targetDate = data.date || new Date().toISOString().split('T')[0];
    const targetTime = data.time || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const beverage = data.beverage || 'water';

    if (isMongoDBConnected()) {
      try {
        const doc = await MongooseWaterLog.create({
          userId: String(data.userId),
          amount: Number(data.amount),
          date: targetDate,
          time: targetTime,
          beverage,
        });

        return {
          ...doc.toObject(),
          _id: doc._id.toString(),
          id: doc._id.toString(),
          userId: String(doc.userId),
          createdAt: doc.createdAt.toISOString(),
          updatedAt: doc.updatedAt.toISOString(),
        };
      } catch (err) {
        console.warn('Mongoose WaterLog create fallback:', err);
      }
    }

    // Local JSON fallback
    const all = loadOfflineWater();
    const newId = 'wtr_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7);
    const nowIso = new Date().toISOString();

    const newRecord: WaterLogItemData = {
      _id: newId,
      id: newId,
      userId: String(data.userId),
      amount: Number(data.amount),
      date: targetDate,
      time: targetTime,
      beverage,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    all.push(newRecord);
    saveOfflineWater(all);
    return newRecord;
  }

  /**
   * Update an existing water log, verifying user ownership
   */
  static async update(
    id: string,
    userId: string,
    updates: Partial<{ amount: number; date: string; time: string; beverage: string }>
  ): Promise<WaterLogItemData | null> {
    if (isMongoDBConnected()) {
      try {
        if (mongoose.Types.ObjectId.isValid(id)) {
          const doc = await MongooseWaterLog.findOneAndUpdate(
            { _id: id, userId: String(userId) },
            { $set: updates },
            { returnDocument: 'after', runValidators: true }
          ).lean();

          if (doc) {
            return {
              ...doc,
              _id: doc._id.toString(),
              id: doc._id.toString(),
              userId: String(doc.userId),
              createdAt: doc.createdAt instanceof Date ? doc.createdAt.toISOString() : String(doc.createdAt),
              updatedAt: doc.updatedAt instanceof Date ? doc.updatedAt.toISOString() : String(doc.updatedAt),
            };
          }
        }
      } catch (err) {
        console.warn('Mongoose WaterLog update fallback:', err);
      }
    }

    const all = loadOfflineWater();
    const index = all.findIndex(w => (w._id === id || w.id === id) && String(w.userId) === String(userId));
    if (index === -1) return null;

    const updatedRecord: WaterLogItemData = {
      ...all[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    all[index] = updatedRecord;
    saveOfflineWater(all);
    return { ...updatedRecord, id: updatedRecord._id };
  }

  /**
   * Delete an existing water log, verifying user ownership
   */
  static async delete(id: string, userId: string): Promise<boolean> {
    if (isMongoDBConnected()) {
      try {
        if (mongoose.Types.ObjectId.isValid(id)) {
          const result = await MongooseWaterLog.deleteOne({ _id: id, userId: String(userId) });
          if (result.deletedCount && result.deletedCount > 0) {
            return true;
          }
        }
      } catch (err) {
        console.warn('Mongoose WaterLog delete fallback:', err);
      }
    }

    const all = loadOfflineWater();
    const initialLen = all.length;
    const filtered = all.filter(w => !((w._id === id || w.id === id) && String(w.userId) === String(userId)));

    if (filtered.length < initialLen) {
      saveOfflineWater(filtered);
      return true;
    }
    return false;
  }
}
