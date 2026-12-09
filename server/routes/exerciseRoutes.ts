import express from 'express';
import { protect } from '../middleware/auth';
import {
  getTodayExercise,
  getExerciseHistory,
  createExercise,
  updateExercise,
  deleteExercise,
} from '../controllers/exerciseController';

const router = express.Router();

// Enforce JWT authentication on all exercise endpoints (strictly isolated to authenticated user)
router.use(protect);

router.get('/today', getTodayExercise);
router.get('/history', getExerciseHistory);
router.post('/', createExercise);
router.put('/:id', updateExercise);
router.delete('/:id', deleteExercise);

export default router;
