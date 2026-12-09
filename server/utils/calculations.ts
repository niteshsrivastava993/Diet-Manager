/**
 * Calculate Body Mass Index (BMI)
 * Formula: weight (kg) / (height (m))^2
 */
export function calculateBMI(weightKg: number, heightCm: number): number {
  if (!weightKg || !heightCm || heightCm <= 0) return 0;
  const heightM = heightCm / 100;
  const bmi = weightKg / (heightM * heightM);
  return Math.round(bmi * 10) / 10;
}

/**
 * Get standard BMI category
 */
export function getBMICategory(bmi: number): string {
  if (bmi <= 0) return 'Unknown';
  if (bmi < 18.5) return 'Underweight';
  if (bmi < 25) return 'Normal weight';
  if (bmi < 30) return 'Overweight';
  return 'Obese';
}

export interface CalorieCalculationInput {
  weightKg: number;
  heightCm: number;
  age: number;
  gender?: string;
  activityLevel?: string;
  goal?: string;
}

/**
 * Calculate Estimated Daily Calorie Target using Mifflin-St Jeor Equation
 */
export function calculateDailyCalorieTarget(params: CalorieCalculationInput): number {
  const { weightKg, heightCm, age, gender = 'female', activityLevel = 'Moderate', goal = 'Maintain Weight' } = params;
  if (!weightKg || !heightCm || !age) return 2000;

  // Base BMR
  let bmr = 10 * weightKg + 6.25 * heightCm - 5 * age;
  const g = (gender || '').toLowerCase();
  if (g.includes('female') || g.includes('woman')) {
    bmr -= 161;
  } else if (g.includes('male') || g.includes('man')) {
    bmr += 5;
  } else {
    bmr -= 78; // neutral midpoint
  }

  // Activity level multiplier
  let multiplier = 1.375;
  const act = (activityLevel || '').toLowerCase();
  if (act.includes('sedentary')) {
    multiplier = 1.2;
  } else if (act.includes('light')) {
    multiplier = 1.375;
  } else if (act.includes('moderate')) {
    multiplier = 1.55;
  } else if (act.includes('active')) {
    multiplier = 1.725;
  }

  const tdee = bmr * multiplier;

  // Goal adjustment
  let target = tdee;
  const goalLower = (goal || '').toLowerCase();
  if (goalLower.includes('loss')) {
    target = tdee - 500;
  } else if (goalLower.includes('gain')) {
    target = tdee + 500;
  }

  // Safe minimum floor of 1200 kcal
  return Math.max(1200, Math.round(target / 10) * 10);
}

export type GoalType = 'Weight Loss' | 'Maintain Weight' | 'Weight Gain';

export interface GoalProgressResult {
  currentWeight: number;
  targetWeight: number;
  startingWeight: number;
  goalType: GoalType;
  progressPercentage: number;
  remainingWeight: number;
  statusText: string;
  isCompleted: boolean;
}

/**
 * Calculates dynamic goal progress handling Weight Loss, Weight Gain, Maintain Weight,
 * with clamping between 0 and 100% and safe edge-case handling.
 */
