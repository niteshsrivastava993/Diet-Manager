/**
 * Express + MongoDB REST API Contract Specification
 * 
 * This file specifies the API endpoints for an Express + MongoDB backend.
 * Because all UI components consume the Service/Repository interfaces defined in
 * `src/services/types.ts`, swapping from the LocalStorage repositories to an
 * HTTP API client (e.g. HttpMealRepository, HttpGoalsRepository) requires zero changes
 * to any UI components or views.
 * 
 * Target MongoDB Schemas & Express Endpoints:
 * 
 * 1. User Profile:
 *    - GET    /api/profile          -> Returns UserProfile document
 *    - PUT    /api/profile          -> Updates UserProfile document
 * 
 * 2. User Goals:
 *    - GET    /api/goals            -> Returns UserGoal document
 *    - PUT    /api/goals            -> Updates UserGoal targets
 * 
 * 3. Meals:
 *    - GET    /api/meals            -> Query { date, category } -> returns MealItem[]
 *    - POST   /api/meals            -> Body: Omit<MealItem, 'id'> -> returns created MealItem
 *    - DELETE /api/meals/:id        -> Deletes meal by MongoDB _id / id
 * 
 * 4. Water Logs:
 *    - GET    /api/water            -> Query { date } -> returns WaterLog[]
 *    - POST   /api/water            -> Body: Omit<WaterLog, 'id'> -> returns created WaterLog
 *    - DELETE /api/water/:id        -> Deletes water log by id
 * 
 * 5. Exercises:
 *    - GET    /api/exercises        -> Query { date } -> returns ExerciseLog[]
 *    - POST   /api/exercises        -> Body: Omit<ExerciseLog, 'id'> -> returns created ExerciseLog
 *    - DELETE /api/exercises/:id    -> Deletes exercise log by id
 * 
 * 6. Reports & Weight History:
 *    - GET    /api/reports/weekly   -> Returns DayReport[]
 *    - GET    /api/reports/weight   -> Returns WeightLog[]
 *    - POST   /api/reports/weight   -> Body: { weightKg, date, notes } -> returns created WeightLog
 * 
 * 7. Food Database:
 *    - GET    /api/foods            -> Query { q, category } -> returns Food[]
 *    - POST   /api/foods            -> Body: Omit<Food, 'id'> -> returns custom Food
 */

export interface ApiClientConfig {
  baseUrl: string;
  timeoutMs?: number;
  headers?: Record<string, string>;
}

export const DEFAULT_API_CONFIG: ApiClientConfig = {
  baseUrl: '/api',
  timeoutMs: 8000,
  headers: {
    'Content-Type': 'application/json',
  },
};
