import React, { useState } from 'react';
import { WaterLog, UserGoal, DailyWaterSummary } from '../types';
import { ArrowLeft, Droplets, Plus, Trash2, Sparkles, Calendar, Check, AlertCircle, GlassWater } from 'lucide-react';

interface WaterIntakeProps {
  waterLogs: WaterLog[];
  goals: UserGoal;
  waterHistory?: DailyWaterSummary[];
  onBack: () => void;
  onAddWater: (log: Omit<WaterLog, 'id'>) => Promise<any> | void;
  onDeleteWater: (id: string) => Promise<any> | void;
}

function formatWaterHistoryDate(dateStr: string): string {
  if (!dateStr) return 'Unknown';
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

export const WaterIntakeView: React.FC<WaterIntakeProps> = ({
  waterLogs,
  goals,
  waterHistory = [],
  onBack,
  onAddWater,
  onDeleteWater,
}) => {
  const [beverageType, setBeverageType] = useState<WaterLog['beverage']>('water');
  const [customMl, setCustomMl] = useState<number | ''>(250);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  // Real data calculations
  const totalMl = waterLogs.reduce((sum, w) => sum + (w.amountMl || (w as any).amount || 0), 0);
  const targetMl = goals.waterTargetMl || 3000;
  const percent = targetMl > 0 ? Math.min(100, Math.max(0, Math.round((totalMl / targetMl) * 100))) : 0;
  // Visual fill clamped at 100% per Requirement 5
  const visualFillPercent = Math.min(100, Math.max(0, percent));
  const remainingMl = Math.max(0, targetMl - totalMl);
  const totalL = `${(totalMl / 1000).toFixed(2)} L`;
  const targetL = `${(targetMl / 1000).toFixed(2)} L`;
  const waterDisplay = `${totalL} / ${targetL}`;

  // Quick Action handler with double-click guard and validation
  const handleQuickAdd = async (amount: number, bev: WaterLog['beverage'] = 'water') => {
    if (isSubmitting) return;
    if (!amount || amount <= 0 || isNaN(amount)) {
      setValidationError('Water amount must be a positive number.');
      return;
    }
    setValidationError(null);
    setIsSubmitting(true);
    try {
      await onAddWater({
        amountMl: amount,
        beverage: bev,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        date: new Date().toISOString().split('T')[0],
      });
    } catch (err: any) {
      setValidationError(err?.message || 'Failed to record hydration. Please try again.');
    } finally {
      setTimeout(() => setIsSubmitting(false), 300);
    }
  };

  const handleCustomSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    const amountNum = Number(customMl);
    if (isNaN(amountNum) || amountNum <= 0) {
      setValidationError('Please enter a valid positive fluid volume (e.g. 250).');
      return;
    }
    if (amountNum > 5000) {
      setValidationError('Single log amount must not exceed 5000 ml.');
      return;
    }

    setValidationError(null);
    setIsSubmitting(true);
    try {
      await onAddWater({
        amountMl: amountNum,
        beverage: beverageType,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        date: new Date().toISOString().split('T')[0],
      });
      setCustomMl(250);
    } catch (err: any) {
      setValidationError(err?.message || 'Failed to record custom hydration. Please try again.');
    } finally {
      setTimeout(() => setIsSubmitting(false), 300);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await onDeleteWater(id);
    } catch (err: any) {
      setValidationError('Failed to delete hydration entry.');
    }
  };

  const beverageIcons: Record<WaterLog['beverage'], string> = {
    'water': '💧',
    'herbal tea': '🫖',
    'green juice': '🥬',
    'electrolyte': '⚡'
  };

  // Compile history list: ensure Today is present and up-to-date
  const todayStr = new Date().toISOString().split('T')[0];
  const historyList = [...waterHistory];
  const hasTodayInHistory = historyList.some(h => h.date === todayStr);
  if (!hasTodayInHistory && totalMl > 0) {
    historyList.unshift({
      date: todayStr,
      totalMl,
      totalL: `${(totalMl / 1000).toFixed(2)} L`,
      count: waterLogs.length,
    });
  } else if (hasTodayInHistory) {
    // Keep today updated with live totalMl
    const idx = historyList.findIndex(h => h.date === todayStr);
    if (idx !== -1) {
      historyList[idx] = {
        ...historyList[idx],
        totalMl,
        totalL: `${(totalMl / 1000).toFixed(2)} L`,
        count: waterLogs.length,
      };
    }
  }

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
                Water Intake Portal
              </h2>
              <span className="clay-pill bg-[#EBECCC] px-2.5 py-0.5 text-xs font-bold text-[#3B4E24]">
                💧 {percent}% Goal
              </span>
            </div>
            <p className="text-xs text-[#6B5240] font-medium">
              Real-time daily hydration tracking, volume logging, and fluid history
            </p>
          </div>
        </div>

        {/* Quick Goal Metric Header Pill */}
        <div className="flex items-center space-x-2">
          <span className="clay-pill bg-[#FEECD0] px-3 py-1 text-xs font-bold text-[#8C461E]">
            Target: {targetL} ({targetMl} ml)
          </span>
          <span className="clay-pill bg-[#D2E7DC] px-3 py-1 text-xs font-black text-[#1D4A3E]">
            Today: {totalL}
          </span>
        </div>
      </div>

      {/* Validation Error Notice */}
      {validationError && (
        <div className="mb-6 p-3 rounded-2xl bg-[#FEE4E2] border border-[#FECDCA] text-[#B42318] text-xs font-bold flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{validationError}</span>
          </div>
          <button 
            onClick={() => setValidationError(null)} 
            className="text-[#B42318] hover:text-[#912018] text-sm font-black ml-2"
          >
            ✕
          </button>
        </div>
      )}

      {/* Primary 3-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        
        {/* Left Column: Interactive Sculpted Bottle / Glass Visualizer */}
        <div className="clay-card-pistachio p-6 flex flex-col justify-between items-center text-center">
          <div className="w-full">
            <h3 className="text-lg font-black text-[#2A381C] mb-1">Interactive Hydration Glass</h3>
            <p className="text-xs text-[#50633B] mb-5">Visual liquid fill mapped directly to daily goal</p>

            {/* Clay Glass Container with Liquid Level */}
            <div className="relative w-44 h-64 mx-auto clay-recessed p-3 flex items-end overflow-hidden border-4 border-[#DCD4BA] rounded-[36px] shadow-[inset_6px_6px_16px_rgba(90,80,50,0.25),inset_-6px_-6px_16px_rgba(255,255,255,0.9)]">
              {/* Fill Liquid (Clamped at 100% max visually per Req 5) */}
              <div 
                className="w-full bg-gradient-to-t from-[#53A08C] via-[#6BBAA6] to-[#88CDBC] rounded-2xl transition-all duration-700 relative shadow-md flex flex-col items-center justify-center"
                style={{ height: `${visualFillPercent}%` }}
              >
                {visualFillPercent > 16 && (
                  <div className="text-white font-black text-lg drop-shadow-md">
                    {percent}%
                  </div>
                )}
                {visualFillPercent > 30 && (
                  <div className="text-[10px] text-white/90 font-bold drop-shadow">
                    {totalL}
                  </div>
                )}
              </div>
            </div>

            {/* Clear Consumption and Remaining Readouts */}
            <div className="mt-5">
              <div className="text-3xl font-black text-[#1F2E13] tracking-tight">
                {waterDisplay}
              </div>
              <div className="text-xs font-bold text-[#50633B] mt-0.5">
                {totalMl} / {targetMl} ml logged today ({percent}%)
              </div>
              <div className="text-xs font-semibold mt-2 px-3 py-1 rounded-xl inline-block bg-[#E5ECD2] text-[#2F441B]">
                {remainingMl > 0 
                  ? `${remainingMl} ml remaining to hit target` 
                  : "🎉 Daily Hydration Target Reached!"}
              </div>
            </div>
          </div>

          {/* Direct Quick Pour Action on Glass */}
          <div className="w-full mt-6 pt-4 border-t border-[#CDD4B1] grid grid-cols-2 gap-2">
            <button 
              disabled={isSubmitting}
              onClick={() => handleQuickAdd(250, 'water')}
              className="clay-btn-green py-2 px-2 text-xs font-bold flex items-center justify-center space-x-1 disabled:opacity-60"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+250ml Pour</span>
            </button>
            <button 
              disabled={isSubmitting}
              onClick={() => handleQuickAdd(500, 'water')}
              className="clay-btn-green py-2 px-2 text-xs font-bold flex items-center justify-center space-x-1 disabled:opacity-60"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+500ml Bottle</span>
            </button>
          </div>
        </div>

        {/* Middle Column: Quick Hydrate Presets (+250ml, +500ml, +750ml) & Custom Logger */}
        <div className="clay-card p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-lg font-black text-[#38261A] mb-1">Quick Hydrate Actions</h3>
            <p className="text-xs text-[#6B5240] mb-4">One-click hydration logging (+250ml, +500ml, +750ml)</p>

            {/* Requirement 3: Support +250ml, +500ml, +750ml */}
            <div className="grid grid-cols-3 gap-2 mb-4">
              <button 
                disabled={isSubmitting}
                onClick={() => handleQuickAdd(250, 'water')}
                className="clay-btn-green p-3 text-center flex flex-col items-center justify-center hover:scale-102 transition-transform disabled:opacity-60"
              >
                <div className="text-xl mb-1">💧</div>
                <div className="text-xs font-bold text-[#1D4A3E]">+250 ml</div>
                <div className="text-[10px] text-[#2F5E51]">Glass</div>
              </button>

              <button 
                disabled={isSubmitting}
                onClick={() => handleQuickAdd(500, 'water')}
                className="clay-btn-green p-3 text-center flex flex-col items-center justify-center hover:scale-102 transition-transform disabled:opacity-60"
              >
                <div className="text-xl mb-1">🍾</div>
                <div className="text-xs font-bold text-[#1D4A3E]">+500 ml</div>
                <div className="text-[10px] text-[#2F5E51]">Bottle</div>
              </button>

              <button 
                disabled={isSubmitting}
                onClick={() => handleQuickAdd(750, 'water')}
                className="clay-btn-green p-3 text-center flex flex-col items-center justify-center hover:scale-102 transition-transform disabled:opacity-60"
              >
                <div className="text-xl mb-1">🚰</div>
                <div className="text-xs font-bold text-[#1D4A3E]">+750 ml</div>
                <div className="text-[10px] text-[#2F5E51]">Flask</div>
              </button>
            </div>

            {/* Additional Beverage Types */}
            <div className="grid grid-cols-3 gap-2 mb-5">
              <button 
                disabled={isSubmitting}
                onClick={() => handleQuickAdd(150, 'herbal tea')}
                className="clay-btn p-2.5 text-center flex flex-col items-center justify-center hover:scale-102 transition-transform disabled:opacity-60"
              >
                <div className="text-lg mb-0.5">🫖</div>
                <div className="text-[11px] font-bold text-[#38261A]">Tea</div>
                <div className="text-[10px] text-[#6B5240]">+150 ml</div>
              </button>

              <button 
                disabled={isSubmitting}
                onClick={() => handleQuickAdd(350, 'green juice')}
                className="clay-btn p-2.5 text-center flex flex-col items-center justify-center hover:scale-102 transition-transform disabled:opacity-60"
              >
                <div className="text-lg mb-0.5">🥬</div>
                <div className="text-[11px] font-bold text-[#38261A]">Juice</div>
                <div className="text-[10px] text-[#6B5240]">+350 ml</div>
              </button>

              <button 
                disabled={isSubmitting}
                onClick={() => handleQuickAdd(400, 'electrolyte')}
                className="clay-btn p-2.5 text-center flex flex-col items-center justify-center hover:scale-102 transition-transform disabled:opacity-60"
              >
                <div className="text-lg mb-0.5">⚡</div>
                <div className="text-[11px] font-bold text-[#38261A]">Electrolyte</div>
                <div className="text-[10px] text-[#6B5240]">+400 ml</div>
              </button>
            </div>

            <hr className="border-[#E8DFC5] my-4" />

            {/* Custom Amount Form */}
            <form onSubmit={handleCustomSubmit} className="space-y-3">
              <label className="text-xs font-bold text-[#6B5240] block">Log Custom Fluid Volume:</label>
              
              <div className="grid grid-cols-2 gap-2">
                <input 
                  type="number"
                  step="50"
                  min="1"
                  max="5000"
                  required
                  placeholder="Volume in ml"
                  value={customMl}
                  onChange={(e) => setCustomMl(e.target.value === '' ? '' : Number(e.target.value))}
                  className="clay-recessed px-3 py-2 text-sm font-bold text-[#38261A] outline-none"
                />

                <select 
                  value={beverageType}
                  onChange={(e) => setBeverageType(e.target.value as WaterLog['beverage'])}
                  className="clay-recessed px-3 py-2 text-xs font-bold text-[#38261A] outline-none capitalize"
                >
                  <option value="water">💧 Water</option>
                  <option value="herbal tea">🫖 Herbal Tea</option>
                  <option value="green juice">🥬 Green Juice</option>
                  <option value="electrolyte">⚡ Electrolyte</option>
                </select>
              </div>

              <button 
                type="submit"
                disabled={isSubmitting}
                className="w-full clay-btn-terracotta py-2.5 text-xs font-bold uppercase tracking-wider flex items-center justify-center space-x-1.5 disabled:opacity-60"
              >
                <Plus className="w-4 h-4" />
                <span>{isSubmitting ? 'Logging...' : 'Add Custom Hydration Log'}</span>
              </button>
            </form>
          </div>

          <div className="mt-4 text-[11px] text-[#6B5240] bg-[#FFF9E2] p-3 rounded-2xl flex items-center space-x-2">
            <Sparkles className="w-4 h-4 text-[#DCA278] shrink-0" />
            <span>Optimal hydration accelerates muscle recovery and optimizes metabolic burn.</span>
          </div>
        </div>

        {/* Right Column: Today's Hydration Logs List */}
        <div className="clay-card p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1">
              <h3 className="text-lg font-black text-[#38261A]">Today's Drink History</h3>
              <span className="text-xs font-black text-[#1D4A3E] bg-[#D2E7DC] px-2.5 py-0.5 rounded-full">
                {totalL}
              </span>
            </div>
            <p className="text-xs text-[#6B5240] mb-4">{waterLogs.length} entries recorded today</p>

            <div className="space-y-2.5 max-h-[360px] overflow-y-auto pr-1">
              {waterLogs.length === 0 ? (
                <div className="clay-recessed p-8 text-center text-xs text-[#6B5240]">
                  No hydration logged yet today. Click +250ml or +500ml above to record your first glass!
                </div>
              ) : (
                waterLogs.map((log) => (
                  <div 
                    key={log.id}
                    className="clay-recessed p-3 flex items-center justify-between"
                  >
                    <div className="flex items-center space-x-3">
                      <span className="text-xl">{beverageIcons[log.beverage] || '💧'}</span>
                      <div>
                        <div className="text-xs font-bold text-[#38261A] capitalize">{log.beverage}</div>
                        <div className="text-[10px] text-[#7C6250]">{log.time || 'Logged'}</div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-3">
                      <span className="text-xs font-black text-[#2A3B18] bg-[#EBECCC] px-2.5 py-1 rounded-full">
                        +{log.amountMl || (log as any).amount} ml
                      </span>
                      <button 
                        onClick={() => handleDelete(log.id)}
                        className="text-[#A85122] hover:text-red-600 text-xs font-bold p-1 rounded hover:bg-red-50"
                        title="Delete entry"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-[#E8DFC5] flex items-center justify-between text-xs text-[#7C6250]">
            <span>Today's Total:</span>
            <span className="font-black text-[#2A381C] text-sm">{totalL} ({totalMl} ml)</span>
          </div>
        </div>

      </div>

      {/* Requirement 6: WATER HISTORY (Recent Daily Totals) */}
      <div className="clay-card p-6 sm:p-7">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 mb-4">
          <div>
            <div className="flex items-center space-x-2">
              <Calendar className="w-5 h-5 text-[#4D6538]" />
              <h3 className="text-lg sm:text-xl font-black text-[#38261A]">
                Recent Hydration History
              </h3>
            </div>
            <p className="text-xs text-[#6B5240] font-medium mt-0.5">
              Daily total consumption records stored in MongoDB
            </p>
          </div>
          <span className="clay-pill bg-[#EBECCC] text-[#34461B] text-xs font-bold px-3 py-1">
            Target: {targetL}/day
          </span>
        </div>

        {/* History Table in tactile Claymorphism style */}
        <div className="clay-recessed p-2 overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#DCD4BA] text-[#50633B] font-black uppercase text-[10px] tracking-wider">
                <th className="py-2.5 px-4">Date</th>
                <th className="py-2.5 px-4">Total Consumption</th>
                <th className="py-2.5 px-4">Daily Goal Status</th>
                <th className="py-2.5 px-4 text-right">Logs</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4DAC3]">
              {historyList.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-[#7C6250] font-medium">
                    No historic hydration records available yet. Log water today to build your history!
                  </td>
                </tr>
              ) : (
                historyList.map((entry, idx) => {
                  const entryMl = entry.totalMl;
                  const entryPercent = targetMl > 0 ? Math.round((entryMl / targetMl) * 100) : 0;
                  const isMet = entryMl >= targetMl;

                  return (
                    <tr key={entry.date || idx} className="hover:bg-[#F2ECD8]/50 transition-colors">
                      <td className="py-3 px-4 font-bold text-[#38261A]">
                        {formatWaterHistoryDate(entry.date)}
                        <span className="text-[10px] text-[#7C6250] font-normal block">
                          {entry.date}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-black text-[#2A381C] text-sm">
                        {entry.totalL || `${(entryMl / 1000).toFixed(2)} L`}
                        <span className="text-[10px] text-[#50633B] font-semibold block">
                          {entryMl} ml
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center space-x-2">
                          <span className={`clay-pill text-[10px] font-black px-2 py-0.5 ${
                            isMet 
                              ? 'bg-[#D2E7DC] text-[#1D4A3E]' 
                              : 'bg-[#FEECD0] text-[#8C461E]'
                          }`}>
                            {entryPercent}%
                          </span>
                          <span className="text-[11px] font-semibold text-[#50633B]">
                            {isMet ? 'Target Met 🎯' : `${Math.max(0, targetMl - entryMl)} ml under`}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-semibold text-[#7C6250]">
                        {entry.count} {entry.count === 1 ? 'entry' : 'entries'}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};
