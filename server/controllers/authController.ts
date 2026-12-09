import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { UserModel } from '../models/User';
import { validateAndSanitizeEmail, validatePassword } from '../utils/validators';
import { AuthenticatedRequest } from '../middleware/auth';

const JWT_SECRET = process.env.JWT_SECRET || 'diet_manager_clay_jwt_secret_key_2026_dev';
const JWT_EXPIRES_IN = '7d';

/**
 * Generate JSON Web Token
 */
function generateToken(id: string, email: string): string {
  return jwt.sign({ id, email }, JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN,
  });
}

/**
 * @desc    Register a new user
 * @route   POST /api/auth/register
 * @access  Public
 */
export async function register(req: Request, res: Response): Promise<void> {
  try {
    const {
      name,
      email,
      password,
      confirmPassword,
      age,
      gender,
      height,
      weight,
      targetWeight,
      activityLevel,
      goal,
      dietPreference,
      avatar,
    } = req.body;

    // 1. Name validation
    if (!name || typeof name !== 'string' || !name.trim()) {
      res.status(400).json({
        success: false,
        message: 'Please provide your full name',
      });
      return;
    }

    // 2. Email validation (valid, trim, lowercase, no spaces)
    const emailResult = validateAndSanitizeEmail(email);
    if (!emailResult.isValid) {
      res.status(400).json({
        success: false,
        message: emailResult.error || 'Invalid email address',
      });
      return;
    }
    const sanitizedEmail = emailResult.sanitizedEmail;

    // 3. Password confirmation validation
    if (confirmPassword !== undefined && password !== confirmPassword) {
      res.status(400).json({
        success: false,
        message: 'Passwords do not match',
      });
      return;
    }

    // 4. Password security validation (min 8 chars, 1 uppercase, 1 lowercase, 1 number, 1 special char)
    const passwordResult = validatePassword(password);
    if (!passwordResult.isValid) {
      res.status(400).json({
        success: false,
        message: passwordResult.errors[0] || 'Password does not meet security requirements',
        errors: passwordResult.errors,
      });
      return;
    }

    // 5. Check if user already exists
    const existingUser = await UserModel.findOneByEmail(sanitizedEmail);
    if (existingUser) {
      res.status(400).json({
        success: false,
        message: 'An account with this email address already exists. Please sign in.',
      });
      return;
    }

    // 6. Validate & sanitize profile options
    const validGoals = ['Weight Loss', 'Maintain Weight', 'Weight Gain'];
    const validDietPrefs = ['Vegetarian', 'Non-Vegetarian', 'Balanced'];
    const validActivityLevels = ['Sedentary', 'Light', 'Moderate', 'Active'];

    const chosenGoal = validGoals.includes(goal) ? goal : 'Weight Loss';
    const chosenDiet = validDietPrefs.includes(dietPreference) ? dietPreference : 'Balanced';
    const chosenActivity = validActivityLevels.includes(activityLevel) ? activityLevel : 'Moderate';

    // 7. Create user in database (handles BMI and calorie target automatically)
    const user = await UserModel.create({
      name: name.trim(),
      email: sanitizedEmail,
      password,
      age: age ? Number(age) : 28,
      gender: gender || 'female',
      height: height ? Number(height) : 168,
      weight: weight ? Number(weight) : 64.2,
      targetWeight: targetWeight ? Number(targetWeight) : 60.0,
      activityLevel: chosenActivity,
      goal: chosenGoal,
      dietPreference: chosenDiet,
      avatar: avatar || '🥑',
    });

    const token = generateToken(user._id, user.email);

    res.status(201).json({
      success: true,
      message: 'Account created successfully',
      token,
      user: typeof user.toJSON === 'function' ? user.toJSON() : user,
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during registration. Please try again.',
      error: (error as Error).message,
    });
  }
}

/**
 * @desc    Login user & return JWT
 * @route   POST /api/auth/login
 * @access  Public
 */
export async function login(req: Request, res: Response): Promise<void> {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({
        success: false,
        message: 'Please provide both email and password',
      });
      return;
    }

    const emailResult = validateAndSanitizeEmail(email);
    if (!emailResult.isValid) {
      res.status(400).json({
        success: false,
        message: 'Please enter a valid email format without spaces',
      });
      return;
    }

    const sanitizedEmail = emailResult.sanitizedEmail;

    // Find user by email, requesting password field
    const user = await UserModel.findOneByEmail(sanitizedEmail, true);
    if (!user) {
      res.status(401).json({
        success: false,
        message: 'Invalid email or password credentials',
      });
      return;
    }

    // Verify password via bcrypt
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      res.status(401).json({
        success: false,
        message: 'Invalid email or password credentials',
      });
      return;
    }

    const token = generateToken(user._id, user.email);

    res.json({
      success: true,
      message: 'Logged in successfully',
      token,
      user: typeof user.toJSON === 'function' ? user.toJSON() : user,
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during login',
      error: (error as Error).message,
    });
  }
}

/**
 * @desc    Logout user (stateless JWT confirmation)
 * @route   POST /api/auth/logout
 * @access  Public
 */
export async function logout(req: Request, res: Response): Promise<void> {
  res.json({
    success: true,
    message: 'Logged out successfully. Clear client token.',
  });
}

/**
 * @desc    Get currently authenticated user
 * @route   GET /api/auth/me
 * @access  Protected
 */
export async function getCurrentUser(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'User session not found',
      });
      return;
    }

    res.json({
      success: true,
      user: typeof req.user.toJSON === 'function' ? req.user.toJSON() : req.user,
    });
  } catch (error) {
    console.error('Get current user error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve user profile',
      error: (error as Error).message,
    });
  }
}

/**
 * @desc    Update user profile
 * @route   PUT /api/auth/profile
 * @access  Protected
 */
export async function updateProfile(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
      return;
    }

    const userId = req.user._id;
    const {
      name,
      age,
      gender,
      height,
      weight,
      targetWeight,
      activityLevel,
      goal,
      dietPreference,
      avatar,
    } = req.body;

    const updates: any = {};
    if (name !== undefined && name.trim()) updates.name = name.trim();
    if (age !== undefined) updates.age = Math.max(10, Math.min(120, Number(age)));
    if (gender !== undefined) updates.gender = gender;
    if (height !== undefined) updates.height = Math.max(50, Math.min(250, Number(height)));
    if (weight !== undefined) updates.weight = Math.max(20, Math.min(400, Number(weight)));
    if (targetWeight !== undefined) updates.targetWeight = Math.max(20, Math.min(400, Number(targetWeight)));

    const validGoals = ['Weight Loss', 'Maintain Weight', 'Weight Gain'];
    if (goal && validGoals.includes(goal)) updates.goal = goal;

    const validDietPrefs = ['Vegetarian', 'Non-Vegetarian', 'Balanced'];
    if (dietPreference && validDietPrefs.includes(dietPreference)) updates.dietPreference = dietPreference;

    const validActivityLevels = ['Sedentary', 'Light', 'Moderate', 'Active'];
    if (activityLevel && validActivityLevels.includes(activityLevel)) updates.activityLevel = activityLevel;

    if (avatar !== undefined) updates.avatar = avatar;

    const updatedUser = await UserModel.updateProfile(userId, updates);

    if (!updatedUser) {
      res.status(404).json({
        success: false,
        message: 'User profile not found',
      });
      return;
    }

    res.json({
      success: true,
      message: 'Profile updated successfully',
      user: typeof updatedUser.toJSON === 'function' ? updatedUser.toJSON() : updatedUser,
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update profile',
      error: (error as Error).message,
    });
  }
}
