import mongoose, { Document, Schema, Model } from 'mongoose';
import fs from 'fs';
import path from 'path';
import { isMongoDBConnected } from '../config/db';

export interface IWeightLogDocument extends Document {
  _id: any;
  userId: any;
  weight: number;
  date: string; // YYYY-MM-DD
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const weightLogSchema = new Schema<IWeightLogDocument>(
  {
    userId: {
      type: Schema.Types.Mixed,
      required: [true, 'User ID is required for weight entry'],
      index: true,
    },
    weight: {
      type: Number,
      required: [true, 'Weight is required'],
      min: [20, 'Weight must be at least 20 kg'],
      max: [400, 'Weight cannot exceed 400 kg'],
    },
    date: {
      type: String,
      required: [true, 'Date is required (YYYY-MM-DD)'],
      default: () => new Date().toISOString().split('T')[0],
      index: true,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

weightLogSchema.index({ userId: 1, date: -1 });

export const MongooseWeightLog: Model<IWeightLogDocument> =
  mongoose.models.WeightLog || mongoose.model<IWeightLogDocument>('WeightLog', weightLogSchema);

// ==========================================
// Offline Local Fallback Store
// ==========================================
export interface WeightLogItemData {
  _id: string;
  id?: string;
  userId: string;
  weight: number;
  date: string;
  notes?: string;
  change?: number; // Change from previous chronological entry
  createdAt: string;
  updatedAt: string;
}

const DATA_DIR = path.join(process.cwd(), 'data');
const WEIGHTS_FILE = path.join(DATA_DIR, 'weights.json');

function ensureWeightsFile(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(WEIGHTS_FILE)) {
      fs.writeFileSync(WEIGHTS_FILE, JSON.stringify([], null, 2), 'utf-8');
    }
  } catch (err) {
    console.warn('Could not ensure weights.json file exists:', err);
  }
}

function loadOfflineWeights(): WeightLogItemData[] {
  ensureWeightsFile();
  try {
    const raw = fs.readFileSync(WEIGHTS_FILE, 'utf-8');
    return JSON.parse(raw) as WeightLogItemData[];
  } catch (err) {
    console.warn('Could not read weights.json file:', err);
  }
  return [];
}

function saveOfflineWeights(weights: WeightLogItemData[]): void {
  ensureWeightsFile();
  try {
    fs.writeFileSync(WEIGHTS_FILE, JSON.stringify(weights, null, 2), 'utf-8');
  } catch (err) {
    console.warn('Could not save weights.json file:', err);
  }
}

/**
 * Calculates change from previous chronological entry for a list of weight logs
 */
export function attachWeightChanges(records: WeightLogItemData[]): WeightLogItemData[] {
  // Sort chronologically ascending to calculate diffs
  const chronological = [...records].sort((a, b) => {
    const dComp = a.date.localeCompare(b.date);
    if (dComp !== 0) return dComp;
    return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
  });

  const withChanges = chronological.map((rec, index) => {
    let change = 0;
    if (index > 0) {
      const prevWeight = chronological[index - 1].weight;
      change = Math.round((rec.weight - prevWeight) * 10) / 10;
    }
    return {
      ...rec,
      change,
    };
  });

  // Return sorted descending (newest first) for UI presentation
  return withChanges.sort((a, b) => {
    const dComp = b.date.localeCompare(a.date);
    if (dComp !== 0) return dComp;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

export class WeightLogModel {
  static async findByUser(userId: string): Promise<WeightLogItemData[]> {
    if (isMongoDBConnected()) {
      try {
        const userConditions: any[] = [{ userId: String(userId) }];
        if (mongoose.Types.ObjectId.isValid(userId)) {
          userConditions.push({ userId: new mongoose.Types.ObjectId(userId) });
        }
        const docs = await MongooseWeightLog.find({ $or: userConditions })
          .sort({ date: -1, createdAt: -1 })
          .lean();
        const mapped = docs.map(d => ({
          ...d,
          _id: d._id.toString(),
          id: d._id.toString(),
          userId: String(d.userId),
          createdAt: d.createdAt instanceof Date ? d.createdAt.toISOString() : String(d.createdAt),
          updatedAt: d.updatedAt instanceof Date ? d.updatedAt.toISOString() : String(d.updatedAt),
        }));
        return attachWeightChanges(mapped);
      } catch (err) {
        console.warn('Mongoose WeightLog find fallback:', err);
      }
    }

    const all = loadOfflineWeights();
    const userWeights = all
      .filter(w => String(w.userId) === String(userId))
      .map(w => ({ ...w, id: w._id }));
    return attachWeightChanges(userWeights);
  }

  static async findById(id: string, userId?: string): Promise<WeightLogItemData | null> {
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
        const doc = await MongooseWeightLog.findOne(query).lean();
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
      } catch {
        // fallback
      }
    }

    const all = loadOfflineWeights();
    const found = all.find(w => (w._id === id || w.id === id) && (!userId || String(w.userId) === String(userId)));
    return found ? { ...found, id: found._id } : null;
  }

  static async create(data: {
    userId: string;
    weight: number;
    date?: string;
    notes?: string;
  }): Promise<WeightLogItemData> {
    const entryDate = data.date || new Date().toISOString().split('T')[0];

    if (isMongoDBConnected()) {
      try {
        const doc = await MongooseWeightLog.create({
          userId: String(data.userId),
          weight: Number(data.weight),
          date: entryDate,
          notes: data.notes || '',
        });
        return {
          ...doc.toJSON(),
          _id: doc._id.toString(),
          id: doc._id.toString(),
          userId: String(doc.userId),
          createdAt: doc.createdAt instanceof Date ? doc.createdAt.toISOString() : String(doc.createdAt),
          updatedAt: doc.updatedAt instanceof Date ? doc.updatedAt.toISOString() : String(doc.updatedAt),
        };
      } catch (err) {
        console.warn('Mongoose WeightLog create fallback:', err);
      }
    }

    const all = loadOfflineWeights();
    const nowIso = new Date().toISOString();
    const newEntry: WeightLogItemData = {
      _id: 'wt_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      userId: String(data.userId),
      weight: Number(data.weight),
      date: entryDate,
      notes: data.notes || '',
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    newEntry.id = newEntry._id;
    all.unshift(newEntry);
    saveOfflineWeights(all);
    return newEntry;
  }

  static async update(
    id: string,
    userId: string,
    updates: { weight?: number; date?: string; notes?: string }
  ): Promise<WeightLogItemData | null> {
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

        const updated = await MongooseWeightLog.findOneAndUpdate(
          {
            $or: idConditions,
            $and: [{ $or: userConditions }],
          },
          { $set: updates },
          { returnDocument: 'after' }
        ).lean();
        if (updated) {
          return {
            ...updated,
            _id: updated._id.toString(),
            id: updated._id.toString(),
            userId: String(updated.userId),
            createdAt: updated.createdAt instanceof Date ? updated.createdAt.toISOString() : String(updated.createdAt),
            updatedAt: updated.updatedAt instanceof Date ? updated.updatedAt.toISOString() : String(updated.updatedAt),
          };
        }
      } catch (err) {
        console.warn('Mongoose WeightLog update fallback:', err);
      }
    }

    const all = loadOfflineWeights();
    const idx = all.findIndex(w => (w._id === id || w.id === id) && String(w.userId) === String(userId));
    if (idx === -1) return null;

    all[idx] = {
      ...all[idx],
      weight: updates.weight !== undefined ? Number(updates.weight) : all[idx].weight,
      date: updates.date !== undefined ? updates.date : all[idx].date,
      notes: updates.notes !== undefined ? updates.notes : all[idx].notes,
      updatedAt: new Date().toISOString(),
    };
    saveOfflineWeights(all);
    return { ...all[idx], id: all[idx]._id };
  }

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

        const res = await MongooseWeightLog.deleteOne({
          $or: idConditions,
          $and: [{ $or: userConditions }],
        });
        if (res.deletedCount && res.deletedCount > 0) {
          return true;
        }
      } catch (err) {
        console.warn('Mongoose WeightLog delete fallback:', err);
      }
    }

    const all = loadOfflineWeights();
    const initialLen = all.length;
    const filtered = all.filter(w => !((w._id === id || w.id === id) && String(w.userId) === String(userId)));
    if (filtered.length !== initialLen) {
      saveOfflineWeights(filtered);
      return true;
    }
    return false;
  }

  static async getEarliestWeight(userId: string): Promise<number | null> {
    const list = await this.findByUser(userId);
    if (!list.length) return null;
    // Earliest chronological
    const sorted = [...list].sort((a, b) => a.date.localeCompare(b.date));
    return sorted[0].weight;
  }

  static async getLatestWeight(userId: string): Promise<number | null> {
    const list = await this.findByUser(userId);
    if (!list.length) return null;
    // Latest date/createdAt
    return list[0].weight;
  }
}
