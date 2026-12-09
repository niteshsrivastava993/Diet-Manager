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
 * Avoids NaN, Infinity, or broken percentages.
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
      statusText: isMaintaining ? 'Target Maintained' : `${Math.round(diff * 10) / 10} kg deviation`,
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
 * Metabolic Equivalent of Task (MET) values for supported activities:
 * - Walking: 3.8 MET
 * - Running: 9.8 MET
 * - Cycling: 7.5 MET
 * - Gym: 5.5 MET
 * - Yoga: 3.0 MET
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
 */
export function calculateExerciseCalories(
  activity: string,
  durationMinutes: number,
  userWeightKg: number = 70
): number {
  const normActivity = (activity || '').trim();
  const matchedKey = SUPPORTED_ACTIVITIES.find(
    a => a.toLowerCase() === normActivity.toLowerCase()
  ) || 'Walking';

  const met = EXERCISE_METS[matchedKey] || 3.8;
  const weight = userWeightKg && userWeightKg > 0 ? userWeightKg : 70;
  const duration = Math.max(0, Number(durationMinutes) || 0);

  const calories = Math.round(met * weight * (duration / 60));
  return calories;
}
