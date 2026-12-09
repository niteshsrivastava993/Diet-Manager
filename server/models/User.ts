import mongoose, { Document, Schema, Model } from 'mongoose';
import bcrypt from 'bcrypt';
import fs from 'fs';
import path from 'path';
import { calculateBMI, calculateDailyCalorieTarget } from '../utils/calculations';
import { isMongoDBConnected } from '../config/db';

export interface IUserDocument extends Document {
  _id: any;
  name: string;
  email: string;
  password: string;
  age: number;
  gender: string;
  height: number;
  weight: number;
  targetWeight: number;
  activityLevel: 'Sedentary' | 'Light' | 'Moderate' | 'Active';
  goal: 'Weight Loss' | 'Maintain Weight' | 'Weight Gain';
  dietPreference: 'Vegetarian' | 'Non-Vegetarian' | 'Balanced';
  bmi: number;
  dailyCalorieTarget: number;
  avatar: string;
  createdAt: Date;
  updatedAt: Date;
  comparePassword(candidate: string): Promise<boolean>;
  toJSON(): any;
}

const userSchema = new Schema<IUserDocument>(
  {
    name: {
      type: String,
      required: [true, 'Please provide a name'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Please provide an email'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, 'Please provide a password'],
      minlength: 8,
      select: false,
    },
    age: {
      type: Number,
      default: 28,
      min: 10,
      max: 120,
    },
    gender: {
      type: String,
      default: 'female',
    },
    height: {
      type: Number,
      default: 168, // cm
    },
    weight: {
      type: Number,
      default: 64.2, // kg
    },
    targetWeight: {
      type: Number,
      default: 60.0, // kg
    },
    activityLevel: {
      type: String,
      enum: ['Sedentary', 'Light', 'Moderate', 'Active'],
      default: 'Moderate',
    },
    goal: {
      type: String,
      enum: ['Weight Loss', 'Maintain Weight', 'Weight Gain'],
      default: 'Weight Loss',
    },
    dietPreference: {
      type: String,
      enum: ['Vegetarian', 'Non-Vegetarian', 'Balanced'],
      default: 'Balanced',
    },
    bmi: {
      type: Number,
      default: 22.7,
    },
    dailyCalorieTarget: {
      type: Number,
      default: 2100,
    },
    avatar: {
      type: String,
      default: '🥑',
    },
  },
  {
    timestamps: true,
  }
);

// Hash password before saving via Mongoose
userSchema.pre('save', async function () {
  if (this.isModified('height') || this.isModified('weight')) {
    this.bmi = calculateBMI(this.weight, this.height);
  }
  if (
    this.isModified('height') ||
    this.isModified('weight') ||
    this.isModified('age') ||
    this.isModified('gender') ||
    this.isModified('activityLevel') ||
    this.isModified('goal')
  ) {
    this.dailyCalorieTarget = calculateDailyCalorieTarget({
      weightKg: this.weight,
      heightCm: this.height,
      age: this.age,
      gender: this.gender,
      activityLevel: this.activityLevel,
      goal: this.goal,
    });
  }

  if (!this.isModified('password')) {
    return;
  }

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Compare password method
userSchema.methods.comparePassword = async function (candidate: string): Promise<boolean> {
  return bcrypt.compare(candidate, this.password);
};

// Exclude password from JSON serialization
userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  return obj;
};

export const MongooseUser: Model<IUserDocument> =
  mongoose.models.User || mongoose.model<IUserDocument>('User', userSchema);

// ==========================================
// Offline Local Fallback Store
// ==========================================
// Ensures full functionality without requiring an external mongod daemon on offline localhost

interface StoredUser {
  _id: string;
  name: string;
  email: string;
  password: string; // bcrypt hashed
  age: number;
  gender: string;
  height: number;
  weight: number;
  targetWeight: number;
  activityLevel: 'Sedentary' | 'Light' | 'Moderate' | 'Active';
  goal: 'Weight Loss' | 'Maintain Weight' | 'Weight Gain';
  dietPreference: 'Vegetarian' | 'Non-Vegetarian' | 'Balanced';
  bmi: number;
  dailyCalorieTarget: number;
  avatar: string;
  createdAt: string;
  updatedAt: string;
}

const DATA_DIR = path.join(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'users.json');

function ensureDataFile(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(DATA_FILE)) {
      fs.writeFileSync(DATA_FILE, JSON.stringify([], null, 2), 'utf-8');
    }
  } catch (err) {
    console.warn('Could not initialize users.json file:', err);
  }
}

