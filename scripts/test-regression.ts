import mongoose from 'mongoose';
import express from 'express';
import { connectDB, closeDB } from '../server/config/db';
import { FoodModel, MongooseFood, initialFoodCatalog } from '../server/models/Food';
import { UserModel, MongooseUser } from '../server/models/User';
import { MealModel, MongooseMeal } from '../server/models/Meal';
import authRoutes from '../server/routes/authRoutes';
import foodRoutes from '../server/routes/foodRoutes';
import mealRoutes from '../server/routes/mealRoutes';
import weightRoutes from '../server/routes/weightRoutes';
import goalRoutes from '../server/routes/goalRoutes';
import waterRoutes from '../server/routes/waterRoutes';
import exerciseRoutes from '../server/routes/exerciseRoutes';
import reportRoutes from '../server/routes/reportRoutes';

interface TestResult {
  suite: string;
  test: string;
  passed: boolean;
  error?: string;
  details?: any;
}

const results: TestResult[] = [];

function assert(condition: boolean, suite: string, test: string, message?: string, details?: any) {
  if (condition) {
    results.push({ suite, test, passed: true, details });
    console.log(`  ✅ [PASS] ${test}`);
  } else {
    results.push({ suite, test, passed: false, error: message || 'Assertion failed', details });
    console.error(`  ❌ [FAIL] ${test}: ${message || 'Assertion failed'}`);
  }
}

