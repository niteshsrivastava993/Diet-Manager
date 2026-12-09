import React, { useState, useMemo } from 'react';
import { ExerciseItem, UserGoal } from '../types';
import { 
  ArrowLeft, 
  Flame, 
  Clock, 
  Trash2, 
  Edit3, 
  Check, 
  X, 
  Calendar, 
  Sparkles, 
  AlertCircle 
} from 'lucide-react';
import { useDietManager } from '../context/DietManagerContext';
import { 
  calculateExerciseCalories, 
  SUPPORTED_ACTIVITIES, 
  EXERCISE_METS 
} from '../utils/calculations';

interface ExerciseLogProps {
  exercises?: ExerciseItem[];
  goals?: UserGoal;
  totalCaloriesConsumed?: number;
  exerciseHistory?: ExerciseItem[];
  onBack: () => void;
  onAddExercise?: (item: Omit<ExerciseItem, 'id'>) => Promise<any> | void;
  onEditExercise?: (id: string, updates: any) => Promise<any> | void;
  onDeleteExercise?: (id: string) => Promise<any> | void;
}

const ACTIVITY_EMOJIS: Record<string, string> = {
  Walking: '🚶',
  Running: '🏃',
  Cycling: '🚴',
  Gym: '🏋️',
  Yoga: '🧘',
};

function formatDisplayDate(dateStr?: string): string {
  if (!dateStr) return 'Today';
  const today = new Date().toISOString().split('T')[0];
  const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
  if (dateStr === today) return 'Today';
  if (dateStr === yesterday) return 'Yesterday';

  const parts = dateStr.split('-');
  if (parts.length === 3) {
    const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }
  return dateStr;
}