function loadOfflineUsers(): StoredUser[] {
  ensureDataFile();
  try {
    if (fs.existsSync(DATA_FILE)) {
      const content = fs.readFileSync(DATA_FILE, 'utf-8');
      return JSON.parse(content || '[]');
    }
  } catch {
    // fallback
  }
  return [];
}

function saveOfflineUsers(users: StoredUser[]): void {
  ensureDataFile();
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(users, null, 2), 'utf-8');
  } catch (err) {
    console.warn('Could not save users.json file:', err);
  }
}

export class OfflineUserWrapper {
  private user: StoredUser;

  constructor(user: StoredUser) {
    this.user = user;
  }

  get _id(): string {
    return this.user._id;
  }

  get id(): string {
    return this.user._id;
  }

  get name(): string {
    return this.user.name;
  }

  get email(): string {
    return this.user.email;
  }

  get password(): string {
    return this.user.password;
  }

  get age(): number {
    return this.user.age;
  }

  get gender(): string {
    return this.user.gender;
  }

  get height(): number {
    return this.user.height;
  }

  get weight(): number {
    return this.user.weight;
  }

  get targetWeight(): number {
    return this.user.targetWeight;
  }

  get activityLevel(): 'Sedentary' | 'Light' | 'Moderate' | 'Active' {
    return this.user.activityLevel;
  }

  get goal(): 'Weight Loss' | 'Maintain Weight' | 'Weight Gain' {
    return this.user.goal;
  }

  get dietPreference(): 'Vegetarian' | 'Non-Vegetarian' | 'Balanced' {
    return this.user.dietPreference;
  }

  get bmi(): number {
    return this.user.bmi;
  }

  get dailyCalorieTarget(): number {
    return this.user.dailyCalorieTarget;
  }

  get avatar(): string {
    return this.user.avatar;
  }

  get createdAt(): string {
    return this.user.createdAt;
  }

  get updatedAt(): string {
    return this.user.updatedAt;
  }

  async comparePassword(candidate: string): Promise<boolean> {
    return bcrypt.compare(candidate, this.user.password);
  }

  toJSON(): any {
    const copy = { ...this.user };
    delete (copy as any).password;
    return copy;
  }
}

/**
 * Unified User Repository Model
 * Automatically proxies between Mongoose and offline storage
 */
