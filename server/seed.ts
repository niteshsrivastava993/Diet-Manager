import dotenv from 'dotenv';
import { connectDB, closeDB } from './config/db';
import { initialFoodCatalog, MongooseFood } from './models/Food';

dotenv.config();

/**
 * Standalone Seed Script for Local Development
 * Seeds the standard food catalog in MongoDB without overwriting or deleting user data.
 * Run with: npm run seed
 */
async function runSeed() {
  console.log('🌱 [Seed] Initiating connection to MongoDB...');

  try {
    const connected = await connectDB();
    if (!connected) {
      throw new Error('Unable to connect to MongoDB');
    }

    const initialCount = await MongooseFood.countDocuments();
    console.log(`📊 [Seed] Current food items in database before seeding: ${initialCount}`);

    // Safe upsert by foodCode: ensures valid ObjectIds, prevents duplicates, preserves existing records
    const bulkOps = initialFoodCatalog.map(item => ({
      updateOne: {
        filter: { foodCode: item.foodCode },
        update: {
          $setOnInsert: {
            foodCode: item.foodCode,
            name: item.name,
            category: item.category,
            calories: item.calories,
            protein: item.protein,
            carbs: item.carbs,
            fat: item.fat,
            icon: item.icon,
            servingUnit: item.servingUnit,
          },
        },
        upsert: true,
      },
    }));

    const result = await MongooseFood.bulkWrite(bulkOps as any, { ordered: false });
    const upsertedCount = result.upsertedCount || 0;
    const finalCount = await MongooseFood.countDocuments();

    if (upsertedCount > 0) {
      console.log(`✨ [Seed] Inserted ${upsertedCount} new nutrition items into "foods" collection.`);
    } else {
      console.log(`ℹ️ [Seed] Food catalog already populated (${finalCount} items). No duplicate entries created.`);
    }
    console.log(`📊 [Seed] Total food items in database: ${finalCount}`);

    console.log('🔒 [Seed] Real user data (users, meals, water, exercise, weight) is preserved and untouched.');
  } catch (error) {
    console.error('❌ [Seed] Error running seed script:', (error as Error).message);
    process.exitCode = 1;
  } finally {
    await closeDB();
    console.log('🔌 [Seed] Disconnected from database.');
    process.exit(process.exitCode || 0);
  }
}

runSeed();