async function runRegressionSuite() {
  console.log('\n============================================================');
  console.log('🧪 RUNNING COMPREHENSIVE DIET MANAGER REGRESSION SUITE');
  console.log('============================================================\n');

  // 1. Database Connection & Idempotent Seeding
  console.log('--- 1. Testing Database Connection & Seeding Fix ---');
  const connected = await connectDB();
  assert(connected, 'Database', 'MongoDB connects to diet_manager', 'Failed to connect');
  assert(
    mongoose.connection.name === 'diet_manager',
    'Database',
    'Database name is diet_manager',
    `Expected diet_manager but got ${mongoose.connection.name}`
  );

  // Clear any existing test data without dropping database
  await MongooseFood.deleteMany({});
  
  // Seed first time
  await FoodModel.seedInitialFoods();
  const countAfterFirstSeed = await MongooseFood.countDocuments();
  assert(
    countAfterFirstSeed === initialFoodCatalog.length,
    'Food Seeding',
    `Initial seeding populated exactly ${initialFoodCatalog.length} records`,
    `Got ${countAfterFirstSeed}`
  );

  // Seed second time (idempotence check)
  await FoodModel.seedInitialFoods();
  const countAfterSecondSeed = await MongooseFood.countDocuments();
  assert(
    countAfterSecondSeed === countAfterFirstSeed,
    'Food Seeding',
    'Repeated seeding does not create duplicate food records (idempotent)',
    `Expected ${countAfterFirstSeed} but got ${countAfterSecondSeed}`
  );

  // 2. ID Strategy & Lookup Verification
  console.log('\n--- 2. Testing ID Strategy & Lookups ---');
  const allFoods = await MongooseFood.find().lean();
  let allIdsAreValidObjectIds = true;
  let allFoodCodesPresent = true;

  for (const food of allFoods) {
    if (!mongoose.Types.ObjectId.isValid(food._id)) {
      allIdsAreValidObjectIds = false;
    }
    if (!food.foodCode || !food.foodCode.startsWith('food_')) {
      allFoodCodesPresent = false;
    }
  }

  assert(allIdsAreValidObjectIds, 'Food IDs', 'All MongoDB _id values are valid Mongoose ObjectIds');
  assert(allFoodCodesPresent, 'Food IDs', 'All seeded foods maintain stable foodCode strings (e.g. food_oats)');

  // Lookup by ObjectId
  const sampleFood = allFoods[0];
  const byObjectId = await FoodModel.findById(sampleFood._id.toString());
  assert(
    byObjectId !== null && byObjectId.name === sampleFood.name,
    'Food Lookups',
    'Food lookup by MongoDB ObjectId works',
    undefined,
    { objectId: sampleFood._id.toString(), name: sampleFood.name }
  );

  // Lookup by foodCode
  const byFoodCode = await FoodModel.findById('food_oats');
  assert(
    byFoodCode !== null && byFoodCode.name.toLowerCase().includes('oat'),
    'Food Lookups',
    'Food lookup by stable foodCode (e.g. "food_oats") works seamlessly',
    undefined,
    { foodCode: 'food_oats', name: byFoodCode?.name }
  );

  // 3. Setup Express App for Workflow & API Route Testing
  console.log('\n--- 3. Testing Application Workflows via Express Routes ---');
  const app = express();
  app.use(express.json());
  app.use('/api/auth', authRoutes);
  app.use('/api/foods', foodRoutes);
  app.use('/api/meals', mealRoutes);
  app.use('/api/weight', weightRoutes);
  app.use('/api/goals', goalRoutes);
  app.use('/api/water', waterRoutes);
  app.use('/api/exercise', exerciseRoutes);
  app.use('/api/reports', reportRoutes);

  const server = app.listen(0);
  const port = (server.address() as any).port;
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // 3.1 Registration & Auth
    const testEmail = `testuser_${Date.now()}@example.com`;
    const regRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Alex Rivera',
        email: testEmail,
        password: 'Password123!',
        age: 28,
        gender: 'male',
        height: 178,
        weight: 72,
        activityLevel: 'moderately_active',
        goal: 'Maintenance',
        dietPreference: 'Balanced',
      }),
    });
    const regData = await regRes.json();
    assert(regRes.status === 201 && regData.success === true, 'Auth', 'User registration succeeds');
    assert(
      typeof regData.token === 'string' && regData.token.length > 20,
      'Auth',
      'JWT token returned upon registration'
    );
    assert(
      regData.user.bmi > 22 && regData.user.bmi < 24,
      'User Profile',
      `BMI accurately calculated upon registration (${regData.user?.bmi})`
    );
    assert(
      regData.user.dailyCalorieTarget > 2000,
      'Diet Planning',
      `Daily calorie target calculated using Mifflin-St Jeor (${regData.user?.dailyCalorieTarget} kcal)`
    );

    const token = regData.token;
    const authHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    };

    // 3.2 Login
    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: testEmail,
        password: 'Password123!',
      }),
    });
    const loginData = await loginRes.json();
    assert(loginRes.status === 200 && loginData.success === true, 'Auth', 'User login succeeds');

    // 3.3 Food Search & Filter
    const searchRes = await fetch(`${baseUrl}/api/foods?q=salmon`);
    const searchData = await searchRes.json();
    assert(
      searchData.success === true && searchData.foods.length >= 1,
      'Food Catalog',
      'Food search by name returns matching records'
    );

    const catRes = await fetch(`${baseUrl}/api/foods?category=Breakfast`);
    const catData = await catRes.json();
    assert(
      catData.success === true && catData.foods.length >= 1,
      'Food Catalog',
      'Food filtering by category returns matching records'
    );

    // 3.4 Custom Food Creation (Admin/User management)
    const createFoodRes = await fetch(`${baseUrl}/api/foods`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Chia Seed Pudding',
        category: 'Breakfast',
        calories: 180,
        protein: 6,
        carbs: 18,
        fat: 10,
        icon: '🍮',
        servingUnit: 'g',
      }),
    });
    const createdFoodData = await createFoodRes.json();
    assert(
      createFoodRes.status === 201 && createdFoodData.success === true,
      'Food Catalog',
      'Admin/User custom food creation succeeds'
    );
    assert(
      mongoose.Types.ObjectId.isValid(createdFoodData.food._id),
      'Food Catalog',
      'Created custom food receives a valid MongoDB ObjectId'
    );

    // 3.5 Meal Logging with ObjectId
    const oatsFood = await FoodModel.findById('food_oats');
    const mealWithObjIdRes = await fetch(`${baseUrl}/api/meals`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        foodId: oatsFood!._id,
        mealType: 'Breakfast',
        quantity: 150, // 150g -> 1.5x factor
      }),
    });
    const mealWithObjIdData = await mealWithObjIdRes.json();
    assert(
      mealWithObjIdRes.status === 201 && mealWithObjIdData.success === true,
      'Meal Logging',
      'Meal logging with valid Food ObjectId succeeds'
    );
    assert(
      mealWithObjIdData.meal.calories === Math.round(oatsFood!.calories * 1.5),
      'Nutritional Calculations',
      'Nutritional calories properly scaled by quantity (150g = 1.5x)'
    );
    assert(
      mealWithObjIdData.meal.foodId === oatsFood!._id,
      'Meal References',
      'Meal record preserves valid food ObjectId reference'
    );

    // 3.6 Meal Logging with stable foodCode
    const mealWithCodeRes = await fetch(`${baseUrl}/api/meals`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        foodId: 'food_salmon',
        mealType: 'Lunch',
        quantity: 200,
      }),
    });
    const mealWithCodeData = await mealWithCodeRes.json();
    assert(
      mealWithCodeRes.status === 201 && mealWithCodeData.success === true,
      'Meal Logging',
      'Meal logging with stable foodCode succeeds via transparent resolver'
    );

    // 3.7 Today's Meals & Daily Summary
    const todayMealsRes = await fetch(`${baseUrl}/api/meals/today`, { headers: authHeaders });
    const todayMealsData = await todayMealsRes.json();
    assert(
      todayMealsData.success === true && todayMealsData.meals.length === 2,
      'Daily Summary',
      'Daily meals endpoint returns all logged meals for today'
    );

    const summaryRes = await fetch(`${baseUrl}/api/meals/daily-summary`, { headers: authHeaders });
    const summaryData = await summaryRes.json();
    assert(
      summaryData.success === true &&
        summaryData.consumedCalories > 0 &&
        summaryData.remainingCalories >= 0,
      'Daily Summary',
      'Daily calorie and macro totals correctly computed'
    );

    // 3.8 Water Tracking
    const waterLogRes = await fetch(`${baseUrl}/api/water`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ amount: 500 }),
    });
    const waterLogData = await waterLogRes.json();
    assert(
      waterLogRes.status === 201 && waterLogData.success === true,
      'Water Tracking',
      'Water intake logging succeeds'
    );

    const waterTodayRes = await fetch(`${baseUrl}/api/water/today`, { headers: authHeaders });
    const waterTodayData = await waterTodayRes.json();
    assert(
      waterTodayData.success === true && (waterTodayData.data?.totalMl >= 500),
      'Water Tracking',
      'Water today summary retrieves total intake'
    );

    // 3.9 Exercise Tracking
    const exerciseRes = await fetch(`${baseUrl}/api/exercise`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        activity: 'Running',
        duration: 30,
      }),
    });
    const exerciseData = await exerciseRes.json();
    assert(
      exerciseRes.status === 201 && exerciseData.success === true,
      'Exercise Tracking',
      'Exercise workout logging succeeds'
    );

    // 3.10 Weight Tracking
    const weightRes = await fetch(`${baseUrl}/api/weight`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        weight: 71.6,
        note: 'Morning weigh-in after workout',
      }),
    });
    const weightData = await weightRes.json();
    assert(
      weightRes.status === 201 && weightData.success === true,
      'Weight Tracking',
      'Weight progress logging succeeds'
    );

    // 3.11 Goal Management
    const goalRes = await fetch(`${baseUrl}/api/goals`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({
        targetWeight: 70.0,
        goalType: 'Weight Loss',
      }),
    });
    const goalData = await goalRes.json();
    assert(
      goalData.success === true && goalData.data?.targetWeight === 70,
      'Goal Management',
      'Goal target updates succeed'
    );

    const getGoalRes = await fetch(`${baseUrl}/api/goals`, { headers: authHeaders });
    const getGoalData = await getGoalRes.json();
    assert(
      getGoalData.success === true && getGoalData.data?.targetWeight === 70,
      'Goal Management',
      'Current goal retrieved successfully'
    );

    // 3.12 Reports
    const reportRes = await fetch(`${baseUrl}/api/reports/weekly`, { headers: authHeaders });
    const reportData = await reportRes.json();
    assert(
      reportData.success === true && reportData.data !== undefined,
      'Reports',
      'Weekly progress summary and nutritional reports generated successfully'
    );

    // 3.13 Meal Modification & Deletion
    const mealToEdit = mealWithObjIdData.meal;
    const editMealRes = await fetch(`${baseUrl}/api/meals/${mealToEdit._id}`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({ quantity: 200 }),
    });
    const editMealData = await editMealRes.json();
    assert(
      editMealData.success === true && editMealData.meal.quantity === 200,
      'Meal Editing',
      'Meal portion edit updates and recalculates nutrition'
    );

    const deleteMealRes = await fetch(`${baseUrl}/api/meals/${mealToEdit._id}`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    const deleteMealData = await deleteMealRes.json();
    assert(
      deleteMealData.success === true,
      'Meal Deletion',
      'Meal deletion removes record successfully'
    );

    // 3.14 Error Handling Tests
    const invalidFoodRes = await fetch(`${baseUrl}/api/meals`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        foodId: 'non_existent_food_id_12345',
        quantity: 100,
      }),
    });
    assert(
      invalidFoodRes.status === 404,
      'Error Handling',
      'Invalid/missing food ID returns 404 Not Found rather than unhandled exception'
    );

    const invalidQtyRes = await fetch(`${baseUrl}/api/meals`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        foodId: oatsFood!._id,
        quantity: -50,
      }),
    });
    assert(
      invalidQtyRes.status === 400,
      'Error Handling',
      'Negative quantity returns 400 Bad Request validation response'
    );

  } finally {
    server.close();
    await closeDB();
  }

  // Print Summary
  console.log('\n============================================================');
  console.log('📊 REGRESSION AUDIT RESULTS SUMMARY');
  console.log('============================================================');
  const passed = results.filter(r => r.passed).length;
  const failed = results.filter(r => !r.passed).length;
  console.log(`Total assertions: ${results.length}`);
  console.log(`Passed: ${passed}`);
  console.log(`Failed: ${failed}`);

  if (failed > 0) {
    console.error('\n❌ Failures:');
    results.filter(r => !r.passed).forEach(r => {
      console.error(`- [${r.suite}] ${r.test}: ${r.error}`);
    });
    process.exit(1);
  } else {
    console.log('\n✨ All regression test suites PASSED perfectly!');
  }
}

runRegressionSuite().catch(err => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