export const UserModel = {
  async findOneByEmail(email: string, includePassword = false): Promise<any> {
    const normalizedEmail = email.trim().toLowerCase();
    if (isMongoDBConnected()) {
      const query = MongooseUser.findOne({ email: normalizedEmail });
      if (includePassword) {
        query.select('+password');
      }
      return query.exec();
    }

    const users = loadOfflineUsers();
    const found = users.find(u => u.email === normalizedEmail);
    if (!found) return null;
    return new OfflineUserWrapper(found);
  },

  async findById(id: string, includePassword = false): Promise<any> {
    if (isMongoDBConnected()) {
      const query = MongooseUser.findById(id);
      if (includePassword) {
        query.select('+password');
      }
      return query.exec();
    }

    const users = loadOfflineUsers();
    const found = users.find(u => u._id === id);
    if (!found) return null;
    return new OfflineUserWrapper(found);
  },

  async create(userData: {
    name: string;
    email: string;
    password: string;
    age?: number;
    gender?: string;
    height?: number;
    weight?: number;
    targetWeight?: number;
    activityLevel?: 'Sedentary' | 'Light' | 'Moderate' | 'Active';
    goal?: 'Weight Loss' | 'Maintain Weight' | 'Weight Gain';
    dietPreference?: 'Vegetarian' | 'Non-Vegetarian' | 'Balanced';
    avatar?: string;
  }): Promise<any> {
    const email = userData.email.trim().toLowerCase();
    const height = userData.height ?? 168;
    const weight = userData.weight ?? 64.2;
    const age = userData.age ?? 28;
    const gender = userData.gender ?? 'female';
    const activityLevel = userData.activityLevel ?? 'Moderate';
    const goal = userData.goal ?? 'Weight Loss';
    const dietPreference = userData.dietPreference ?? 'Balanced';
    const targetWeight = userData.targetWeight ?? 60.0;
    const avatar = userData.avatar ?? '🥑';

    const bmi = calculateBMI(weight, height);
    const dailyCalorieTarget = calculateDailyCalorieTarget({
      weightKg: weight,
      heightCm: height,
      age,
      gender,
      activityLevel,
      goal,
    });

    if (isMongoDBConnected()) {
      const user = new MongooseUser({
        name: userData.name.trim(),
        email,
        password: userData.password,
        age,
        gender,
        height,
        weight,
        targetWeight,
        activityLevel,
        goal,
        dietPreference,
        avatar,
        bmi,
        dailyCalorieTarget,
      });
      await user.save();
      return user;
    }

    // Offline password hashing
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(userData.password, salt);

    const now = new Date().toISOString();
    const newUser: StoredUser = {
      _id: 'usr_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
      name: userData.name.trim(),
      email,
      password: hashedPassword,
      age,
      gender,
      height,
      weight,
      targetWeight,
      activityLevel,
      goal,
      dietPreference,
      bmi,
      dailyCalorieTarget,
      avatar,
      createdAt: now,
      updatedAt: now,
    };

    const users = loadOfflineUsers();
    users.push(newUser);
    saveOfflineUsers(users);

    return new OfflineUserWrapper(newUser);
  },

  async updateProfile(
    userId: string,
    updates: {
      name?: string;
      age?: number;
      gender?: string;
      height?: number;
      weight?: number;
      targetWeight?: number;
      activityLevel?: 'Sedentary' | 'Light' | 'Moderate' | 'Active';
      goal?: 'Weight Loss' | 'Maintain Weight' | 'Weight Gain';
      dietPreference?: 'Vegetarian' | 'Non-Vegetarian' | 'Balanced';
      avatar?: string;
    }
  ): Promise<any> {
    if (isMongoDBConnected()) {
      const user = await MongooseUser.findById(userId);
      if (!user) return null;

      if (updates.name !== undefined) user.name = updates.name.trim();
      if (updates.age !== undefined) user.age = Number(updates.age);
      if (updates.gender !== undefined) user.gender = updates.gender;
      if (updates.height !== undefined) user.height = Number(updates.height);
      if (updates.weight !== undefined) user.weight = Number(updates.weight);
      if (updates.targetWeight !== undefined) user.targetWeight = Number(updates.targetWeight);
      if (updates.activityLevel !== undefined) user.activityLevel = updates.activityLevel;
      if (updates.goal !== undefined) user.goal = updates.goal;
      if (updates.dietPreference !== undefined) user.dietPreference = updates.dietPreference;
      if (updates.avatar !== undefined) user.avatar = updates.avatar;

      user.bmi = calculateBMI(user.weight, user.height);
      user.dailyCalorieTarget = calculateDailyCalorieTarget({
        weightKg: user.weight,
        heightCm: user.height,
        age: user.age,
        gender: user.gender,
        activityLevel: user.activityLevel,
        goal: user.goal,
      });

      await user.save();
      return user;
    }

    const users = loadOfflineUsers();
    const idx = users.findIndex(u => u._id === userId);
    if (idx === -1) return null;

    const current = users[idx];
    const updated: StoredUser = {
      ...current,
      name: updates.name !== undefined ? updates.name.trim() : current.name,
      age: updates.age !== undefined ? Number(updates.age) : current.age,
      gender: updates.gender !== undefined ? updates.gender : current.gender,
      height: updates.height !== undefined ? Number(updates.height) : current.height,
      weight: updates.weight !== undefined ? Number(updates.weight) : current.weight,
      targetWeight: updates.targetWeight !== undefined ? Number(updates.targetWeight) : current.targetWeight,
      activityLevel: updates.activityLevel !== undefined ? updates.activityLevel : current.activityLevel,
      goal: updates.goal !== undefined ? updates.goal : current.goal,
      dietPreference: updates.dietPreference !== undefined ? updates.dietPreference : current.dietPreference,
      avatar: updates.avatar !== undefined ? updates.avatar : current.avatar,
      updatedAt: new Date().toISOString(),
      bmi: 0,
      dailyCalorieTarget: 0,
    };

    updated.bmi = calculateBMI(updated.weight, updated.height);
    updated.dailyCalorieTarget = calculateDailyCalorieTarget({
      weightKg: updated.weight,
      heightCm: updated.height,
      age: updated.age,
      gender: updated.gender,
      activityLevel: updated.activityLevel,
      goal: updated.goal,
    });

    users[idx] = updated;
    saveOfflineUsers(users);

    return new OfflineUserWrapper(updated);
  },
};
