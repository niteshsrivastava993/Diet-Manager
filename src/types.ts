export type CategoryType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

/**
 * Master Food Item definition for the nutrition library/database
 */
export interface Food {
  id: string;
  name: string;
  category: CategoryType;
  calories: number;
  protein: number; // in grams
  carbs: number;   // in grams
  fat: number;     // in grams
  fiber?: number;  // in grams
  sugar?: number;  // in grams
  sodium?: number; // in mg
  servingSize: string;
  icon: string;
  isCustom?: boolean;
}

/**
 * Individual Meal Item logged by the user
 */
export interface MealItem {
  id: string;
  name: string;
  category: CategoryType;
  calories: number;
  protein: number; // in grams
  carbs: number;   // in grams
  fat: number;     // in grams
  portion: string;
  icon: string;
  time: string;
  foodId?: string;
  servings?: number;
}

/**
 * Composite Meal session (e.g. Breakfast, Lunch, Dinner, Snack group)
 */
export interface Meal {
  id: string;
  name: string;
  category: CategoryType;
  items: MealItem[];
  totalCalories: number;
  totalProtein: number;
  totalCarbs: number;
  totalFat: number;
  time: string;
  date: string;
  notes?: string;
}

/**
 * User goals and nutrition targets
 */
export interface UserGoal {
  id?: string;
  dailyCaloriesTarget: number;
  proteinTarget: number;
  carbsTarget: number;
  fatTarget: number;
  waterTargetMl: number;
  exerciseCalorieTarget: number;
  currentWeightKg: number;
  targetWeightKg: number;
  startWeightKg: number;
  dailyStreak: number;
  goalType?: 'Weight Loss' | 'Maintain Weight' | 'Weight Gain';
  progressPercentage?: number;
  remainingWeight?: number;
  statusText?: string;
  isCompleted?: boolean;
}

/**
 * Hydration log record
 */
export interface WaterLog {
  id: string;
  _id?: string;
  userId?: string;
  amount?: number;
  amountMl: number;
  beverage: 'water' | 'herbal tea' | 'green juice' | 'electrolyte' | string;
  time: string;
  date?: string;
  createdAt?: string;
  updatedAt?: string;
  timestamp?: number;
}

export interface DailyWaterSummary {
  date: string;
  totalMl: number;
  totalL: string;
  count: number;
}

/**
 * Exercise / Physical activity log record
 */
export interface ExerciseLog {
  id: string;
  _id?: string;
  userId?: string;
  activity?: 'Walking' | 'Running' | 'Cycling' | 'Gym' | 'Yoga' | string;
  duration?: number;
  durationMin: number;
  caloriesBurned: number;
  date?: string;
  time?: string;
  name: string;
  category: 'Cardio' | 'Strength' | 'Flexibility' | 'HIIT' | 'Outdoor' | string;
  intensity?: 'Low' | 'Moderate' | 'High' | string;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

// Backward compatibility alias for existing components
export type ExerciseItem = ExerciseLog;

export interface ExerciseTodaySummary {
  date: string;
  totalCaloriesBurned: number;
  totalDurationMin: number;
  targetCalories: number;
  percentage: number;
  remainingCalories: number;
  count: number;
  logs: ExerciseLog[];
}

/**
 * Weight tracking record
 */
export interface WeightLog {
  id?: string;
  date: string;
  weightKg: number;
  change?: number; // Change from previous weigh-in (e.g. -0.4 kg)
  notes?: string;
  timestamp?: number;
}

// Backward compatibility alias
export type WeightRecord = WeightLog;

/**
 * Aggregated daily performance report
 */
export interface DayReport {
  id?: string;
  day: string;
  date?: string;
  caloriesIn: number;
  caloriesBurned: number;
  waterMl: number;
  proteinG: number;
  carbsG?: number;
  fatG?: number;
  score: number;
  notes?: string;
}

/**
 * Portal navigation destinations
 */
export type PortalType = 'portal_grid' | 'meal_planner' | 'track_goals' | 'water_intake' | 'exercise_log' | 'reports';

/**
 * User profile and biometric details
 */
export interface UserProfile {
  id?: string;
  name: string;
  email?: string;
  avatar: string;
  title: string;
  age: number;
  gender?: 'female' | 'male' | 'non-binary' | 'prefer-not-to-say' | string;
  heightCm: number;
  weightKg: number;
  targetWeightKg: number;
  dietPreference: string;
  activityLevel: string;
  goal?: string;
  bmi?: number;
  dailyCalorieTarget?: number;
  joinedDate: string;
  createdAt?: string;
  updatedAt?: string;
}

/**
 * Real authenticated user model from backend (MongoDB/Express)
 */
export interface AuthUser {
  id: string;
  _id?: string;
  name: string;
  email: string;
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
  createdAt?: string;
  updatedAt?: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  confirmPassword?: string;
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

export interface LoginPayload {
  email: string;
  password: string;
}

export interface AuthResponse {
  success: boolean;
  message?: string;
  token?: string;
  user?: AuthUser;
  error?: string;
  errors?: string[];
}

/**
 * Generic API response envelope for future Express + MongoDB integration
 */
export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  error?: string;
}

/**
 * Report & Analytics data contracts for Phase 8
 */
export interface DailyCalorieReport {
  date: string;
  caloriesConsumed: number;
  dailyCalorieTarget: number;
  mealCount: number;
}

export interface DailyWaterReport {
  date: string;
  totalWaterMl: number;
  waterTargetMl: number;
  hydrationPercentage: number;
  logCount: number;
}

export interface DailyExerciseReport {
  date: string;
  caloriesBurned: number;
  durationMinutes: number;
  sessionCount: number;
}

export interface DailyConsistencyReport {
  date: string;
  mealsCompleted: boolean;
  waterCompleted: boolean;
  exerciseCompleted: boolean;
  dayScore: number;
}

export interface ConsistencyReport {
  score: number;
  explanation: string;
  daily: DailyConsistencyReport[];
}

export interface WeightTrendReport {
  startingWeight: number | null;
  latestWeight: number | null;
  targetWeight: number | null;
  change: number | null;
  goalType: string;
  history: WeightLog[];
}

export interface WeeklySummary {
  averageCalories: number;
  averageWater: string;
  averageWaterMl: number;
  exerciseMinutes: number;
  caloriesBurned: number;
  weightChange: number | null;
  consistencyScore: number;
}

export interface WeeklyReport {
  period: {
    startDate: string;
    endDate: string;
    dates: string[];
  };
  calories: {
    daily: DailyCalorieReport[];
    total: number;
    average: number;
    highestDay: { date: string; calories: number } | null;
    lowestDay: { date: string; calories: number } | null;
    averageTarget: number;
  };
  water: {
    daily: DailyWaterReport[];
    totalMl: number;
    averageMl: number;
    averagePercentage: number;
    bestDay: { date: string; totalWaterMl: number; percentage: number } | null;
  };
  exercise: {
    daily: DailyExerciseReport[];
    totalCaloriesBurned: number;
    totalDuration: number;
    totalSessions: number;
    averageDailyDuration: number;
    averageDailyBurn: number;
  };
  weight: WeightTrendReport;
  consistency: ConsistencyReport;
  summary: WeeklySummary;
}

