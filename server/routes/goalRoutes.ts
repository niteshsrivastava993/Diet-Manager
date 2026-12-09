import express from 'express';
import { protect } from '../middleware/auth';
import {
  getCurrentGoal,
  updateGoal,
} from '../controllers/weightController';

const router = express.Router();

// Enforce authentication on all goal routes (strictly isolated to req.user)
router.use(protect);

router.get('/', getCurrentGoal);
router.put('/', updateGoal);

export default router;
