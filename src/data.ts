import { 
  MealItem, 
  UserGoal, 
  WaterLog, 
  ExerciseItem, 
  DayReport, 
  WeightRecord, 
  UserProfile,
  Food 
} from './types';

export const initialProfile: UserProfile = {
  name: "Maya Lin",
  avatar: "🥑",
  title: "Sculpting Wellness",
  age: 28,
  heightCm: 168,
  weightKg: 64.2,
  targetWeightKg: 60.0,
  dietPreference: "Balanced Pistachio & Paleo",
  activityLevel: "Moderately Active",
  joinedDate: "August 2026"
};

export const initialGoals: UserGoal = {
  dailyCaloriesTarget: 2100,
  proteinTarget: 130, // grams
  carbsTarget: 210,   // grams
  fatTarget: 65,      // grams
  waterTargetMl: 3000,
  exerciseCalorieTarget: 500,
  currentWeightKg: 64.2,
  targetWeightKg: 60.0,
  startWeightKg: 68.0,
  dailyStreak: 14
};

export const initialMeals: MealItem[] = [
  {
    id: "m1",
    name: "Avocado & Clay Pot Oat Bowl",
    category: "breakfast",
    calories: 390,
    protein: 16,
    carbs: 48,
    fat: 14,
    portion: "1 Bowl (320g)",
    icon: "🥣",
    time: "08:15 AM"
  },
  {
    id: "m2",
    name: "Pistachio Crust Salmon & Quinoa",
    category: "lunch",
    calories: 560,
    protein: 44,
    carbs: 38,
    fat: 22,
    portion: "1 Plate (400g)",
    icon: "🥗",
    time: "12:45 PM"
  },
  {
    id: "m3",
    name: "Peach & Chia Matcha Smoothie",
    category: "snack",
    calories: 220,
    protein: 12,
    carbs: 30,
    fat: 5,
    portion: "1 Glass (350ml)",
    icon: "🥤",
    time: "04:00 PM"
  },
  {
    id: "m4",
    name: "Eucalyptus Herb Chicken & Sweet Potato",
    category: "dinner",
    calories: 460,
    protein: 42,
    carbs: 40,
    fat: 12,
    portion: "1 Clay Bowl (380g)",
    icon: "🍗",
    time: "07:30 PM"
  }
];

export const initialWaterLogs: WaterLog[] = [
  { id: "w1", amountMl: 300, beverage: "water", time: "08:00 AM" },
  { id: "w2", amountMl: 250, beverage: "herbal tea", time: "10:15 AM" },
  { id: "w3", amountMl: 500, beverage: "water", time: "01:00 PM" },
  { id: "w4", amountMl: 250, beverage: "green juice", time: "03:45 PM" },
  { id: "w5", amountMl: 500, beverage: "water", time: "06:30 PM" }
];

export const initialExercises: ExerciseItem[] = [
  {
    id: "e1",
    name: "Morning Sculpting Pilates",
    category: "Flexibility",
    durationMin: 35,
    caloriesBurned: 180,
    intensity: "Moderate",
    time: "07:15 AM"
  },
  {
    id: "e2",
    name: "Pistachio Park Jog",
    category: "Cardio",
    durationMin: 25,
    caloriesBurned: 270,
    intensity: "High",
    time: "05:30 PM"
  }
];

export const initialWeightHistory: WeightRecord[] = [
  { id: "wt_1", date: "Jul 14", weightKg: 66.5 },
  { id: "wt_2", date: "Jul 21", weightKg: 65.8 },
  { id: "wt_3", date: "Jul 28", weightKg: 65.1 },
  { id: "wt_4", date: "Aug 04", weightKg: 64.6 },
  { id: "wt_5", date: "Aug 10", weightKg: 64.2 }
];

export const initialWeeklyReports: DayReport[] = [
  { day: "Mon", caloriesIn: 1980, caloriesBurned: 420, waterMl: 2300, proteinG: 122, score: 92 },
  { day: "Tue", caloriesIn: 2050, caloriesBurned: 510, waterMl: 2500, proteinG: 128, score: 98 },
  { day: "Wed", caloriesIn: 1890, caloriesBurned: 380, waterMl: 2100, proteinG: 118, score: 88 },
  { day: "Thu", caloriesIn: 2120, caloriesBurned: 540, waterMl: 2600, proteinG: 132, score: 100 },
  { day: "Fri", caloriesIn: 2010, caloriesBurned: 460, waterMl: 2400, proteinG: 125, score: 94 },
  { day: "Sat", caloriesIn: 2150, caloriesBurned: 620, waterMl: 2700, proteinG: 135, score: 96 },
  { day: "Sun", caloriesIn: 1630, caloriesBurned: 450, waterMl: 1800, proteinG: 114, score: 90 }
];

export const foodDatabaseSuggestions: Food[] = [
  { id: "f1", name: "Pistachio Greek Yogurt Bowl", calories: 240, protein: 20, carbs: 18, fat: 8, category: "breakfast", icon: "🥣", servingSize: "1 Bowl (250g)" },
  { id: "f2", name: "Peach Avocado Toast", calories: 310, protein: 10, carbs: 36, fat: 14, category: "breakfast", icon: "🍞", servingSize: "2 Slices" },
  { id: "f3", name: "Eucalyptus Quinoa Power Bowl", calories: 480, protein: 22, carbs: 62, fat: 16, category: "lunch", icon: "🥗", servingSize: "1 Bowl (350g)" },
  { id: "f4", name: "Terracotta Grilled Tofu & Greens", calories: 380, protein: 28, carbs: 22, fat: 18, category: "lunch", icon: "🥬", servingSize: "1 Plate (300g)" },
  { id: "f5", name: "Clay Oven Baked Salmon", calories: 520, protein: 46, carbs: 12, fat: 32, category: "dinner", icon: "🐟", servingSize: "1 Fillet + Veggies" },
  { id: "f6", name: "Clay Pot Lentil & Mushroom Stew", calories: 410, protein: 24, carbs: 54, fat: 9, category: "dinner", icon: "🍲", servingSize: "1 Clay Bowl (400g)" },
  { id: "f7", name: "Peach Almond Butter Crunch", calories: 180, protein: 6, carbs: 20, fat: 9, category: "snack", icon: "🍑", servingSize: "1 Cup" },
  { id: "f8", name: "Roasted Pistachio Clusters", calories: 160, protein: 7, carbs: 9, fat: 12, category: "snack", icon: "🥜", servingSize: "40g" }
];