export const ExerciseLogView: React.FC<ExerciseLogProps> = ({
  exercises: propExercises,
  goals: propGoals,
  totalCaloriesConsumed: propCaloriesConsumed,
  exerciseHistory: propHistory,
  onBack,
  onAddExercise: propAddExercise,
  onEditExercise: propEditExercise,
  onDeleteExercise: propDeleteExercise,
}) => {
  const context = useDietManager();

  // Prefer props if passed, fallback to global context
  const exercises = propExercises ?? context.exercises;
  const goals = propGoals ?? context.goals;
  const totalCaloriesConsumed = propCaloriesConsumed ?? context.dailyCaloriesConsumed;
  const exerciseHistory = propHistory ?? context.exerciseHistory;
  const addExercise = propAddExercise ?? context.addExercise;
  const editExercise = propEditExercise ?? context.editExercise;
  const deleteExercise = propDeleteExercise ?? context.deleteExercise;

  const userWeightKg = Number(goals.currentWeightKg || context.profile?.weightKg || 70);
  const exerciseTarget = Number(goals.exerciseCalorieTarget || 500);

  // Form State
  const [activity, setActivity] = useState<string>('Walking');
  const [duration, setDuration] = useState<number | ''>(30);
  const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Tab View: 'today' | 'history'
  const [activeTab, setActiveTab] = useState<'today' | 'history'>('today');

  // Editing State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editActivity, setEditActivity] = useState<string>('Walking');
  const [editDuration, setEditDuration] = useState<number | ''>(30);
  const [editDate, setEditDate] = useState<string>('');
  const [isUpdating, setIsUpdating] = useState<boolean>(false);

  // Real-time calorie estimate for active form inputs
  const estimatedCalories = useMemo(() => {
    const dur = typeof duration === 'number' ? duration : 0;
    return calculateExerciseCalories(activity, dur, userWeightKg);
  }, [activity, duration, userWeightKg]);

  // Real-time calorie estimate for edit modal/inline
  const editEstimatedCalories = useMemo(() => {
    const dur = typeof editDuration === 'number' ? editDuration : 0;
    return calculateExerciseCalories(editActivity, dur, userWeightKg);
  }, [editActivity, editDuration, userWeightKg]);

  // Aggregated totals
  const totalBurn = exercises.reduce((sum, e) => sum + (e.caloriesBurned || 0), 0);
  const totalMin = exercises.reduce((sum, e) => sum + (e.durationMin || (e as any).duration || 0), 0);
  const netCalories = totalCaloriesConsumed - totalBurn;
  const progressPercent = exerciseTarget > 0 ? Math.min(100, Math.round((totalBurn / exerciseTarget) * 100)) : 0;

  // Handle Log Workout
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const dur = Number(duration);
    if (!dur || dur <= 0 || isNaN(dur)) {
      setErrorMsg('Duration must be a positive number of minutes.');
      return;
    }

    setErrorMsg(null);
    setIsSubmitting(true);

    try {
      const now = new Date();
      const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

      await addExercise({
        activity,
        name: activity,
        category: activity === 'Gym' ? 'Strength' : activity === 'Yoga' ? 'Flexibility' : 'Cardio',
        durationMin: dur,
        duration: dur,
        caloriesBurned: estimatedCalories,
        intensity: activity === 'Running' || activity === 'Gym' ? 'High' : 'Moderate',
        date: date || new Date().toISOString().split('T')[0],
        time: timeStr,
      });

      // Reset to defaults
      setDuration(30);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to record exercise session. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Quick Preset Add
  const handleQuickAdd = async (presetActivity: string, presetDuration: number) => {
    if (isSubmitting) return;
    setErrorMsg(null);
    setIsSubmitting(true);

    try {
      const cal = calculateExerciseCalories(presetActivity, presetDuration, userWeightKg);
      const todayStr = new Date().toISOString().split('T')[0];
      const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

      await addExercise({
        activity: presetActivity,
        name: presetActivity,
        category: presetActivity === 'Gym' ? 'Strength' : presetActivity === 'Yoga' ? 'Flexibility' : 'Cardio',
        durationMin: presetDuration,
        duration: presetDuration,
        caloriesBurned: cal,
        intensity: presetActivity === 'Running' || presetActivity === 'Gym' ? 'High' : 'Moderate',
        date: todayStr,
        time: timeStr,
      });
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to add preset workout.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Start inline editing
  const startEditing = (ex: ExerciseItem) => {
    setEditingId(ex.id || (ex as any)._id);
    setEditActivity((ex as any).activity || ex.name || 'Walking');
    setEditDuration(ex.durationMin || (ex as any).duration || 30);
    setEditDate(ex.date || new Date().toISOString().split('T')[0]);
  };

  // Save edit
  const handleSaveEdit = async () => {
    if (!editingId || isUpdating) return;
    const dur = Number(editDuration);
    if (!dur || dur <= 0) {
      setErrorMsg('Duration must be greater than 0.');
      return;
    }

    setIsUpdating(true);
    setErrorMsg(null);

    try {
      if (editExercise) {
        await editExercise(editingId, {
          activity: editActivity,
          duration: dur,
          date: editDate,
        });
      }
      setEditingId(null);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to update exercise.');
    } finally {
      setIsUpdating(false);
    }
  };

  // Handle Delete
  const handleDelete = async (id: string) => {
    try {
      await deleteExercise(id);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to delete exercise.');
    }
  };

  // Preset definitions using real calculated calories for this user
  const quickPresets = [
    { activity: 'Walking', duration: 30, icon: '🚶' },
    { activity: 'Running', duration: 30, icon: '🏃' },
    { activity: 'Cycling', duration: 45, icon: '🚴' },
    { activity: 'Gym', duration: 45, icon: '🏋️' },
    { activity: 'Yoga', duration: 30, icon: '🧘' },
  ];

  // List of exercises to display based on active tab
  const displayLogs = activeTab === 'today' 
    ? exercises 
    : (exerciseHistory && exerciseHistory.length > 0 ? exerciseHistory : exercises);

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-8 py-4">
      
      {/* Back Navigation Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div className="flex items-center space-x-3">
          <button 
            id="exercise-back-btn"
            onClick={onBack}
            className="clay-btn p-3 text-[#38261A] flex items-center justify-center hover:scale-105"
            title="Back to Portal Grid"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="text-2xl sm:text-3xl font-black text-[#38261A]">
                Exercise Log Portal
              </h2>
              <span className="clay-pill bg-[#FEECD0] px-2.5 py-0.5 text-xs font-bold text-[#8C461E]">
                🏃‍♀️ Ivory & Clay Flame
              </span>
            </div>
            <p className="text-xs text-[#6B5240] font-medium">
              Record physical activity, monitor energy burn & calculate net calorie balance
            </p>
          </div>
        </div>

        {/* User Weight Context Indicator */}
        <div className="clay-pill bg-[#FEECD0] px-3 py-1.5 text-xs font-bold text-[#8C461E] flex items-center space-x-1.5">
          <span>⚖️</span>
          <span>Calorie Basis: {userWeightKg} kg</span>
        </div>
      </div>

      {/* Error Alert */}
      {errorMsg && (
        <div className="mb-6 clay-card bg-[#FDE8E8] border border-[#F8B4B4] p-3 rounded-2xl flex items-center justify-between text-xs text-[#9B1C1C]">
          <div className="flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-[#E02424]" />
            <span>{errorMsg}</span>
          </div>
          <button onClick={() => setErrorMsg(null)} className="p-1 hover:bg-[#FBD5D5] rounded">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        
        {/* Card 1: Total Active Burn */}
        <div className="clay-card-terracotta p-5">
          <div className="text-xs font-bold text-[#FFE6D1] mb-1 flex items-center justify-between">
            <span>Total Active Burn</span>
            <Flame className="w-4 h-4 text-[#FFF9E2]" />
          </div>
          <div className="text-3xl font-black text-[#FFF9E2]">
            {totalBurn} <span className="text-sm font-normal text-[#FFDEC9]">/ {exerciseTarget} kcal</span>
          </div>
          <div className="clay-progress-track h-2.5 mt-3 bg-[#9C5128]">
            <div 
              className="clay-progress-bar bg-[#FFF9E2] h-full transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <div className="mt-2 text-[10px] text-[#FFDEC9] font-medium flex justify-between">
            <span>{progressPercent}% of daily goal</span>
            <span>{Math.max(0, exerciseTarget - totalBurn)} kcal remaining</span>
          </div>
        </div>

        {/* Card 2: Active Duration */}
        <div className="clay-card p-5">
          <div className="text-xs font-bold text-[#6B5240] mb-1 flex items-center justify-between">
            <span>Active Duration</span>
            <Clock className="w-4 h-4 text-[#DCA278]" />
          </div>
          <div className="text-3xl font-black text-[#38261A]">
            {totalMin} <span className="text-sm font-normal text-[#7C6250]">min today</span>
          </div>
          <div className="text-xs text-[#7C6250] mt-2 font-medium">
            Across {exercises.length} workout session{exercises.length === 1 ? '' : 's'}
          </div>
        </div>

        {/* Card 3: Net Energy Balance */}
        <div className="clay-card-green p-5">
          <div className="text-xs font-bold text-[#3B4E24] mb-1 flex items-center justify-between">
            <span>Net Energy Balance</span>
            <Sparkles className="w-4 h-4 text-[#6B833D]" />
          </div>
          <div className="text-3xl font-black text-[#2A3B18]">
            {netCalories} <span className="text-sm font-normal text-[#4D6133]">kcal</span>
          </div>
          <div className="text-xs text-[#4D6133] mt-2 font-medium">
            Food ({totalCaloriesConsumed}) - Burn ({totalBurn})
          </div>
        </div>

      </div>

      {/* Main Grid: Form & List */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        
        {/* Left Column: Quick Presets & Custom Entry Form */}
        <div className="clay-card p-6 lg:col-span-1">
          <h3 className="text-lg font-black text-[#38261A] mb-1">Log Workout Session</h3>
          <p className="text-xs text-[#6B5240] mb-4">
            Estimated calories deterministically use MET formula & your body weight ({userWeightKg} kg)
          </p>

          {/* Quick Presets */}
          <div className="mb-4">
            <label className="text-[11px] font-bold text-[#6B5240] block mb-2 uppercase tracking-wider">
              Quick Presets (1-Click Add):
            </label>
            <div className="space-y-2">
              {quickPresets.map((preset) => {
                const presetKcal = calculateExerciseCalories(preset.activity, preset.duration, userWeightKg);
                return (
                  <button
                    key={preset.activity}
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => handleQuickAdd(preset.activity, preset.duration)}
                    className="w-full clay-btn p-2.5 text-left flex items-center justify-between hover:bg-[#FEECD0] transition-colors disabled:opacity-50"
                  >
                    <div className="flex items-center space-x-2.5">
                      <span className="text-xl">{preset.icon}</span>
                      <div>
                        <div className="text-xs font-bold text-[#38261A]">{preset.activity}</div>
                        <div className="text-[10px] text-[#7C6250]">
                          {preset.duration} min • {EXERCISE_METS[preset.activity] || 3.8} MET
                        </div>
                      </div>
                    </div>
                    <span className="text-xs font-black text-[#8C461E] bg-[#FEECD0] px-2 py-0.5 rounded-full">
                      +{presetKcal} kcal
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <hr className="border-[#E8DFC5] my-4" />

          {/* Custom Entry Form */}
          <form onSubmit={handleSubmit} className="space-y-3">
            <h4 className="text-xs font-bold text-[#38261A] uppercase tracking-wider">
              Custom Workout Entry:
            </h4>

            {/* Activity Select */}
            <div>
              <label className="text-xs font-bold text-[#6B5240] block mb-1">Activity</label>
              <select
                id="exercise-activity-select"
                value={activity}
                onChange={(e) => setActivity(e.target.value)}
                className="w-full clay-recessed px-3 py-2 text-sm font-bold text-[#38261A] outline-none"
              >
                {SUPPORTED_ACTIVITIES.map((act) => (
                  <option key={act} value={act}>
                    {ACTIVITY_EMOJIS[act] || '🏃'} {act} ({EXERCISE_METS[act]} MET)
                  </option>
                ))}
              </select>
            </div>

            {/* Duration Input */}
            <div>
              <label className="text-xs font-bold text-[#6B5240] block mb-1">Duration (minutes)</label>
              <input 
                id="exercise-duration-input"
                type="number"
                min="1"
                max="720"
                required
                value={duration}
                onChange={(e) => setDuration(e.target.value === '' ? '' : Number(e.target.value))}
                placeholder="30"
                className="w-full clay-recessed px-3 py-2 text-sm font-medium text-[#38261A] outline-none"
              />
            </div>

            {/* Date Input */}
            <div>
              <label className="text-xs font-bold text-[#6B5240] block mb-1">Date</label>
              <input 
                id="exercise-date-input"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full clay-recessed px-3 py-2 text-sm font-medium text-[#38261A] outline-none"
              />
            </div>

            {/* Real-time Estimated Calories Burn Banner */}
            <div className="clay-recessed p-3 bg-[#FEECD0]/50 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Flame className="w-4 h-4 text-[#8C461E]" />
                <span className="text-xs font-bold text-[#38261A]">Estimated Burn:</span>
              </div>
              <div className="text-right">
                <span className="text-sm font-black text-[#8C461E]">+{estimatedCalories} kcal</span>
                <span className="text-[10px] text-[#7C6250] block">MET {EXERCISE_METS[activity] || 3.8} × {userWeightKg}kg</span>
              </div>
            </div>

            <button 
              id="exercise-submit-btn"
              type="submit"
              disabled={isSubmitting}
              className="w-full clay-btn-terracotta py-2.5 text-xs font-bold uppercase tracking-wider mt-2 disabled:opacity-50 flex items-center justify-center space-x-2"
            >
              <Flame className="w-4 h-4" />
              <span>{isSubmitting ? 'Logging Session...' : 'Log Workout'}</span>
            </button>
          </form>
        </div>

        {/* Right Column: Workouts List & History */}
        <div className="clay-card p-6 lg:col-span-2">
          
          {/* Header & Tabs */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="text-lg font-black text-[#38261A]">
                {activeTab === 'today' ? "Today's Workouts" : "Workout History"}
              </h3>
              <p className="text-xs text-[#6B5240]">
                {displayLogs.length} session{displayLogs.length === 1 ? '' : 's'} recorded
              </p>
            </div>

            {/* Tab Switcher */}
            <div className="flex items-center space-x-2 bg-[#EFE8D3] p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setActiveTab('today')}
                className={`text-xs font-bold px-3 py-1.5 rounded-lg transition-all ${
                  activeTab === 'today' 
                    ? 'bg-[#FEECD0] text-[#8C461E] shadow-sm' 
                    : 'text-[#6B5240] hover:text-[#38261A]'
                }`}
              >
                Today ({exercises.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('history')}
                className={`text-xs font-bold px-3 py-1.5 rounded-lg transition-all ${
                  activeTab === 'history' 
                    ? 'bg-[#FEECD0] text-[#8C461E] shadow-sm' 
                    : 'text-[#6B5240] hover:text-[#38261A]'
                }`}
              >
                All History ({exerciseHistory.length || exercises.length})
              </button>
            </div>
          </div>

          {/* List of Workout Cards */}
          <div className="space-y-3">
            {displayLogs.length === 0 ? (
              <div className="clay-recessed p-12 text-center text-xs text-[#6B5240]">
                No workouts logged for this view. Use the quick presets or custom form on the left!
              </div>
            ) : (
              displayLogs.map((ex) => {
                const isEditing = editingId === (ex.id || (ex as any)._id);
                const actName = (ex as any).activity || ex.name || 'Walking';
                const durVal = ex.durationMin || (ex as any).duration || 0;
                const emoji = ACTIVITY_EMOJIS[actName] || '🏃';

                if (isEditing) {
                  return (
                    <div 
                      key={ex.id || (ex as any)._id}
                      className="clay-recessed p-4 bg-[#FEECD0]/40 border border-[#DCA278] rounded-2xl"
                    >
                      <div className="text-xs font-black text-[#8C461E] mb-2 flex items-center space-x-1">
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit Workout Session</span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-3">
                        <div>
                          <label className="text-[10px] font-bold text-[#6B5240] block mb-0.5">Activity</label>
                          <select
                            value={editActivity}
                            onChange={(e) => setEditActivity(e.target.value)}
                            className="w-full clay-recessed px-2 py-1.5 text-xs font-bold text-[#38261A]"
                          >
                            {SUPPORTED_ACTIVITIES.map((act) => (
                              <option key={act} value={act}>
                                {ACTIVITY_EMOJIS[act] || '🏃'} {act}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="text-[10px] font-bold text-[#6B5240] block mb-0.5">Duration (min)</label>
                          <input 
                            type="number"
                            min="1"
                            value={editDuration}
                            onChange={(e) => setEditDuration(e.target.value === '' ? '' : Number(e.target.value))}
                            className="w-full clay-recessed px-2 py-1.5 text-xs font-bold text-[#38261A]"
                          />
                        </div>

                        <div>
                          <label className="text-[10px] font-bold text-[#6B5240] block mb-0.5">Date</label>
                          <input 
                            type="date"
                            value={editDate}
                            onChange={(e) => setEditDate(e.target.value)}
                            className="w-full clay-recessed px-2 py-1.5 text-xs font-bold text-[#38261A]"
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <span className="text-xs font-bold text-[#8C461E]">
                          Est. Burn: +{editEstimatedCalories} kcal
                        </span>
                        <div className="flex items-center space-x-2">
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="clay-btn px-3 py-1 text-xs text-[#6B5240] flex items-center space-x-1"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>Cancel</span>
                          </button>
                          <button
                            type="button"
                            disabled={isUpdating}
                            onClick={handleSaveEdit}
                            className="clay-btn-terracotta px-3 py-1 text-xs text-[#FFF9E2] flex items-center space-x-1 disabled:opacity-50"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>{isUpdating ? 'Saving...' : 'Save'}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                }

                return (
                  <div 
                    key={ex.id || (ex as any)._id}
                    className="clay-recessed p-4 flex items-center justify-between group hover:bg-[#FAF6EC] transition-colors"
                  >
                    <div className="flex items-center space-x-4">
                      <div className="w-12 h-12 clay-icon-badge bg-[#FEECD0] flex items-center justify-center text-2xl shrink-0">
                        {emoji}
                      </div>
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className="text-xs font-bold text-[#8C461E] bg-[#FEECD0] px-2 py-0.5 rounded-md">
                            {actName}
                          </span>
                          <span className="text-[10px] text-[#7C6250] flex items-center space-x-1">
                            <Calendar className="w-3 h-3 inline mr-0.5" />
                            <span>{formatDisplayDate(ex.date)}</span>
                            {ex.time && <span>• {ex.time}</span>}
                          </span>
                        </div>
                        <h4 className="text-base font-black text-[#38261A] mt-0.5">
                          {actName} Workout
                        </h4>
                        <div className="text-xs text-[#6B5240] mt-0.5 flex items-center space-x-3 font-medium">
                          <span>{durVal} minutes</span>
                          <span>•</span>
                          <span>{EXERCISE_METS[actName] || 3.8} MET</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-3">
                      <div className="text-right">
                        <div className="text-base font-black text-[#8C461E]">
                          +{ex.caloriesBurned}
                        </div>
                        <div className="text-[10px] font-bold text-[#7C6250]">kcal burned</div>
                      </div>

                      <button 
                        type="button"
                        onClick={() => startEditing(ex)}
                        className="clay-btn p-2 text-[#6B5240] hover:text-[#38261A] hover:bg-[#FEECD0]"
                        title="Edit Workout"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>

                      <button 
                        type="button"
                        onClick={() => handleDelete(ex.id || (ex as any)._id)}
                        className="clay-btn p-2 text-[#A85122] hover:bg-[#FCE3D2]"
                        title="Remove Workout"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

      </div>

    </div>
  );
};
