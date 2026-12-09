import express from 'express';
import { protect } from '../middleware/auth';
import { getWeeklyReport } from '../controllers/reportController';

const router = express.Router();

// Enforce authentication on all report routes (strictly isolated to req.user)
router.use(protect);

// GET /api/reports/weekly
router.get('/weekly', getWeeklyReport);

export default router;