export function calculateGoalProgress(
  currentWeight: number,
  targetWeight: number,
  startingWeight?: number,
  goalType: GoalType = 'Weight Loss'
): GoalProgressResult {
  const cur = Number(currentWeight) || 64.2;
  const tgt = Number(targetWeight) || 60.0;
  const start = Number(startingWeight) || cur;

  // 1. Maintain Weight
  if (goalType === 'Maintain Weight') {
    const diff = Math.abs(cur - tgt);
    const isMaintaining = diff <= 1.5;
    const pct = isMaintaining ? 100 : Math.max(0, Math.min(100, Math.round((1 - diff / (tgt || 60)) * 100)));
    return {
      currentWeight: cur,
      targetWeight: tgt,
      startingWeight: start,
      goalType,
      progressPercentage: isNaN(pct) ? 100 : pct,
      remainingWeight: Math.round(diff * 10) / 10,
      statusText: isMaintaining ? 'Target Maintained' : `${(Math.round(diff * 10) / 10)} kg deviation`,
      isCompleted: isMaintaining,
    };
  }

  // 2. Weight Loss
  if (goalType === 'Weight Loss') {
    const totalToLose = start - tgt;
    const lostSoFar = start - cur;
    const remainingToLose = Math.max(0, cur - tgt);

    let progress = 0;
    if (totalToLose <= 0) {
      progress = cur <= tgt ? 100 : 0;
    } else {
      progress = (lostSoFar / totalToLose) * 100;
    }

    const clamped = Math.max(0, Math.min(100, Math.round(progress)));
    const remainingRounded = Math.round(Math.abs(remainingToLose) * 10) / 10;
    const isCompleted = cur <= tgt;

    return {
      currentWeight: cur,
      targetWeight: tgt,
      startingWeight: start,
      goalType,
      progressPercentage: isNaN(clamped) ? 0 : clamped,
      remainingWeight: remainingRounded,
      statusText: isCompleted ? 'Goal Achieved' : `${remainingRounded} kg to lose`,
      isCompleted,
    };
  }

  // 3. Weight Gain
  const totalToGain = tgt - start;
  const gainedSoFar = cur - start;
  const remainingToGain = Math.max(0, tgt - cur);

  let progress = 0;
  if (totalToGain <= 0) {
    progress = cur >= tgt ? 100 : 0;
  } else {
    progress = (gainedSoFar / totalToGain) * 100;
  }

  const clamped = Math.max(0, Math.min(100, Math.round(progress)));
  const remainingRounded = Math.round(Math.abs(remainingToGain) * 10) / 10;
  const isCompleted = cur >= tgt;

  return {
    currentWeight: cur,
    targetWeight: tgt,
    startingWeight: start,
    goalType,
    progressPercentage: isNaN(clamped) ? 0 : clamped,
    remainingWeight: remainingRounded,
    statusText: isCompleted ? 'Goal Achieved' : `${remainingRounded} kg to gain`,
    isCompleted,
  };
}

/**
 * Supported activities for Phase 7 Exercise Log
 */
export const SUPPORTED_ACTIVITIES = ['Walking', 'Running', 'Cycling', 'Gym', 'Yoga'] as const;
export type SupportedActivity = typeof SUPPORTED_ACTIVITIES[number];

/**
 * Metabolic Equivalent of Task (MET) values for supported activities
 * Standard physical activity metabolic reference values:
 * - Walking (brisk, ~3.5 mph): 3.8 MET
 * - Running (moderate jog/run, ~6 mph): 9.8 MET
 * - Cycling (moderate leisure/commute, ~12 mph): 7.5 MET
 * - Gym (resistance / circuit training): 5.5 MET
 * - Yoga (hatha / vinyasa flow): 3.0 MET
 */
export const EXERCISE_METS: Record<string, number> = {
  Walking: 3.8,
  Running: 9.8,
  Cycling: 7.5,
  Gym: 5.5,
  Yoga: 3.0,
};

/**
 * Deterministic calculation of calories burned during physical activity.
 * Formula: Calories = MET * Weight(kg) * (DurationMinutes / 60)
 * Uses the user's profile weight when available or falls back to a neutral 70 kg standard.
 * The same input will always produce the identical calorie outcome.
 */
export function calculateExerciseCalories(
  activity: string,
  durationMinutes: number,
  userWeightKg: number = 70
): number {
  const normActivity = (activity || '').trim();
  // Find case-insensitive matching key if user enters e.g. "walking" or "Walking"
  const matchedKey = SUPPORTED_ACTIVITIES.find(
    a => a.toLowerCase() === normActivity.toLowerCase()
  ) || 'Walking';

  const met = EXERCISE_METS[matchedKey] || 3.8;
  const weight = userWeightKg && userWeightKg > 0 ? userWeightKg : 70;
  const duration = Math.max(0, Number(durationMinutes) || 0);

  const calories = Math.round(met * weight * (duration / 60));
  return calories;
}

