import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { 
  UserProfile, 
  UserGoal, 
  MealItem, 
  WaterLog, 
  ExerciseLog, 
  WeightLog, 
  DayReport, 
  Food,
  AuthUser,
  AuthResponse,
  RegisterPayload,
  LoginPayload,
  DailyWaterSummary,
  WeeklyReport,
} from '../types';
import { 
  userProfileService, 
  goalService, 
  mealService, 
  waterService, 
  exerciseService, 
  reportService, 
  foodService,
  apiReportService,
} from '../services';
import { authService } from '../services/authService';
import { apiWeightService } from '../services/apiWeightService';
import { apiWaterService } from '../services/apiWaterService';
import { apiExerciseService } from '../services/apiExerciseService';
import { calculateGoalProgress, GoalProgressResult, GoalType } from '../utils/calculations';
import { 
  initialProfile, 
  initialGoals, 
  initialMeals, 
  initialWaterLogs, 
  initialExercises, 
  initialWeeklyReports, 
  initialWeightHistory, 
  foodDatabaseSuggestions 
} from '../data';

interface DietManagerContextType {
  profile: UserProfile;
  goals: UserGoal;
  meals: MealItem[];
  waterLogs: WaterLog[];
  exercises: ExerciseLog[];
  weeklyReports: DayReport[];
  weightHistory: WeightLog[];
  foodDatabase: Food[];
  isLoading: boolean;
  
  // Authentication
  authUser: AuthUser | null;
  isAuthenticated: boolean;
  isAuthLoading: boolean;
  login: (payload: LoginPayload) => Promise<AuthResponse>;
  registerUser: (payload: RegisterPayload) => Promise<AuthResponse>;
  logout: () => Promise<void>;
  updateAuthProfile: (updates: Partial<AuthUser>) => Promise<AuthResponse>;

  // Actions
  addMeal: (meal: Omit<MealItem, 'id'>, customPayload?: any) => Promise<MealItem>;
  editMeal: (id: string, updates: any) => Promise<MealItem>;
  deleteMeal: (id: string) => Promise<boolean>;
  addWater: (water: Omit<WaterLog, 'id'>) => Promise<WaterLog>;
  quickAddWater: (amountMl: number, beverage?: string) => Promise<void>;
  deleteWater: (id: string) => Promise<boolean>;
  refreshWater: () => Promise<void>;
  addExercise: (exercise: Omit<ExerciseLog, 'id'>) => Promise<ExerciseLog>;
  editExercise: (id: string, updates: { activity?: string; duration?: number; date?: string; time?: string }) => Promise<ExerciseLog>;
  deleteExercise: (id: string) => Promise<boolean>;
  refreshExercises: () => Promise<void>;
  updateProfile: (updated: Partial<UserProfile>) => Promise<UserProfile>;
  updateGoals: (updated: Partial<UserGoal>) => Promise<UserGoal>;
  logWeight: (weightKg: number, date?: string, notes?: string) => Promise<WeightLog>;
  editWeight: (id: string, updates: { weight?: number; date?: string; notes?: string }) => Promise<WeightLog>;
  deleteWeight: (id: string) => Promise<boolean>;
  searchFoodDatabase: (query: string) => Promise<Food[]>;

  // Live Goal Progress & Nutrition Totals
  goalProgress: GoalProgressResult;
  dailyCaloriesConsumed: number;
  dailyCalorieTarget: number;
  dailyCaloriesRemaining: number;
  dailyProteinConsumed: number;
  dailyCarbsConsumed: number;
  dailyFatConsumed: number;

  // Live Water Intake Stats & History
  waterHistory: DailyWaterSummary[];
  totalWaterMl: number;
  dailyWaterTargetMl: number;
  waterProgressPercent: number;
  waterRemainingMl: number;
  waterDisplay: string;

  // Live Exercise Stats & History
  exerciseHistory: ExerciseLog[];
  totalExerciseCalories: number;
  totalExerciseDurationMin: number;
  dailyExerciseCalorieTarget: number;
  exerciseProgressPercent: number;
  exerciseRemainingCalories: number;

  // Live Weekly Reports & Analytics
  weeklyReport: WeeklyReport | null;
  isReportLoading: boolean;
  reportError: string | null;
  refreshReports: () => Promise<void>;
}

const DietManagerContext = createContext<DietManagerContextType | undefined>(undefined);

