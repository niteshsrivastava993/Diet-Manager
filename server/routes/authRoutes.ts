import { Router } from 'express';
import {
  register,
  login,
  logout,
  getCurrentUser,
  updateProfile,
} from '../controllers/authController';
import { protect } from '../middleware/auth';

const router = Router();

// Public Authentication Routes
router.post('/register', register);
router.post('/login', login);
router.post('/logout', logout);

// Protected User Profile Routes
router.get('/me', protect, getCurrentUser);
router.put('/profile', protect, updateProfile);

export default router;
