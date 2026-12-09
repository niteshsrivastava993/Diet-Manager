import express from 'express';
import { protect } from '../middleware/auth';
import {
  getWeightHistory,
  createWeightEntry,
  updateWeightEntry,
  deleteWeightEntry,
} from '../controllers/weightController';

const router = express.Router();

// Enforce authentication on all weight routes (strictly isolated to req.user)
router.use(protect);

router.get('/', getWeightHistory);
router.post('/', createWeightEntry);
router.put('/:id', updateWeightEntry);
router.delete('/:id', deleteWeightEntry);

export default router;