function mapAuthUserToProfile(user: AuthUser, prevProfile: UserProfile): UserProfile {
  return {
    ...prevProfile,
    id: user.id || user._id,
    name: user.name,
    email: user.email,
    avatar: user.avatar || prevProfile.avatar || '🥑',
    title: `${user.activityLevel} • ${user.goal}`,
    age: user.age,
    gender: user.gender,
    heightCm: user.height,
    weightKg: user.weight,
    targetWeightKg: user.targetWeight,
    dietPreference: user.dietPreference,
    activityLevel: user.activityLevel,
    goal: user.goal,
    bmi: user.bmi,
    dailyCalorieTarget: user.dailyCalorieTarget,
    joinedDate: user.createdAt ? new Date(user.createdAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) : 'Active Member',
  };
}

export const DietManagerProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  // Initialize with initial data immediately to avoid any flash of unstyled/empty content
  const [profile, setProfile] = useState<UserProfile>(initialProfile);
  const [goals, setGoals] = useState<UserGoal>(initialGoals);
  const [meals, setMeals] = useState<MealItem[]>(initialMeals);
  const [waterLogs, setWaterLogs] = useState<WaterLog[]>(initialWaterLogs);
  const [waterHistory, setWaterHistory] = useState<DailyWaterSummary[]>([]);
  const [exercises, setExercises] = useState<ExerciseLog[]>(initialExercises);
  const [exerciseHistory, setExerciseHistory] = useState<ExerciseLog[]>([]);
  const [weeklyReports, setWeeklyReports] = useState<DayReport[]>(initialWeeklyReports);
  const [weightHistory, setWeightHistory] = useState<WeightLog[]>(initialWeightHistory);
  const [foodDatabase, setFoodDatabase] = useState<Food[]>(foodDatabaseSuggestions);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Live Weekly Reports & Analytics State
  const [weeklyReport, setWeeklyReport] = useState<WeeklyReport | null>(null);
  const [isReportLoading, setIsReportLoading] = useState<boolean>(false);
  const [reportError, setReportError] = useState<string | null>(null);

  const refreshReports = useCallback(async () => {
    if (!authService.getToken()) return;
    setIsReportLoading(true);
    setReportError(null);
    try {
      const data = await apiReportService.getWeeklyReport();
      setWeeklyReport(data);
    } catch (err) {
      console.warn('Failed to fetch weekly report:', err);
      setReportError((err as Error).message || 'Failed to fetch weekly report');
    } finally {
      setIsReportLoading(false);
    }
  }, []);

  // Authentication State
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState<boolean>(true);

  // Check current user session on mount (Page refresh authentication persistence)
  useEffect(() => {
    let isMounted = true;

    async function checkAuth() {
      try {
        const user = await authService.getCurrentUser();
        if (isMounted && user) {
          setAuthUser(user);
          setProfile(prev => mapAuthUserToProfile(user, prev));
          setGoals(prev => ({
            ...prev,
            dailyCaloriesTarget: user.dailyCalorieTarget || prev.dailyCaloriesTarget,
            currentWeightKg: user.weight || prev.currentWeightKg,
            targetWeightKg: user.targetWeight || prev.targetWeightKg,
          }));
          // Fetch meals, weights, goal, water and exercises strictly belonging to this authenticated user
          try {
            const [userMeals, userWeights, userGoal, todayWater, waterHist, todayExercise, exerciseHist] = await Promise.all([
              mealService.getMeals(),
              apiWeightService.getWeights().catch(() => null),
              apiWeightService.getGoal().catch(() => null),
              apiWaterService.getToday().catch(() => null),
              apiWaterService.getHistory().catch(() => null),
              apiExerciseService.getToday().catch(() => null),
              apiExerciseService.getHistory().catch(() => null),
            ]);
            if (isMounted) {
              if (userMeals) setMeals(userMeals);
              if (userWeights) setWeightHistory(userWeights);
              if (todayWater?.logs) setWaterLogs(todayWater.logs);
              if (waterHist) setWaterHistory(waterHist);
              if (todayExercise?.logs) setExercises(todayExercise.logs);
              if (exerciseHist) setExerciseHistory(exerciseHist);
              if (userGoal) {
                setGoals(prev => ({
                  ...prev,
                  currentWeightKg: userGoal.currentWeight,
                  targetWeightKg: userGoal.targetWeight,
                  startWeightKg: userGoal.startingWeight,
                  goalType: userGoal.goalType,
                  dailyCaloriesTarget: userGoal.dailyCalorieTarget || prev.dailyCaloriesTarget,
                  waterTargetMl: todayWater?.targetMl || userGoal.waterTargetMl || prev.waterTargetMl || 3000,
                  exerciseCalorieTarget: todayExercise?.targetCalories || userGoal.exerciseCalorieTarget || prev.exerciseCalorieTarget || 500,
                  progressPercentage: userGoal.progressPercentage,
                  remainingWeight: userGoal.remainingWeight,
                  statusText: userGoal.statusText,
                  isCompleted: userGoal.isCompleted,
                }));
              } else {
                if (todayWater?.targetMl) {
                  setGoals(prev => ({ ...prev, waterTargetMl: todayWater.targetMl }));
                }
                if (todayExercise?.targetCalories) {
                  setGoals(prev => ({ ...prev, exerciseCalorieTarget: todayExercise.targetCalories }));
                }
              }
              refreshReports();
            }
          } catch (e) {
            console.warn('Could not fetch user data:', e);
          }
        }
      } catch (err) {
        console.warn('Session verification error:', err);
      } finally {
        if (isMounted) setIsAuthLoading(false);
      }
    }

    checkAuth();
    return () => {
      isMounted = false;
    };
  }, []);

  // Hydrate data from the service layer on mount (guest/offline only)
  useEffect(() => {
    let isMounted = true;

    async function loadData() {
      // If user is authenticated or has a valid token, data is loaded via auth check
      if (authService.getToken() || authUser) {
        if (isMounted) setIsLoading(false);
        return;
      }

      try {
        const [
          loadedProfile,
          loadedGoals,
          loadedMeals,
          loadedWater,
          loadedExercises,
          loadedReports,
          loadedWeight,
          loadedFoods,
        ] = await Promise.all([
          userProfileService.getProfile(),
          goalService.getGoals(),
          mealService.getMeals(),
          waterService.getWaterLogs(),
          exerciseService.getExercises(),
          reportService.getWeeklyReports(),
          reportService.getWeightHistory(),
          foodService.getFoodSuggestions(),
        ]);

        if (isMounted) {
          if (loadedProfile && !authUser) setProfile(loadedProfile);
          if (loadedGoals) setGoals(loadedGoals);
          if (loadedMeals) setMeals(loadedMeals);
          if (loadedWater) setWaterLogs(loadedWater);
          if (loadedExercises) setExercises(loadedExercises);
          if (loadedReports) setWeeklyReports(loadedReports);
          if (loadedWeight) setWeightHistory(loadedWeight);
          if (loadedFoods) setFoodDatabase(loadedFoods);
        }
      } catch (err) {
        console.error('Failed to load data from DietManager services:', err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    loadData();

    return () => {
      isMounted = false;
    };
  }, [authUser]);

  // Auth Actions
  const registerUser = useCallback(async (payload: RegisterPayload): Promise<AuthResponse> => {
    const res = await authService.register(payload);
    if (res.success && res.user) {
      setAuthUser(res.user);
      setProfile(prev => mapAuthUserToProfile(res.user!, prev));
      setGoals(prev => ({
        ...prev,
        dailyCaloriesTarget: res.user!.dailyCalorieTarget || prev.dailyCaloriesTarget,
        currentWeightKg: res.user!.weight || prev.currentWeightKg,
        targetWeightKg: res.user!.targetWeight || prev.targetWeightKg,
        goalType: res.user!.goal || 'Weight Loss',
      }));
      try {
        const [userMeals, userWeights, userGoal, todayWater, waterHist, todayExercise, exerciseHist] = await Promise.all([
          mealService.getMeals(),
          apiWeightService.getWeights().catch(() => null),
          apiWeightService.getGoal().catch(() => null),
          apiWaterService.getToday().catch(() => null),
          apiWaterService.getHistory().catch(() => null),
          apiExerciseService.getToday().catch(() => null),
          apiExerciseService.getHistory().catch(() => null),
        ]);
        if (userMeals) setMeals(userMeals);
        if (userWeights) setWeightHistory(userWeights);
        if (todayWater?.logs) setWaterLogs(todayWater.logs);
        if (waterHist) setWaterHistory(waterHist);
        if (todayExercise?.logs) setExercises(todayExercise.logs);
        if (exerciseHist) setExerciseHistory(exerciseHist);
        if (userGoal) {
          setGoals(prev => ({
            ...prev,
            currentWeightKg: userGoal.currentWeight,
            targetWeightKg: userGoal.targetWeight,
            startWeightKg: userGoal.startingWeight,
            goalType: userGoal.goalType,
            dailyCaloriesTarget: userGoal.dailyCalorieTarget || prev.dailyCaloriesTarget,
            waterTargetMl: todayWater?.targetMl || userGoal.waterTargetMl || prev.waterTargetMl || 3000,
            exerciseCalorieTarget: todayExercise?.targetCalories || userGoal.exerciseCalorieTarget || prev.exerciseCalorieTarget || 500,
          }));
        } else {
          if (todayWater?.targetMl) {
            setGoals(prev => ({ ...prev, waterTargetMl: todayWater.targetMl }));
          }
          if (todayExercise?.targetCalories) {
            setGoals(prev => ({ ...prev, exerciseCalorieTarget: todayExercise.targetCalories }));
          }
        }
      } catch (e) {
        console.warn('Could not load user data after register:', e);
      }
      refreshReports();
    }
    return res;
  }, [refreshReports]);

  const login = useCallback(async (payload: LoginPayload): Promise<AuthResponse> => {
    const res = await authService.login(payload);
    if (res.success && res.user) {
      setAuthUser(res.user);
      setProfile(prev => mapAuthUserToProfile(res.user!, prev));
      setGoals(prev => ({
        ...prev,
        dailyCaloriesTarget: res.user!.dailyCalorieTarget || prev.dailyCaloriesTarget,
        currentWeightKg: res.user!.weight || prev.currentWeightKg,
        targetWeightKg: res.user!.targetWeight || prev.targetWeightKg,
        goalType: res.user!.goal || 'Weight Loss',
      }));
      try {
        const [userMeals, userWeights, userGoal, todayWater, waterHist, todayExercise, exerciseHist] = await Promise.all([
          mealService.getMeals(),
          apiWeightService.getWeights().catch(() => null),
          apiWeightService.getGoal().catch(() => null),
          apiWaterService.getToday().catch(() => null),
          apiWaterService.getHistory().catch(() => null),
          apiExerciseService.getToday().catch(() => null),
          apiExerciseService.getHistory().catch(() => null),
        ]);
        if (userMeals) setMeals(userMeals);
        if (userWeights) setWeightHistory(userWeights);
        if (todayWater?.logs) setWaterLogs(todayWater.logs);
        if (waterHist) setWaterHistory(waterHist);
        if (todayExercise?.logs) setExercises(todayExercise.logs);
        if (exerciseHist) setExerciseHistory(exerciseHist);
        if (userGoal) {
          setGoals(prev => ({
            ...prev,
            currentWeightKg: userGoal.currentWeight,
            targetWeightKg: userGoal.targetWeight,
            startWeightKg: userGoal.startingWeight,
            goalType: userGoal.goalType,
            dailyCaloriesTarget: userGoal.dailyCalorieTarget || prev.dailyCaloriesTarget,
            waterTargetMl: todayWater?.targetMl || userGoal.waterTargetMl || prev.waterTargetMl || 3000,
            exerciseCalorieTarget: todayExercise?.targetCalories || userGoal.exerciseCalorieTarget || prev.exerciseCalorieTarget || 500,
          }));
        } else {
          if (todayWater?.targetMl) {
            setGoals(prev => ({ ...prev, waterTargetMl: todayWater.targetMl }));
          }
          if (todayExercise?.targetCalories) {
            setGoals(prev => ({ ...prev, exerciseCalorieTarget: todayExercise.targetCalories }));
          }
        }
      } catch (e) {
        console.warn('Could not load user data after login:', e);
      }
      refreshReports();
    }
    return res;
  }, [refreshReports]);

  const logout = useCallback(async () => {
    try {
      sessionStorage.removeItem('diet_manager_session_entered');
    } catch {}
    await authService.logout();
    setAuthUser(null);
    setMeals([]);
    setWaterLogs([]);
    setWaterHistory([]);
    setExercises([]);
    setExerciseHistory([]);
    setWeeklyReport(null);
    setWeightHistory([]);
    setGoals(initialGoals);
  }, []);

  const updateAuthProfile = useCallback(async (updates: Partial<AuthUser>): Promise<AuthResponse> => {
    const res = await authService.updateProfile(updates);
    if (res.success && res.user) {
      setAuthUser(res.user);
      setProfile(prev => mapAuthUserToProfile(res.user!, prev));
      setGoals(prev => ({
        ...prev,
        dailyCaloriesTarget: res.user!.dailyCalorieTarget || prev.dailyCaloriesTarget,
        currentWeightKg: res.user!.weight || prev.currentWeightKg,
        targetWeightKg: res.user!.targetWeight || prev.targetWeightKg,
        goalType: res.user!.goal || prev.goalType || 'Weight Loss',
      }));
      // Re-fetch weights to ensure sync
      try {
        const fresh = await apiWeightService.getWeights();
        if (fresh) setWeightHistory(fresh);
      } catch {}
    }
    return res;
  }, []);

  // Standard domain actions
  const addMeal = useCallback(async (mealData: Omit<MealItem, 'id'>, customPayload?: any) => {
    const created = await mealService.addMeal(mealData, customPayload);
    setMeals(prev => [created, ...prev]);
    refreshReports();
    return created;
  }, [refreshReports]);

  const editMeal = useCallback(async (id: string, updates: any) => {
    const updated = await mealService.editMeal(id, updates);
    setMeals(prev => prev.map(m => m.id === id ? updated : m));
    refreshReports();
    return updated;
  }, [refreshReports]);

  const deleteMeal = useCallback(async (id: string) => {
    const success = await mealService.deleteMeal(id);
    if (success) {
      setMeals(prev => prev.filter(m => m.id !== id));
      refreshReports();
    }
    return success;
  }, [refreshReports]);

  const addWater = useCallback(async (waterData: Omit<WaterLog, 'id'>) => {
    const rawAmount = waterData.amountMl || (waterData as any).amount;
    const amountNum = Number(rawAmount) || 250;
    const beverage = waterData.beverage || 'water';
    const time = waterData.time || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const date = waterData.date || new Date().toISOString().split('T')[0];

    if (authService.getToken()) {
      try {
        const { log, summary } = await apiWaterService.addWater(amountNum, beverage, date, time);
        if (summary?.logs) {
          setWaterLogs(summary.logs);
        } else {
          setWaterLogs(prev => [log, ...prev.filter(w => w.id !== log.id)]);
        }
        apiWaterService.getHistory().then(h => {
          if (h) setWaterHistory(h);
        }).catch(() => {});
        refreshReports();
        return log;
      } catch (err) {
        console.warn('apiWaterService.addWater failed, using local storage fallback:', err);
      }
    }

    const created = await waterService.addWaterLog({
      ...waterData,
      amountMl: amountNum,
      beverage,
      time,
      date,
    });
    setWaterLogs(prev => [created, ...prev]);
    refreshReports();
    return created;
  }, [refreshReports]);

  const quickAddWater = useCallback(async (amountMl: number, beverage = 'water') => {
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const todayDate = new Date().toISOString().split('T')[0];
    await addWater({
      amountMl,
      beverage,
      time: nowTime,
      date: todayDate,
    });
  }, [addWater]);

  const deleteWater = useCallback(async (id: string) => {
    if (authService.getToken()) {
      try {
        const summary = await apiWaterService.deleteWater(id);
        if (summary?.logs) {
          setWaterLogs(summary.logs);
        } else {
          setWaterLogs(prev => prev.filter(w => w.id !== id));
        }
        apiWaterService.getHistory().then(h => {
          if (h) setWaterHistory(h);
        }).catch(() => {});
        refreshReports();
        return true;
      } catch (err) {
        console.warn('apiWaterService.deleteWater failed, using local fallback:', err);
      }
    }
    const success = await waterService.deleteWaterLog(id);
    if (success) {
      setWaterLogs(prev => prev.filter(w => w.id !== id));
      refreshReports();
    }
    return success;
  }, [refreshReports]);

  const refreshWater = useCallback(async () => {
    if (authService.getToken()) {
      try {
        const [todayData, histData] = await Promise.all([
          apiWaterService.getToday().catch(() => null),
          apiWaterService.getHistory().catch(() => null),
        ]);
        if (todayData?.logs) setWaterLogs(todayData.logs);
        if (histData) setWaterHistory(histData);
      } catch (e) {
        console.warn('refreshWater failed:', e);
      }
    }
  }, []);

  const addExercise = useCallback(async (exerciseData: Omit<ExerciseLog, 'id'>) => {
    const activity = exerciseData.activity || exerciseData.name || 'Walking';
    const duration = Number(exerciseData.duration || exerciseData.durationMin) || 30;
    const date = exerciseData.date || new Date().toISOString().split('T')[0];
    const time = exerciseData.time || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    if (authService.getToken()) {
      try {
        const { log, summary } = await apiExerciseService.addExercise(activity, duration, date, time);
        if (summary?.logs) {
          setExercises(summary.logs);
        } else {
          setExercises(prev => [log, ...prev.filter(e => e.id !== log.id)]);
        }
        apiExerciseService.getHistory().then(h => {
          if (h) setExerciseHistory(h);
        }).catch(() => {});
        refreshReports();
        return log;
      } catch (err) {
        console.warn('apiExerciseService.addExercise failed, using fallback:', err);
      }
    }

    const created = await exerciseService.addExercise({
      ...exerciseData,
      activity,
      duration,
      durationMin: duration,
      name: activity,
      date,
      time,
    });
    setExercises(prev => [created, ...prev]);
    setExerciseHistory(prev => [created, ...prev]);
    refreshReports();
    return created;
  }, [refreshReports]);

  const editExercise = useCallback(async (
    id: string,
    updates: { activity?: string; duration?: number; date?: string; time?: string }
  ) => {
    if (authService.getToken()) {
      try {
        const { log, summary } = await apiExerciseService.updateExercise(id, updates);
        if (summary?.logs) {
          setExercises(summary.logs);
        } else {
          setExercises(prev => prev.map(e => e.id === id ? log : e));
        }
        apiExerciseService.getHistory().then(h => {
          if (h) setExerciseHistory(h);
        }).catch(() => {});
        refreshReports();
        return log;
      } catch (err) {
        console.warn('apiExerciseService.updateExercise failed, using fallback:', err);
      }
    }

    setExercises(prev => prev.map(e => {
      if (e.id === id) {
        const act = updates.activity || e.activity || e.name || 'Walking';
        const dur = updates.duration !== undefined ? Number(updates.duration) : (e.duration || e.durationMin);
        return {
          ...e,
          ...updates,
          activity: act,
          name: act,
          duration: dur,
          durationMin: dur,
        };
      }
      return e;
    }));
    refreshReports();
    return { id, ...updates } as any;
  }, [refreshReports]);

  const deleteExercise = useCallback(async (id: string) => {
    if (authService.getToken()) {
      try {
        const summary = await apiExerciseService.deleteExercise(id);
        if (summary?.logs) {
          setExercises(summary.logs);
        } else {
          setExercises(prev => prev.filter(e => e.id !== id && (e as any)._id !== id));
        }
        setExerciseHistory(prev => prev.filter(e => e.id !== id && (e as any)._id !== id));
        apiExerciseService.getHistory().then(h => {
          if (h) setExerciseHistory(h);
        }).catch(() => {});
        refreshReports();
        return true;
      } catch (err) {
        console.warn('apiExerciseService.deleteExercise failed, using fallback:', err);
      }
    }

    const success = await exerciseService.deleteExercise(id);
    if (success) {
      setExercises(prev => prev.filter(e => e.id !== id && (e as any)._id !== id));
      setExerciseHistory(prev => prev.filter(e => e.id !== id && (e as any)._id !== id));
      refreshReports();
    }
    return success;
  }, [refreshReports]);

  const refreshExercises = useCallback(async () => {
    if (authService.getToken()) {
      try {
        const [todayData, histData] = await Promise.all([
          apiExerciseService.getToday().catch(() => null),
          apiExerciseService.getHistory().catch(() => null),
        ]);
        if (todayData?.logs) setExercises(todayData.logs);
        if (histData) setExerciseHistory(histData);
      } catch (e) {
        console.warn('refreshExercises failed:', e);
      }
    }
  }, []);

  const updateProfile = useCallback(async (updated: Partial<UserProfile>) => {
    const saved = await userProfileService.updateProfile(updated);
    setProfile(saved);
    return saved;
  }, []);

  const updateGoals = useCallback(async (updated: Partial<UserGoal>) => {
    if (authService.getToken()) {
      try {
        const savedGoal = await apiWeightService.updateGoal({
          currentWeight: updated.currentWeightKg,
          targetWeight: updated.targetWeightKg,
          goalType: updated.goalType,
          startingWeight: updated.startWeightKg,
        });
        const newGoal: UserGoal = {
          ...goals,
          ...updated,
          currentWeightKg: savedGoal.currentWeight,
          targetWeightKg: savedGoal.targetWeight,
          startWeightKg: savedGoal.startingWeight,
          goalType: savedGoal.goalType,
          progressPercentage: savedGoal.progressPercentage,
          remainingWeight: savedGoal.remainingWeight,
          statusText: savedGoal.statusText,
          isCompleted: savedGoal.isCompleted,
        };
        setGoals(newGoal);
        if (authUser) {
          setAuthUser(prev => prev ? {
            ...prev,
            weight: savedGoal.currentWeight,
            targetWeight: savedGoal.targetWeight,
            goal: savedGoal.goalType,
          } : null);
        }
        // Refresh weights in case a weigh-in was automatically logged
        try {
          const fresh = await apiWeightService.getWeights();
          if (fresh) setWeightHistory(fresh);
        } catch {}
        refreshReports();
        return newGoal;
      } catch (err) {
        console.warn('apiWeightService.updateGoal failed, fallback to local:', err);
      }
    }
    const saved = await goalService.updateGoals(updated);
    setGoals(saved);
    refreshReports();
    return saved;
  }, [authUser, goals, refreshReports]);

  const logWeight = useCallback(async (weightKg: number, date?: string, notes?: string) => {
    if (authService.getToken()) {
      try {
        const res = await apiWeightService.addWeight(weightKg, date, notes);
        setWeightHistory(prev => [res.record, ...prev.filter(r => r.id !== res.record.id)]);
        if (res.goal) {
          setGoals(prev => ({
            ...prev,
            currentWeightKg: res.goal!.currentWeight,
            targetWeightKg: res.goal!.targetWeight,
            startWeightKg: res.goal!.startingWeight,
            goalType: res.goal!.goalType,
            progressPercentage: res.goal!.progressPercentage,
            remainingWeight: res.goal!.remainingWeight,
            statusText: res.goal!.statusText,
            isCompleted: res.goal!.isCompleted,
          }));
        } else {
          setGoals(prev => ({ ...prev, currentWeightKg: weightKg }));
        }
        if (authUser) {
          setAuthUser(prev => prev ? { ...prev, weight: weightKg } : null);
        }
        // Fetch all weights to get updated change calculations
        try {
          const fresh = await apiWeightService.getWeights();
          if (fresh) setWeightHistory(fresh);
        } catch {}
        refreshReports();
        return res.record;
      } catch (err) {
        console.warn('apiWeightService.addWeight failed, fallback to local:', err);
      }
    }
    const saved = await reportService.logWeight(weightKg, date || 'Today', notes);
    setWeightHistory(prev => [saved, ...prev]);
    await goalService.updateGoals({ currentWeightKg: weightKg });
    setGoals(prev => ({ ...prev, currentWeightKg: weightKg }));
    refreshReports();
    return saved;
  }, [authUser, refreshReports]);

  const editWeight = useCallback(async (id: string, updates: { weight?: number; date?: string; notes?: string }): Promise<WeightLog> => {
    if (authService.getToken()) {
      try {
        const updated = await apiWeightService.editWeight(id, updates);
        const fresh = await apiWeightService.getWeights();
        if (fresh) setWeightHistory(fresh);
        if (fresh && fresh.length > 0 && fresh[0].weightKg) {
          setGoals(prev => ({ ...prev, currentWeightKg: fresh[0].weightKg }));
          if (authUser) {
            setAuthUser(prev => prev ? { ...prev, weight: fresh[0].weightKg } : null);
          }
        }
        refreshReports();
        return updated;
      } catch (err) {
        console.warn('apiWeightService.editWeight failed, falling back to local update:', err);
      }
    }
    setWeightHistory(prev =>
      prev.map(w => ((w.id === id || (w as any)._id === id) ? { ...w, ...updates, weightKg: updates.weight ?? w.weightKg } : w))
    );
    refreshReports();
    return { id, date: updates.date || 'Today', weightKg: updates.weight || 64.2 };
  }, [authUser, refreshReports]);

  const deleteWeight = useCallback(async (id: string): Promise<boolean> => {
    if (authService.getToken()) {
      try {
        const success = await apiWeightService.deleteWeight(id);
        if (success) {
          setWeightHistory(prev => prev.filter(w => w.id !== id && (w as any)._id !== id));
          const fresh = await apiWeightService.getWeights();
          if (fresh) setWeightHistory(fresh);
          if (fresh && fresh.length > 0 && fresh[0].weightKg) {
            setGoals(prev => ({ ...prev, currentWeightKg: fresh[0].weightKg }));
            if (authUser) {
              setAuthUser(prev => prev ? { ...prev, weight: fresh[0].weightKg } : null);
            }
          }
          refreshReports();
          return true;
        }
      } catch (err) {
        console.warn('apiWeightService.deleteWeight failed, falling back to local update:', err);
      }
    }
    setWeightHistory(prev => prev.filter(w => w.id !== id && (w as any)._id !== id));
    refreshReports();
    return true;
  }, [authUser, refreshReports]);

  const searchFoodDatabase = useCallback(async (query: string) => {
    return foodService.searchFoods(query);
  }, []);

  // Compute live nutrition totals from real meals
  const dailyCaloriesConsumed = meals.reduce((sum, m) => sum + (m.calories || 0), 0);
  const dailyCalorieTarget = authUser?.dailyCalorieTarget || goals.dailyCaloriesTarget || 2100;
  const dailyCaloriesRemaining = Math.max(0, dailyCalorieTarget - dailyCaloriesConsumed);
  const dailyProteinConsumed = Math.round(meals.reduce((sum, m) => sum + (m.protein || 0), 0) * 10) / 10;
  const dailyCarbsConsumed = Math.round(meals.reduce((sum, m) => sum + (m.carbs || 0), 0) * 10) / 10;
  const dailyFatConsumed = Math.round(meals.reduce((sum, m) => sum + (m.fat || 0), 0) * 10) / 10;

  // Compute live goal progress
  const currentWeightNum = goals.currentWeightKg || authUser?.weight || 64.2;
  const targetWeightNum = goals.targetWeightKg || authUser?.targetWeight || 60.0;
  const startWeightNum = goals.startWeightKg || 68.0;
  const goalTypeVal = (goals.goalType || authUser?.goal || 'Weight Loss') as GoalType;

  const goalProgress = calculateGoalProgress(
    currentWeightNum,
    targetWeightNum,
    startWeightNum,
    goalTypeVal
  );

  // Live Water Intake calculations from real MongoDB / server data
  const totalWaterMl = waterLogs.reduce((sum, w) => sum + (w.amountMl || (w as any).amount || 0), 0);
  const dailyWaterTargetMl = goals.waterTargetMl || 3000;
  const waterProgressPercent = dailyWaterTargetMl > 0 ? Math.min(100, Math.max(0, Math.round((totalWaterMl / dailyWaterTargetMl) * 100))) : 0;
  const waterRemainingMl = Math.max(0, dailyWaterTargetMl - totalWaterMl);
  const totalWaterL = `${(totalWaterMl / 1000).toFixed(2)} L`;
  const dailyWaterTargetL = `${(dailyWaterTargetMl / 1000).toFixed(2)} L`;
  const waterDisplay = `${totalWaterL} / ${dailyWaterTargetL}`;

  // Live Exercise calculations from real authenticated user data
  const totalExerciseCalories = exercises.reduce((sum, e) => sum + (e.caloriesBurned || 0), 0);
  const totalExerciseDurationMin = exercises.reduce((sum, e) => sum + (e.durationMin || (e as any).duration || 0), 0);
  const dailyExerciseCalorieTarget = goals.exerciseCalorieTarget || 500;
  const exerciseProgressPercent = dailyExerciseCalorieTarget > 0 
    ? Math.min(100, Math.round((totalExerciseCalories / dailyExerciseCalorieTarget) * 100)) 
    : 0;
  const exerciseRemainingCalories = Math.max(0, dailyExerciseCalorieTarget - totalExerciseCalories);

  const value: DietManagerContextType = {
    profile,
    goals,
    meals,
    waterLogs,
    exercises,
    weeklyReports,
    weightHistory,
    foodDatabase,
    isLoading,
    authUser,
    isAuthenticated: !!authUser,
    isAuthLoading,
    login,
    registerUser,
    logout,
    updateAuthProfile,
    addMeal,
    editMeal,
    deleteMeal,
    addWater,
    quickAddWater,
    deleteWater,
    refreshWater,
    addExercise,
    editExercise,
    deleteExercise,
    refreshExercises,
    updateProfile,
    updateGoals,
    logWeight,
    editWeight,
    deleteWeight,
    searchFoodDatabase,
    goalProgress,
    dailyCaloriesConsumed,
    dailyCalorieTarget,
    dailyCaloriesRemaining,
    dailyProteinConsumed,
    dailyCarbsConsumed,
    dailyFatConsumed,
    waterHistory,
    totalWaterMl,
    dailyWaterTargetMl,
    waterProgressPercent,
    waterRemainingMl,
    waterDisplay,
    exerciseHistory,
    totalExerciseCalories,
    totalExerciseDurationMin,
    dailyExerciseCalorieTarget,
    exerciseProgressPercent,
    exerciseRemainingCalories,
    weeklyReport,
    isReportLoading,
    reportError,
    refreshReports,
  };

  return (
    <DietManagerContext.Provider value={value}>
      {children}
    </DietManagerContext.Provider>
  );
};

export function useDietManager(): DietManagerContextType {
  const context = useContext(DietManagerContext);
  if (!context) {
    throw new Error('useDietManager must be used within a DietManagerProvider');
  }
  return context;
}

