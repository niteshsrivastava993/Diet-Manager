import express from 'express';
import { protect } from '../middleware/auth';
import {
  getTodayWater,
  getWaterHistory,
  createWaterLog,
  updateWaterLog,
  deleteWaterLog,
} from '../controllers/waterController';

const router = express.Router();

// Enforce JWT authentication on all water endpoints (strictly isolated to req.user)
router.use(protect);

router.get('/today', getTodayWater);
router.get('/history', getWaterHistory);
router.post('/', createWaterLog);
router.put('/:id', updateWaterLog);
router.delete('/:id', deleteWaterLog);

export default router;
