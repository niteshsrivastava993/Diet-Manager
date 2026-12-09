import React, { useState } from 'react';
import { UserGoal, WeightRecord } from '../types';
import { calculateGoalProgress, GoalType } from '../utils/calculations';
import { 
  ArrowLeft, 
  Target, 
  Scale, 
  Award, 
  Plus, 
  TrendingDown, 
  TrendingUp,
  Minus,
  Sparkles, 
  Check, 
  RefreshCw, 
  Edit3, 
  Trash2, 
  Calendar, 
  FileText,
  AlertCircle,
  Clock
} from 'lucide-react';

interface TrackGoalsProps {
  goals: UserGoal;
  onBack: () => void;
  onUpdateGoals: (updated: Partial<UserGoal>) => Promise<any> | void;
  weightHistory?: WeightRecord[];
  onAddWeight?: (weightKg: number, date?: string, notes?: string) => Promise<any> | void;
  onEditWeight?: (id: string, updates: { weight?: number; date?: string; notes?: string }) => Promise<any> | void;
  onDeleteWeight?: (id: string) => Promise<any> | void;
}

export const TrackGoalsView: React.FC<TrackGoalsProps> = ({
  goals,
  onBack,
  onUpdateGoals,
  weightHistory = [],
  onAddWeight,
  onEditWeight,
  onDeleteWeight,
}) => {
  // Goal and target edit mode
  const [isEditingTargets, setIsEditingTargets] = useState(false);
  const [goalType, setGoalType] = useState<GoalType>(
    (goals.goalType as GoalType) || 'Weight Loss'
  );
  const [currentWeightInput, setCurrentWeightInput] = useState<number>(goals.currentWeightKg || 64.2);
  const [targetWeightInput, setTargetWeightInput] = useState<number>(goals.targetWeightKg || 60.0);
  const [startWeightInput, setStartWeightInput] = useState<number>(goals.startWeightKg || 68.0);
  const [calTarget, setCalTarget] = useState(goals.dailyCaloriesTarget || 2100);
  const [protTarget, setProtTarget] = useState(goals.proteinTarget || 130);
  const [carbTarget, setCarbTarget] = useState(goals.carbsTarget || 220);
  const [fatTarget, setFatTarget] = useState(goals.fatTarget || 65);
  const [waterTarget, setWaterTarget] = useState(goals.waterTargetMl || 2500);

  // New weight entry form state
  const [newWeightInput, setNewWeightInput] = useState<number | ''>(goals.currentWeightKg || 64.2);
  const [newDateInput, setNewDateInput] = useState<string>(new Date().toISOString().split('T')[0]);
  const [newNotesInput, setNewNotesInput] = useState<string>('');
  
  // UI states
  const [isSubmittingWeight, setIsSubmittingWeight] = useState(false);
  const [isSavingTargets, setIsSavingTargets] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Edit entry modal/state
  const [editingEntry, setEditingEntry] = useState<WeightRecord | null>(null);
  const [editWeightVal, setEditWeightVal] = useState<number>(64.2);
  const [editDateVal, setEditDateVal] = useState<string>('');
  const [editNotesVal, setEditNotesVal] = useState<string>('');
  const [isUpdatingEntry, setIsUpdatingEntry] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Live dynamic progress calculations
  const progressInfo = calculateGoalProgress(
    goals.currentWeightKg,
    goals.targetWeightKg,
    goals.startWeightKg,
    (goals.goalType as GoalType) || 'Weight Loss'
  );

  // Handle Log New Weight
  const handleAddWeight = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const weightVal = Number(newWeightInput);
    if (isNaN(weightVal) || weightVal < 20 || weightVal > 400) {
      setErrorMessage('Please enter a realistic weight value between 20 kg and 400 kg.');
      return;
    }

    try {
      setIsSubmittingWeight(true);
      if (onAddWeight) {
        await onAddWeight(weightVal, newDateInput, newNotesInput.trim() || undefined);
      }
      setSuccessMessage(`Logged ${weightVal.toFixed(1)} kg successfully!`);
      setNewNotesInput('');
      setTimeout(() => setSuccessMessage(null), 3500);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to record weight entry.');
    } finally {
      setIsSubmittingWeight(false);
    }
  };

  // Handle Save Targets & Goal Type
  const handleSaveTargetEdits = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const curNum = Number(currentWeightInput);
    const tgtNum = Number(targetWeightInput);
    const startNum = Number(startWeightInput);

    if (isNaN(curNum) || curNum < 20 || curNum > 400) {
      setErrorMessage('Current weight must be between 20 kg and 400 kg.');
      return;
    }

    if (isNaN(tgtNum) || tgtNum < 20 || tgtNum > 400) {
      setErrorMessage('Target weight must be between 20 kg and 400 kg.');
      return;
    }

    try {
      setIsSavingTargets(true);
      await onUpdateGoals({
        goalType,
        currentWeightKg: curNum,
        targetWeightKg: tgtNum,
        startWeightKg: startNum,
        dailyCaloriesTarget: Number(calTarget),
        proteinTarget: Number(protTarget),
        carbsTarget: Number(carbTarget),
        fatTarget: Number(fatTarget),
        waterTargetMl: Number(waterTarget),
      });
      setSuccessMessage('Goal parameters updated successfully!');
      setIsEditingTargets(false);
      setTimeout(() => setSuccessMessage(null), 3500);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to update goal parameters.');
    } finally {
      setIsSavingTargets(false);
    }
  };

  // Start editing single entry
  const startEditEntry = (rec: WeightRecord) => {
    const entryId = rec.id || (rec as any)._id;
    setEditingEntry({ ...rec, id: entryId });
    setEditWeightVal(rec.weightKg);
    let d = rec.date;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) {
      if (rec.timestamp) {
        d = new Date(rec.timestamp).toISOString().split('T')[0];
      } else {
        d = new Date().toISOString().split('T')[0];
      }
    }
    setEditDateVal(d);
    setEditNotesVal(rec.notes || '');
  };

  // Submit edit entry
  const handleSaveEditedEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    const entryId = editingEntry?.id || (editingEntry as any)?._id;
    if (!entryId || !onEditWeight) return;

    if (isNaN(editWeightVal) || editWeightVal < 20 || editWeightVal > 400) {
      setErrorMessage('Weight must be between 20 kg and 400 kg.');
      return;
    }

    try {
      setIsUpdatingEntry(true);
      await onEditWeight(entryId, {
        weight: editWeightVal,
        date: editDateVal,
        notes: editNotesVal.trim(),
      });
      setEditingEntry(null);
      setSuccessMessage('Weight record updated.');
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to update weight record.');
    } finally {
      setIsUpdatingEntry(false);
    }
  };

  // Delete weight entry
  const handleDeleteEntry = async (id?: string) => {
    if (!id || !onDeleteWeight) return;

    try {
      setDeletingId(id);
      await onDeleteWeight(id);
      setSuccessMessage('Weight record deleted.');
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to delete weight record.');
    } finally {
      setDeletingId(null);
    }
  };

  // Sort weight history entries by timestamp / date descending (most recent first)
  const sortedHistory = [...weightHistory].sort((a, b) => {
    const timeA = a.timestamp || (a.date ? new Date(a.date).getTime() : 0);
    const timeB = b.timestamp || (b.date ? new Date(b.date).getTime() : 0);
    return timeB - timeA;
  });

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-8 py-4">
      
      {/* Sticky Back Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div className="flex items-center space-x-3">
          <button 
            onClick={onBack}
            className="clay-btn p-3 text-[#38261A] flex items-center justify-center hover:scale-105"
            title="Back to Portal Grid"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="text-2xl sm:text-3xl font-black text-[#38261A]">
                Track Goals Portal
              </h2>
              <span className="clay-pill bg-[#FEECD0] px-2.5 py-0.5 text-xs font-bold text-[#A85122]">
                🎯 {goals.goalType || 'Weight Loss'}
              </span>
            </div>
            <p className="text-xs text-[#6B5240] font-medium">
              Authenticated user weight telemetry, progressive targets & streak milestones
            </p>
          </div>
        </div>

        <button 
          onClick={() => {
            setIsEditingTargets(!isEditingTargets);
            setErrorMessage(null);
          }}
          className="clay-btn-terracotta px-5 py-2.5 flex items-center space-x-2 text-sm"
        >
          <RefreshCw className="w-4 h-4" />
          <span>{isEditingTargets ? "Cancel Editing" : "Adjust Goal Parameters"}</span>
        </button>
      </div>

      {/* Notifications / Feedback */}
      {errorMessage && (
        <div className="mb-6 p-4 rounded-2xl bg-red-100/90 border border-red-300 text-red-800 text-xs font-bold flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button onClick={() => setErrorMessage(null)} className="text-xs hover:underline ml-2">Dismiss</button>
        </div>
      )}

      {successMessage && (
        <div className="mb-6 p-4 rounded-2xl bg-emerald-100/90 border border-emerald-300 text-emerald-800 text-xs font-bold flex items-center space-x-2">
          <Check className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* Target Parameters Form / Inline Panel */}
      {isEditingTargets && (
        <div className="clay-card-terracotta p-6 sm:p-8 mb-8 text-[#FFF9E2]">
          <h3 className="text-xl font-black mb-2 flex items-center space-x-2">
            <span>⚙️ Sculpt Target Goals & Calorie Budgets</span>
          </h3>
          <p className="text-xs text-[#FFDEC9] mb-5">
            Changes will update your real authenticated profile and recalculate progress immediately.
          </p>

          <form onSubmit={handleSaveTargetEdits} className="space-y-6">
            {/* Goal Type Selector */}
            <div>
              <label className="text-xs font-bold text-[#FFE2CD] block mb-2">Select Primary Goal Type</label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(['Weight Loss', 'Maintain Weight', 'Weight Gain'] as GoalType[]).map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setGoalType(type)}
                    className={`py-3 px-4 rounded-2xl text-xs font-black transition-all flex items-center justify-center space-x-2 ${
                      goalType === type 
                        ? 'bg-[#FFF9E2] text-[#5C2B12] shadow-md scale-[1.02]' 
                        : 'bg-[#A85B33] text-[#FFE2CD] hover:bg-[#B3643B]'
                    }`}
                  >
                    <span>{type === 'Weight Loss' ? '📉' : type === 'Maintain Weight' ? '⚖️' : '📈'}</span>
                    <span>{type}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Weights row */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="text-xs font-bold text-[#FFE2CD] block mb-1">Current Weight (kg)</label>
                <input 
                  type="number"
                  step="0.1"
                  required
                  value={currentWeightInput}
                  onChange={(e) => setCurrentWeightInput(Number(e.target.value))}
                  className="w-full bg-[#B86B40] text-[#FFF9E2] font-black px-4 py-2.5 rounded-2xl outline-none shadow-inner"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-[#FFE2CD] block mb-1">Target Weight (kg)</label>
                <input 
                  type="number"
                  step="0.1"
                  required
                  value={targetWeightInput}
                  onChange={(e) => setTargetWeightInput(Number(e.target.value))}
                  className="w-full bg-[#B86B40] text-[#FFF9E2] font-black px-4 py-2.5 rounded-2xl outline-none shadow-inner"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-[#FFE2CD] block mb-1">Starting Weight (kg)</label>
                <input 
                  type="number"
                  step="0.1"
                  required
                  value={startWeightInput}
                  onChange={(e) => setStartWeightInput(Number(e.target.value))}
                  className="w-full bg-[#B86B40] text-[#FFF9E2] font-black px-4 py-2.5 rounded-2xl outline-none shadow-inner"
                />
              </div>
            </div>

            {/* Nutrition targets row */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2 border-t border-[#A85B33]">
              <div>
                <label className="text-[11px] font-bold text-[#FFE2CD] block mb-1">Daily Calories</label>
                <input 
                  type="number"
                  value={calTarget}
                  onChange={(e) => setCalTarget(Number(e.target.value))}
                  className="w-full bg-[#B86B40] text-[#FFF9E2] font-black px-3 py-2 rounded-2xl outline-none text-xs"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-[#FFE2CD] block mb-1">Protein (g)</label>
                <input 
                  type="number"
                  value={protTarget}
                  onChange={(e) => setProtTarget(Number(e.target.value))}
                  className="w-full bg-[#B86B40] text-[#FFF9E2] font-black px-3 py-2 rounded-2xl outline-none text-xs"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-[#FFE2CD] block mb-1">Carbs (g)</label>
                <input 
                  type="number"
                  value={carbTarget}
                  onChange={(e) => setCarbTarget(Number(e.target.value))}
                  className="w-full bg-[#B86B40] text-[#FFF9E2] font-black px-3 py-2 rounded-2xl outline-none text-xs"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-[#FFE2CD] block mb-1">Fat (g)</label>
                <input 
                  type="number"
                  value={fatTarget}
                  onChange={(e) => setFatTarget(Number(e.target.value))}
                  className="w-full bg-[#B86B40] text-[#FFF9E2] font-black px-3 py-2 rounded-2xl outline-none text-xs"
                />
              </div>

              <div className="col-span-2 sm:col-span-1">
                <label className="text-[11px] font-bold text-[#FFE2CD] block mb-1">Water (ml)</label>
                <input 
                  type="number"
                  value={waterTarget}
                  onChange={(e) => setWaterTarget(Number(e.target.value))}
                  className="w-full bg-[#B86B40] text-[#FFF9E2] font-black px-3 py-2 rounded-2xl outline-none text-xs"
                />
              </div>
            </div>

            <div className="flex justify-end space-x-3 pt-3">
              <button 
                type="button"
                onClick={() => setIsEditingTargets(false)}
                className="clay-btn bg-[#A85B33] text-[#FFF9E2] px-4 py-2 text-xs font-bold"
              >
                Cancel
              </button>
              <button 
                type="submit"
                disabled={isSavingTargets}
                className="clay-btn bg-[#FFF9E2] text-[#38261A] font-black px-6 py-2.5 text-xs uppercase tracking-wider flex items-center space-x-2"
              >
                {isSavingTargets ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <span>Save New Targets</span>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Main Goal Panels Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        
        {/* Left Column: Weight Scale Widget & Weigh-in Logger */}
        <div className="clay-card p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 clay-icon-badge bg-[#FEECD0] flex items-center justify-center text-2xl">
                  ⚖️
                </div>
                <div>
                  <h3 className="text-lg font-black text-[#38261A]">Weight Tracker</h3>
                  <p className="text-xs text-[#6B5240]">Live Body Mass Telemetry</p>
                </div>
              </div>
              <span className="clay-pill bg-[#FEECD0] text-[#A85122] text-[10px] font-bold px-2 py-0.5">
                {goals.goalType || 'Weight Loss'}
              </span>
            </div>

            {/* Recessed Stat Box */}
            <div className="clay-recessed p-5 text-center mb-5">
              <div className="text-xs font-bold text-[#7C6250] uppercase tracking-wider mb-1">Current Body Weight</div>
              <div className="text-4xl font-black text-[#38261A]">
                {goals.currentWeightKg} <span className="text-lg font-bold text-[#7C6250]">kg</span>
              </div>

              {/* Progress bar in widget */}
              <div className="mt-4 pt-3 border-t border-[#E0D5B8]">
                <div className="flex justify-between items-center text-[10px] font-bold text-[#7C6250] mb-1.5">
                  <span>Progress to Target</span>
                  <span>{progressInfo.progressPercentage}%</span>
                </div>
                <div className="clay-progress-track h-2 bg-[#E0D5B8]">
                  <div 
                    className="clay-progress-bar bg-gradient-to-r from-[#E68A5C] to-[#5C8A3E] h-full transition-all duration-500"
                    style={{ width: `${progressInfo.progressPercentage}%` }}
                  />
                </div>
                <div className="text-[11px] font-bold text-[#38261A] mt-2">
                  {progressInfo.statusText}
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-2 mt-4 pt-3 border-t border-[#E0D5B8]">
                <div className="bg-[#FFF9E2] p-2 rounded-xl">
                  <div className="text-[10px] text-[#7C6250] font-bold">Start Weight</div>
                  <div className="text-sm font-black text-[#38261A]">{goals.startWeightKg} kg</div>
                </div>
                <div className="bg-[#FFF9E2] p-2 rounded-xl">
                  <div className="text-[10px] text-[#7C6250] font-bold">Target Weight</div>
                  <div className="text-sm font-black text-[#2A3B18]">{goals.targetWeightKg} kg</div>
                </div>
              </div>
            </div>

            {/* Weigh-in Form */}
            <form onSubmit={handleAddWeight} className="space-y-3">
              <label className="text-xs font-bold text-[#6B5240] block">Log Today's Weigh-in:</label>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <div className="text-[10px] text-[#7C6250] font-bold mb-1">Weight (kg)</div>
                  <input 
                    type="number"
                    step="0.1"
                    required
                    min="20"
                    max="400"
                    value={newWeightInput}
                    onChange={(e) => setNewWeightInput(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full clay-recessed px-3 py-2 text-sm font-black text-[#38261A] outline-none"
                    placeholder="e.g. 64.2"
                  />
                </div>
                <div>
                  <div className="text-[10px] text-[#7C6250] font-bold mb-1">Date</div>
                  <input 
                    type="date"
                    required
                    value={newDateInput}
                    onChange={(e) => setNewDateInput(e.target.value)}
                    className="w-full clay-recessed px-3 py-2 text-xs font-bold text-[#38261A] outline-none"
                  />
                </div>
              </div>

              <div>
                <div className="text-[10px] text-[#7C6250] font-bold mb-1">Notes (optional)</div>
                <input 
                  type="text"
                  value={newNotesInput}
                  onChange={(e) => setNewNotesInput(e.target.value)}
                  placeholder="e.g. Morning weigh-in before breakfast"
                  className="w-full clay-recessed px-3 py-2 text-xs font-medium text-[#38261A] outline-none"
                />
              </div>

              <button 
                type="submit"
                disabled={isSubmittingWeight}
                className="w-full clay-btn-terracotta py-2.5 text-xs font-bold flex items-center justify-center space-x-2 mt-2"
              >
                {isSubmittingWeight ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Logging Weight...</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-3.5 h-3.5" />
                    <span>Record Weigh-in</span>
                  </>
                )}
              </button>
            </form>
          </div>

          <div className="mt-5 pt-3 border-t border-[#E8DFC5] text-xs font-semibold text-[#6B5240] flex justify-between">
            <span>Streak: {goals.dailyStreak || 14} days</span>
            <span>Target: {goals.targetWeightKg} kg</span>
          </div>
        </div>

        {/* Middle Column: Weight History Timeline (Past Entries with Edit & Delete) */}
        <div className="clay-card-pistachio p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 clay-icon-badge bg-[#EBECCC] flex items-center justify-center text-2xl">
                  📈
                </div>
                <div>
                  <h3 className="text-lg font-black text-[#2D3E1D]">Weigh-in History</h3>
                  <p className="text-xs text-[#50633B]">Sorted latest first with deltas</p>
                </div>
              </div>
              <span className="clay-pill bg-[#EBECCC] text-[#2D3E1D] text-xs font-bold px-2.5 py-0.5">
                {sortedHistory.length} logs
              </span>
            </div>

            {/* List of Entries */}
            <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
              {sortedHistory.length === 0 ? (
                <div className="clay-recessed p-6 text-center text-xs text-[#50633B]">
                  No weight entries logged yet. Record your first weigh-in to begin tracking!
                </div>
              ) : (
                sortedHistory.map((rec, idx) => {
                  const changeNum = rec.change;
                  return (
                    <div 
                      key={rec.id || idx} 
                      className="clay-recessed p-3.5 flex flex-col space-y-2 group transition-all"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2.5">
                          <div className="w-7 h-7 clay-pill bg-[#CDD4B1] flex items-center justify-center text-xs font-bold text-[#2D3E1D] shrink-0">
                            #{sortedHistory.length - idx}
                          </div>
                          <div>
                            <span className="text-xs font-bold text-[#2D3E1D] block">{rec.date}</span>
                            {rec.notes && (
                              <span className="text-[10px] text-[#50633B] italic block truncate max-w-[140px]">
                                {rec.notes}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center space-x-3">
                          {/* Weight Change Badge */}
                          {changeNum !== undefined && changeNum !== null && (
                            <span 
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center space-x-0.5 ${
                                changeNum < 0 
                                  ? 'bg-emerald-100 text-emerald-800' 
                                  : changeNum > 0 
                                  ? 'bg-orange-100 text-orange-800' 
                                  : 'bg-stone-200 text-stone-700'
                              }`}
                            >
                              {changeNum < 0 ? (
                                <TrendingDown className="w-3 h-3" />
                              ) : changeNum > 0 ? (
                                <TrendingUp className="w-3 h-3" />
                              ) : (
                                <Minus className="w-3 h-3" />
                              )}
                              <span>
                                {changeNum > 0 ? `+${changeNum}` : changeNum} kg
                              </span>
                            </span>
                          )}

                          <div className="text-sm font-black text-[#1D2B12]">
                            {rec.weightKg} kg
                          </div>

                          {/* Action icons */}
                          <div className="flex items-center space-x-1 opacity-80 group-hover:opacity-100 transition-opacity">
                            {(rec.id || (rec as any)._id) && onEditWeight && (
                              <button
                                onClick={() => startEditEntry(rec)}
                                className="p-1 hover:bg-[#CDD4B1] rounded text-[#2D3E1D] transition-colors"
                                title="Edit weight entry"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {(rec.id || (rec as any)._id) && onDeleteWeight && (
                              <button
                                onClick={() => handleDeleteEntry(rec.id || (rec as any)._id)}
                                disabled={deletingId === (rec.id || (rec as any)._id)}
                                className="p-1 hover:bg-red-200 rounded text-red-700 transition-colors"
                                title="Delete weight entry"
                              >
                                {deletingId === (rec.id || (rec as any)._id) ? (
                                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Trash2 className="w-3.5 h-3.5" />
                                )}
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-[#CDD4B1] text-[11px] font-semibold text-[#50633B] flex justify-between">
            <span>Continuous tracking builds real habits</span>
            <span>Real-time DB Sync</span>
          </div>
        </div>

        {/* Right Column: Milestones & Badges */}
        <div className="clay-card p-6">
          <div className="flex items-center space-x-3 mb-4">
            <div className="w-12 h-12 clay-icon-badge bg-[#FEECD0] flex items-center justify-center text-2xl">
              🏆
            </div>
            <div>
              <h3 className="text-lg font-black text-[#38261A]">Sculpt Milestones</h3>
              <p className="text-xs text-[#6B5240]">Earned achievements & badges</p>
            </div>
          </div>

          <div className="space-y-3">
            <div className="clay-card-green p-3.5 flex items-center space-x-3">
              <span className="text-2xl">🔥</span>
              <div>
                <div className="text-xs font-black text-[#2A3B18]">{goals.dailyStreak || 14}-Day Consistency Streak</div>
                <div className="text-[10px] text-[#4D6133]">Logged weights & nutrition steadily</div>
              </div>
            </div>

            <div className="clay-card-pistachio p-3.5 flex items-center space-x-3">
              <span className="text-2xl">🎯</span>
              <div>
                <div className="text-xs font-black text-[#2A381C]">Target Progress</div>
                <div className="text-[10px] text-[#50633B]">{progressInfo.progressPercentage}% towards {goals.targetWeightKg} kg</div>
              </div>
            </div>

            <div className="clay-card p-3.5 flex items-center space-x-3">
              <span className="text-2xl">💧</span>
              <div>
                <div className="text-xs font-black text-[#38261A]">Hydration Goal</div>
                <div className="text-[10px] text-[#6B5240]">{goals.waterTargetMl || 2500} ml daily intake target</div>
              </div>
            </div>

            <div className="clay-card p-3.5 flex items-center space-x-3">
              <span className="text-2xl">🥑</span>
              <div>
                <div className="text-xs font-black text-[#38261A]">Protein Champion</div>
                <div className="text-[10px] text-[#6B5240]">Targeting {goals.proteinTarget || 130}g daily protein</div>
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* Edit Entry Inline Modal */}
      {editingEntry && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="clay-card p-6 sm:p-7 max-w-md w-full bg-[#FFFDF7]">
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-lg font-black text-[#38261A] flex items-center space-x-2">
                <Edit3 className="w-4 h-4 text-[#A85122]" />
                <span>Edit Weigh-in Record</span>
              </h4>
              <button 
                onClick={() => setEditingEntry(null)}
                className="text-xs font-bold text-[#7C6250] hover:underline"
              >
                Close
              </button>
            </div>

            <form onSubmit={handleSaveEditedEntry} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-[#7C6250] block mb-1">Weight (kg)</label>
                <input 
                  type="number"
                  step="0.1"
                  min="20"
                  max="400"
                  required
                  value={editWeightVal}
                  onChange={(e) => setEditWeightVal(Number(e.target.value))}
                  className="w-full clay-recessed px-3.5 py-2.5 text-sm font-black text-[#38261A] outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-[#7C6250] block mb-1">Date</label>
                <input 
                  type="date"
                  required
                  value={editDateVal}
                  onChange={(e) => setEditDateVal(e.target.value)}
                  className="w-full clay-recessed px-3.5 py-2.5 text-xs font-bold text-[#38261A] outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-[#7C6250] block mb-1">Notes</label>
                <input 
                  type="text"
                  value={editNotesVal}
                  onChange={(e) => setEditNotesVal(e.target.value)}
                  placeholder="e.g. Morning weigh-in"
                  className="w-full clay-recessed px-3.5 py-2.5 text-xs font-medium text-[#38261A] outline-none"
                />
              </div>

              <div className="flex justify-end space-x-3 pt-2">
                <button 
                  type="button"
                  onClick={() => setEditingEntry(null)}
                  className="clay-btn px-4 py-2 text-xs font-bold text-[#38261A]"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  disabled={isUpdatingEntry}
                  className="clay-btn-terracotta px-5 py-2 text-xs font-bold flex items-center space-x-2"
                >
                  {isUpdatingEntry ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <span>Update Record</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
