import React, { useState } from 'react';
import { MealItem, UserGoal, WaterLog, ExerciseItem, PortalType } from '../types';
import { useDietManager } from '../context/DietManagerContext';
import { Utensils, Target, Droplets, Activity, BarChart3, Plus, ChevronRight, Flame, Trophy, Sparkles } from 'lucide-react';

interface PortalGridProps {
  meals: MealItem[];
  goals: UserGoal;
  waterLogs: WaterLog[];
  exercises: ExerciseItem[];
  onSelectPortal: (portal: PortalType) => void;
  onQuickAddWater: (ml: number) => void;
}

export const PortalGrid: React.FC<PortalGridProps> = ({
  meals,
  goals,
  waterLogs,
  exercises,
  onSelectPortal,
  onQuickAddWater,
}) => {
  const { goalProgress, weeklyReport } = useDietManager();
  const [isAddingWater, setIsAddingWater] = useState<boolean>(false);

  const handleQuickWaterClick = async (e: React.MouseEvent, ml: number) => {
    e.stopPropagation();
    if (isAddingWater) return;
    setIsAddingWater(true);
    try {
      await onQuickAddWater(ml);
    } finally {
      setTimeout(() => setIsAddingWater(false), 350);
    }
  };

  // Calculations for Portal Cards
  const totalCaloriesConsumed = meals.reduce((sum, m) => sum + (m.calories || 0), 0);
  const remainingCalories = Math.max(0, goals.dailyCaloriesTarget - totalCaloriesConsumed);
  const totalProtein = Math.round(meals.reduce((s, m) => s + (m.protein || 0), 0) * 10) / 10;
  const totalCarbs = Math.round(meals.reduce((s, m) => s + (m.carbs || 0), 0) * 10) / 10;
  const totalFat = Math.round(meals.reduce((s, m) => s + (m.fat || 0), 0) * 10) / 10;

  const totalWaterMl = waterLogs.reduce((sum, w) => sum + (w.amountMl || (w as any).amount || 0), 0);
  const waterTargetMl = goals.waterTargetMl || 3000;
  const waterPercent = waterTargetMl > 0 ? Math.min(100, Math.max(0, Math.round((totalWaterMl / waterTargetMl) * 100))) : 0;
  const visualWaterPercent = Math.min(100, Math.max(0, waterPercent));
  const waterRemainingMl = Math.max(0, waterTargetMl - totalWaterMl);
  const totalWaterL = `${(totalWaterMl / 1000).toFixed(2)} L`;
  const targetWaterL = `${(waterTargetMl / 1000).toFixed(2)} L`;
  const waterDisplay = `${totalWaterL} / ${targetWaterL}`;

  const totalExerciseCalories = exercises.reduce((sum, e) => sum + (e.caloriesBurned || 0), 0);
  const totalExerciseMin = exercises.reduce((sum, e) => sum + (e.durationMin || (e as any).duration || 0), 0);
  const exerciseTargetCalories = goals.exerciseCalorieTarget || 500;

  const caloriePercent = Math.min(100, Math.round((totalCaloriesConsumed / (goals.dailyCaloriesTarget || 2100)) * 100));
  const exercisePercent = exerciseTargetCalories > 0 ? Math.min(100, Math.round((totalExerciseCalories / exerciseTargetCalories) * 100)) : 0;

  return (
    <section className="w-full max-w-7xl mx-auto px-4 sm:px-8 py-2">
      
      {/* System Intro Banner */}
      <div className="mb-8 text-center max-w-2xl mx-auto">
        <div className="inline-flex items-center space-x-2 clay-pill bg-[#EBECCC] px-4 py-1.5 mb-3 text-xs font-bold text-[#4A5B2E]">
          <Sparkles className="w-3.5 h-3.5 text-[#6B833D]" />
          <span>PORTAL CARD NAVIGATION SYSTEM</span>
        </div>
        <h2 className="text-3xl sm:text-4xl font-black text-[#38261A] tracking-tight">
          Select Your Health Portal
        </h2>
        <p className="text-sm text-[#6B5240] font-medium mt-1">
          Tactile 3D sculptural portals to manage meals, track fitness goals, monitor hydration, log workouts, and inspect performance analytics.
        </p>
      </div>

      {/* The 5 Large Sculptural Portal Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
        
        {/* CARD 1: MEAL PLANNER (Eucalyptus & Pistachio Green Clay) */}
        <div 
          onClick={() => onSelectPortal('meal_planner')}
          className="clay-card-green p-6 sm:p-7 flex flex-col justify-between cursor-pointer group relative overflow-hidden min-h-[320px]"
        >
          {/* Top Row: 3D Clay Icon + Title */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="w-16 h-16 clay-icon-badge bg-[#EBECCC] flex items-center justify-center text-3xl transform group-hover:scale-110 group-hover:rotate-3 transition-transform">
                🥣
              </div>
              <span className="clay-pill bg-[#FFF9E2] text-[#38261A] text-xs font-bold px-3 py-1 flex items-center space-x-1">
                <span>{meals.length} Logged</span>
                <ChevronRight className="w-3.5 h-3.5 opacity-60 group-hover:translate-x-1 transition-transform" />
              </span>
            </div>

            <h3 className="text-2xl font-black text-[#2A3B18] mb-1">
              Meal Planner
            </h3>
            <p className="text-xs font-medium text-[#4D6133] mb-5">
              Plan breakfast, lunch, dinner & snacks with macro balances.
            </p>

            {/* Content Widget: Calorie Progress */}
            <div className="clay-recessed p-4 mb-4">
              <div className="flex justify-between items-baseline text-xs font-bold text-[#33461E] mb-1">
                <span>Consumed: {totalCaloriesConsumed} kcal</span>
                <span className="text-[11px] font-semibold text-[#55693C]">Target: {goals.dailyCaloriesTarget} kcal</span>
              </div>
              <div className="flex justify-between text-[11px] text-[#4A5B2E] font-medium mb-2">
                <span>Remaining Calories</span>
                <span className="font-bold text-[#2A3B18]">{remainingCalories} kcal</span>
              </div>
              <div className="clay-progress-track h-3">
                <div 
                  className="clay-progress-bar bg-gradient-to-r from-[#81A056] to-[#A3C46E] h-full"
                  style={{ width: `${caloriePercent}%` }}
                />
              </div>
              
              {/* Macro Pills */}
              <div className="grid grid-cols-3 gap-2 mt-3 pt-2 border-t border-[#D6CDAF]">
                <div className="text-center">
                  <div className="text-[10px] text-[#55693C] font-semibold">Protein</div>
                  <div className="text-xs font-black text-[#2A3B18]">{totalProtein}g</div>
                </div>
                <div className="text-center">
                  <div className="text-[10px] text-[#55693C] font-semibold">Carbs</div>
                  <div className="text-xs font-black text-[#2A3B18]">{totalCarbs}g</div>
                </div>
                <div className="text-center">
                  <div className="text-[10px] text-[#55693C] font-semibold">Fat</div>
                  <div className="text-xs font-black text-[#2A3B18]">{totalFat}g</div>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Action Bar */}
          <div className="flex items-center justify-between pt-2">
            <span className="text-xs font-bold text-[#2A3B18] group-hover:underline flex items-center space-x-1">
              <span>Open Meal Portal</span>
              <ChevronRight className="w-4 h-4" />
            </span>
            <span className="clay-btn-green text-xs px-3 py-1.5">
              + Log Meal
            </span>
          </div>
        </div>

        {/* CARD 2: TRACK GOALS (Peach & Clay Terracotta) */}
        <div 
          onClick={() => onSelectPortal('track_goals')}
          className="clay-card-terracotta p-6 sm:p-7 flex flex-col justify-between cursor-pointer group relative overflow-hidden min-h-[320px]"
        >
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="w-16 h-16 clay-icon-badge bg-[#FEECD0] flex items-center justify-center text-3xl transform group-hover:scale-110 group-hover:-rotate-3 transition-transform">
                🎯
              </div>
              <span className="clay-pill bg-[#FFF9E2] text-[#6E3512] text-xs font-bold px-3 py-1 flex items-center space-x-1">
                <span>Active Target</span>
                <ChevronRight className="w-3.5 h-3.5 opacity-60 group-hover:translate-x-1 transition-transform" />
              </span>
            </div>

            <h3 className="text-2xl font-black text-[#FFF9E2] mb-1">
              Track Goals
            </h3>
            <p className="text-xs font-medium text-[#FFEDD6] mb-5 opacity-90">
              Weight progress, macro ratios & target calorie budgets.
            </p>

            {/* Weight Status Recessed Block */}
            <div className="bg-[#B86D43] rounded-2xl p-4 mb-4 shadow-[inset_4px_4px_10px_rgba(80,30,10,0.3),inset_-4px_-4px_10px_rgba(255,220,190,0.3)]">
              <div className="flex justify-between items-end mb-2">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#FFD9C2]">Current Weight</div>
                  <div className="text-2xl font-black text-[#FFF9E2]">{goals.currentWeightKg} <span className="text-sm font-normal">kg</span></div>
                </div>
                <div className="text-right">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#FFD9C2]">
                    {goals.goalType || 'Target Weight'}
                  </div>
                  <div className="text-lg font-bold text-[#FFE6D1]">{goals.targetWeightKg} kg</div>
                </div>
              </div>
              <div className="clay-progress-track h-2.5 bg-[#8C4824]">
                <div 
                  className="clay-progress-bar bg-gradient-to-r from-[#FFD1B3] to-[#FFF9E2] h-full transition-all duration-500"
                  style={{ width: `${goalProgress.progressPercentage}%` }}
                />
              </div>
              <div className="flex justify-between items-center text-[10px] font-semibold text-[#FFDEC9] mt-2">
                <span>{goalProgress.progressPercentage}% progress</span>
                <span>{goalProgress.statusText}</span>
              </div>
            </div>
          </div>

          {/* Bottom Action */}
          <div className="flex items-center justify-between pt-2">
            <span className="text-xs font-bold text-[#FFF9E2] group-hover:underline flex items-center space-x-1">
              <span>Adjust Goal Parameters</span>
              <ChevronRight className="w-4 h-4" />
            </span>
            <span className="clay-btn text-xs px-3 py-1.5 text-[#5C2B12]">
              Set Targets
            </span>
          </div>
        </div>

        {/* CARD 3: WATER INTAKE (Pistachio & Soft Clay Water) */}
        <div 
          onClick={() => onSelectPortal('water_intake')}
          className="clay-card-pistachio p-6 sm:p-7 flex flex-col justify-between cursor-pointer group relative overflow-hidden min-h-[320px]"
        >
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="w-16 h-16 clay-icon-badge bg-[#EBECCC] flex items-center justify-center text-3xl transform group-hover:scale-110 group-hover:rotate-6 transition-transform">
                💧
              </div>
              <div className="flex items-center space-x-2">
                <span className="clay-pill bg-[#CDD4B1] text-[#2D3E1D] text-xs font-bold px-3 py-1">
                  {waterPercent}% Goal
                </span>
              </div>
            </div>

            <h3 className="text-2xl font-black text-[#2A381C] mb-1">
              Water Intake
            </h3>
            <p className="text-xs font-medium text-[#50633B] mb-5">
              Hydration logs, liquid types, and daily fluid balance.
            </p>

            {/* Recessed Water Level Widget */}
            <div className="clay-recessed p-4 mb-4">
              <div className="flex justify-between items-center mb-1 text-xs font-bold text-[#2A381C]">
                <span>Logged Today</span>
                <span className="text-sm font-black text-[#1D4A3E]">{waterDisplay}</span>
              </div>
              <div className="flex justify-between items-center mb-2 text-[10px] text-[#50633B] font-semibold">
                <span>{totalWaterMl} / {waterTargetMl} ml</span>
                <span>{waterRemainingMl > 0 ? `${waterRemainingMl} ml remaining` : 'Target reached 🎉'}</span>
              </div>

              {/* Liquid Level Visualizer */}
              <div className="relative w-full h-8 bg-[#DCD4BA] rounded-2xl overflow-hidden p-1 shadow-[inset_3px_3px_6px_rgba(80,70,40,0.2),inset_-3px_-3px_6px_rgba(255,255,255,0.8)]">
                <div 
                  className="h-full rounded-xl bg-gradient-to-r from-[#72B5A2] to-[#88CDBC] shadow-inner transition-all duration-500 relative flex items-center justify-end pr-2"
                  style={{ width: `${visualWaterPercent}%` }}
                >
                  <span className="text-[10px] font-black text-[#1D4A3E]">
                    {visualWaterPercent > 18 ? `${totalWaterL}` : ''}
                  </span>
                </div>
              </div>

              {/* Quick Hydrate Buttons: +250ml, +500ml, +750ml */}
              <div className="mt-3">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-bold text-[#50633B]">Quick Hydrate:</span>
                  <span className="text-[10px] font-semibold text-[#50633B]">
                    {isAddingWater ? 'Logging...' : `${waterPercent}% of target`}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  <button 
                    disabled={isAddingWater}
                    onClick={(e) => handleQuickWaterClick(e, 250)}
                    className="clay-btn-green text-xs py-1 px-1 flex items-center justify-center space-x-1 disabled:opacity-60"
                    title="Quick add 250 ml water"
                  >
                    <Plus className="w-3 h-3" />
                    <span>+250ml</span>
                  </button>
                  <button 
                    disabled={isAddingWater}
                    onClick={(e) => handleQuickWaterClick(e, 500)}
                    className="clay-btn-green text-xs py-1 px-1 flex items-center justify-center space-x-1 disabled:opacity-60"
                    title="Quick add 500 ml water"
                  >
                    <Plus className="w-3 h-3" />
                    <span>+500ml</span>
                  </button>
                  <button 
                    disabled={isAddingWater}
                    onClick={(e) => handleQuickWaterClick(e, 750)}
                    className="clay-btn-green text-xs py-1 px-1 flex items-center justify-center space-x-1 disabled:opacity-60"
                    title="Quick add 750 ml water"
                  >
                    <Plus className="w-3 h-3" />
                    <span>+750ml</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <span className="text-xs font-bold text-[#2A381C] group-hover:underline flex items-center space-x-1">
              <span>View Hydration Logs</span>
              <ChevronRight className="w-4 h-4" />
            </span>
            <span className="text-xs text-[#50633B] font-semibold">
              {waterLogs.length} Entries Today
            </span>
          </div>
        </div>

        {/* CARD 4: EXERCISE LOG (Ivory & Terracotta Accent) */}
        <div 
          onClick={() => onSelectPortal('exercise_log')}
          className="clay-card p-6 sm:p-7 flex flex-col justify-between cursor-pointer group relative overflow-hidden min-h-[320px]"
        >
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="w-16 h-16 clay-icon-badge bg-[#FEECD0] flex items-center justify-center text-3xl transform group-hover:scale-110 group-hover:-rotate-3 transition-transform">
                🏃‍♀️
              </div>
              <span className="clay-pill bg-[#FEECD0] text-[#8C461E] text-xs font-bold px-3 py-1">
                {totalExerciseMin} min
              </span>
            </div>

            <h3 className="text-2xl font-black text-[#38261A] mb-1">
              Exercise Log
            </h3>
            <p className="text-xs font-medium text-[#6B5240] mb-5">
              Record cardio, strength, pilates & active calorie burn.
            </p>

            {/* Recessed Exercise Stats */}
            <div className="clay-recessed p-4 mb-4">
              <div className="flex justify-between text-xs font-bold text-[#38261A] mb-2">
                <span>Active Burn Target</span>
                <span>{totalExerciseCalories} / {goals.exerciseCalorieTarget || 500} kcal</span>
              </div>
              <div className="clay-progress-track h-3">
                <div 
                  className="clay-progress-bar bg-gradient-to-r from-[#DCA278] to-[#E88C52] h-full"
                  style={{ width: `${exercisePercent}%` }}
                />
              </div>

              <div className="mt-3 flex items-center justify-between text-xs pt-1">
                <span className="text-[#6B5240] font-medium">Workouts logged:</span>
                <span className="font-bold text-[#38261A]">{exercises.length} Sessions</span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <span className="text-xs font-bold text-[#38261A] group-hover:underline flex items-center space-x-1">
              <span>Open Activity Portal</span>
              <ChevronRight className="w-4 h-4" />
            </span>
            <span className="clay-btn-terracotta text-xs px-3 py-1.5">
              + Log Workout
            </span>
          </div>
        </div>

        {/* CARD 5: REPORTS & ANALYTICS (Eucalyptus & Peach Blend) */}
        <div 
          onClick={() => onSelectPortal('reports')}
          className="clay-card-green p-6 sm:p-7 flex flex-col justify-between cursor-pointer group relative overflow-hidden min-h-[320px] lg:col-span-2"
        >
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="w-16 h-16 clay-icon-badge bg-[#FFF9E2] flex items-center justify-center text-3xl transform group-hover:scale-110 group-hover:rotate-6 transition-transform">
                📊
              </div>
              <div className="flex items-center space-x-2">
                <span className="clay-pill bg-[#FFF9E2] text-[#38261A] text-xs font-bold px-3 py-1 flex items-center space-x-1">
                  <Trophy className="w-3.5 h-3.5 text-[#DCA278]" />
                  <span>Consistency {weeklyReport?.consistency.score ?? 0}%</span>
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="text-2xl font-black text-[#2A3B18] mb-1">
                  Reports & Analytics
                </h3>
                <p className="text-xs font-medium text-[#4D6133] mb-4">
                  Visual breakdown of nutrition trends, macro ratios, weekly calorie deficits & body metrics history.
                </p>

                <div className="flex flex-wrap gap-2 mb-2">
                  <span className="clay-pill bg-[#EBECCC] px-3 py-1 text-xs font-bold text-[#3A4B24]">
                    Avg: {weeklyReport ? weeklyReport.summary.averageCalories : (meals.length > 0 ? totalCaloriesConsumed : 0)} kcal/day
                  </span>
                  <span className="clay-pill bg-[#FEECD0] px-3 py-1 text-xs font-bold text-[#6E3B1B]">
                    Hydration: {weeklyReport ? weeklyReport.water.averagePercentage : 0}%
                  </span>
                  {(weeklyReport?.summary.caloriesBurned || 0) > 0 && (
                    <span className="clay-pill bg-[#FFF9E2] px-3 py-1 text-xs font-bold text-[#8C461E]">
                      Burned: {weeklyReport?.summary.caloriesBurned} kcal
                    </span>
                  )}
                </div>
              </div>

              {/* Real 7-Day Clay Bar Chart Preview */}
              <div className="clay-recessed p-3 flex flex-col justify-between min-h-[110px]">
                <div className="text-[10px] font-bold text-[#3B4C26] uppercase tracking-wider mb-2">
                  7-Day Calorie Intake Preview
                </div>
                <div className="flex items-end justify-between h-16 px-2 space-x-1">
                  {(weeklyReport?.calories.daily || []).length > 0 ? (
                    (() => {
                      const days = weeklyReport!.calories.daily;
                      const maxVal = Math.max(
                        goals.dailyCaloriesTarget || 2000,
                        ...days.map(d => d.caloriesConsumed),
                        1
                      );
                      return days.map((d, i) => {
                        const dayLabel = new Date(d.date + 'T12:00:00Z').toLocaleDateString('en-US', { weekday: 'narrow' }) || ['M','T','W','T','F','S','S'][i % 7];
                        const pct = Math.min(100, Math.round((d.caloriesConsumed / maxVal) * 100));
                        const heightStyle = d.caloriesConsumed > 0 ? `${Math.max(12, pct)}%` : '4px';
                        return (
                          <div key={d.date || i} className="flex-1 flex flex-col items-center gap-1" title={`${d.date}: ${d.caloriesConsumed} kcal`}>
                            <div 
                              className={`w-full rounded-t-lg shadow-sm transition-all duration-300 ${
                                d.caloriesConsumed > 0 ? 'bg-[#83A358] group-hover:bg-[#DCA278]' : 'bg-[#C0CB9F]/40'
                              }`}
                              style={{ height: heightStyle }}
                            />
                            <span className="text-[9px] font-bold text-[#53683A]">
                              {dayLabel}
                            </span>
                          </div>
                        );
                      });
                    })()
                  ) : (
                    ['M','T','W','T','F','S','S'].map((day, i) => (
                      <div key={i} className="flex-1 flex flex-col items-center gap-1">
                        <div className="w-full bg-[#C0CB9F]/40 rounded-t-lg shadow-sm" style={{ height: '4px' }} />
                        <span className="text-[9px] font-bold text-[#53683A]">{day}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-[#C0CB9F]/50 mt-4">
            <span className="text-xs font-bold text-[#2A3B18] group-hover:underline flex items-center space-x-1">
              <span>View Full Analytics Dashboard</span>
              <ChevronRight className="w-4 h-4" />
            </span>
            <span className="clay-btn-green text-xs px-4 py-2">
              Generate PDF Report
            </span>
          </div>
        </div>

      </div>
    </section>
  );
};
