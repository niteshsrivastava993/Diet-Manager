import { 
  UserProfile, 
  UserGoal, 
  MealItem, 
  Meal, 
  Food, 
  WaterLog, 
  ExerciseLog, 
  WeightLog, 
  DayReport 
} from '../types';

/**
 * Generic base repository interface for CRUD operations
 */
export interface IRepository<T, ID = string> {
  getAll(): Promise<T[]>;
  getById(id: ID): Promise<T | null>;
  create(item: Omit<T, 'id'>): Promise<T>;
  update(id: ID, item: Partial<T>): Promise<T>;
  delete(id: ID): Promise<boolean>;
}

/**
 * Repository interface for User Profile
 */
export interface IUserProfileRepository {
  getProfile(): Promise<UserProfile>;
  updateProfile(updates: Partial<UserProfile>): Promise<UserProfile>;
}

/**
 * Repository interface for User Goals & Targets
 */
export interface IGoalsRepository {
  getGoals(): Promise<UserGoal>;
  updateGoals(updates: Partial<UserGoal>): Promise<UserGoal>;
}

/**
 * Repository interface for Meals
 */
export interface IMealRepository {
  getMeals(): Promise<MealItem[]>;
  getMealById(id: string): Promise<MealItem | null>;
  createMeal(meal: Omit<MealItem, 'id'>): Promise<MealItem>;
  updateMeal?(id: string, updates: Partial<MealItem>): Promise<MealItem | null>;
  deleteMeal(id: string): Promise<boolean>;
  getMealsByCategory(category: string): Promise<MealItem[]>;
}

/**
 * Repository interface for Hydration logs
 */
export interface IWaterRepository {
  getLogs(): Promise<WaterLog[]>;
  createLog(log: Omit<WaterLog, 'id'>): Promise<WaterLog>;
  deleteLog(id: string): Promise<boolean>;
  getTodayTotalMl(): Promise<number>;
}

/**
 * Repository interface for Physical Activities
 */
export interface IExerciseRepository {
  getExercises(): Promise<ExerciseLog[]>;
  createExercise(exercise: Omit<ExerciseLog, 'id'>): Promise<ExerciseLog>;
  deleteExercise(id: string): Promise<boolean>;
  getTodayTotalBurned(): Promise<number>;
}

/**
 * Repository interface for Analytics Reports and Weight Logs
 */
export interface IReportRepository {
  getWeeklyReports(): Promise<DayReport[]>;
  getWeightHistory(): Promise<WeightLog[]>;
  addWeightLog(record: Omit<WeightLog, 'id'>): Promise<WeightLog>;
}

/**
 * Repository interface for Master Food Database
 */
export interface IFoodRepository {
  getAllFoods(): Promise<Food[]>;
  searchFoods(query: string): Promise<Food[]>;
  addCustomFood(food: Omit<Food, 'id'>): Promise<Food>;
}

/**
 * Service contracts for high-level business logic
 */
export interface IUserProfileService {
  getProfile(): Promise<UserProfile>;
  updateProfile(updates: Partial<UserProfile>): Promise<UserProfile>;
}

export interface IGoalService {
  getGoals(): Promise<UserGoal>;
  updateGoals(updates: Partial<UserGoal>): Promise<UserGoal>;
}

export interface IMealService {
  getMeals(date?: string): Promise<MealItem[]>;
  addMeal(meal: Omit<MealItem, 'id'>, customPayload?: any): Promise<MealItem>;
  editMeal(id: string, updates: any): Promise<MealItem>;
  deleteMeal(id: string): Promise<boolean>;
  calculateMacroTotals(meals: MealItem[]): {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  };
}

export interface IWaterService {
  getWaterLogs(): Promise<WaterLog[]>;
  addWaterLog(log: Omit<WaterLog, 'id'>): Promise<WaterLog>;
  deleteWaterLog(id: string): Promise<boolean>;
  calculateHydration(logs: WaterLog[], targetMl: number): {
    totalMl: number;
    percent: number;
    remainingMl: number;
  };
}

export interface IExerciseService {
  getExercises(): Promise<ExerciseLog[]>;
  addExercise(exercise: Omit<ExerciseLog, 'id'>): Promise<ExerciseLog>;
  deleteExercise(id: string): Promise<boolean>;
  calculateBurnTotals(exercises: ExerciseLog[]): {
    totalBurned: number;
    totalMinutes: number;
  };
}

export interface IReportService {
  getWeeklyReports(): Promise<DayReport[]>;
  getWeightHistory(): Promise<WeightLog[]>;
  logWeight(weightKg: number, date?: string, notes?: string): Promise<WeightLog>;
  getSummaryStats(): Promise<{
    avgCalories: number;
    avgBurn: number;
    avgWater: number;
    complianceScore: number;
  }>;
}

export interface IFoodService {
  getFoodSuggestions(): Promise<Food[]>;
  searchFoods(query: string): Promise<Food[]>;
  addCustomFood(food: Omit<Food, 'id'>): Promise<Food>;
}
