import { LocalUserProfileRepository } from './repositories/local/LocalUserProfileRepository';
import { LocalGoalsRepository } from './repositories/local/LocalGoalsRepository';
import { LocalMealRepository } from './repositories/local/LocalMealRepository';
import { LocalWaterRepository } from './repositories/local/LocalWaterRepository';
import { LocalExerciseRepository } from './repositories/local/LocalExerciseRepository';
import { LocalReportRepository } from './repositories/local/LocalReportRepository';
import { LocalFoodRepository } from './repositories/local/LocalFoodRepository';

import { UserProfileService } from './profileService';
import { GoalService } from './goalService';
import { MealService } from './mealService';
import { WaterService } from './waterService';
import { ExerciseService } from './exerciseService';
import { ReportService } from './reportService';
import { FoodService } from './foodService';

// Repositories
export const userProfileRepository = new LocalUserProfileRepository();
export const goalsRepository = new LocalGoalsRepository();
export const mealRepository = new LocalMealRepository();
export const waterRepository = new LocalWaterRepository();
export const exerciseRepository = new LocalExerciseRepository();
export const reportRepository = new LocalReportRepository();
export const foodRepository = new LocalFoodRepository();

// Services
export const userProfileService = new UserProfileService(userProfileRepository);
export const goalService = new GoalService(goalsRepository);
export const mealService = new MealService(mealRepository);
export const waterService = new WaterService(waterRepository);
export const exerciseService = new ExerciseService(exerciseRepository);
export const reportService = new ReportService(reportRepository);
export const foodService = new FoodService(foodRepository);

export const dietManagerServices = {
  profile: userProfileService,
  goals: goalService,
  meals: mealService,
  water: waterService,
  exercise: exerciseService,
  reports: reportService,
  foods: foodService,
};

export { apiClient, buildApiUrl, API_BASE_URL } from './apiClient';
export { apiReportService } from './apiReportService';
export * from './types';
