import React, { useState } from 'react';
import { MealItem, ExerciseItem, PortalType, Food } from '../types';
import { foodDatabaseSuggestions } from '../data';
import { Search, Plus, Utensils, Activity, Target, Droplets, ChevronRight, X } from 'lucide-react';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  query: string;
  onQueryChange: (q: string) => void;
  meals: MealItem[];
  exercises: ExerciseItem[];
  onSelectPortal: (portal: PortalType) => void;
  onAddMeal: (meal: Omit<MealItem, 'id'>) => void;
  foodSuggestions?: Food[];
}

export const SearchModal: React.FC<SearchModalProps> = ({
  isOpen,
  onClose,
  query,
  onQueryChange,
  meals,
  exercises,
  onSelectPortal,
  onAddMeal,
  foodSuggestions = foodDatabaseSuggestions,
}) => {
  if (!isOpen) return null;

  const filteredDatabase = foodSuggestions.filter(item => 
    item.name.toLowerCase().includes(query.toLowerCase()) ||
    item.category.toLowerCase().includes(query.toLowerCase())
  );

  const filteredMeals = meals.filter(m => 
    m.name.toLowerCase().includes(query.toLowerCase()) ||
    m.category.toLowerCase().includes(query.toLowerCase())
  );

  const filteredExercises = exercises.filter(e => 
    e.name.toLowerCase().includes(query.toLowerCase()) ||
    e.category.toLowerCase().includes(query.toLowerCase())
  );

  const handleAddPreset = (preset: Food) => {
    onAddMeal({
      name: preset.name,
      category: preset.category,
      calories: preset.calories,
      protein: preset.protein,
      carbs: preset.carbs,
      fat: preset.fat,
      portion: preset.servingSize || "1 Standard Portion",
      icon: preset.icon,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    });
    onClose();
    onSelectPortal('meal_planner');
  };

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-start justify-center pt-16 px-4">
      <div className="clay-card bg-[#F7F3E3] max-w-2xl w-full p-6 shadow-2xl relative max-h-[80vh] flex flex-col">
        
        {/* Recessed Input Bar */}
        <div className="clay-recessed flex items-center px-4 py-3 space-x-3 mb-6">
          <Search className="w-5 h-5 text-[#8C705C]" />
          <input 
            type="text"
            autoFocus
            placeholder="Type to search meals, exercises, or portals..."
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            className="w-full bg-transparent border-none outline-none text-base font-bold text-[#38261A] placeholder-[#9C826E]"
          />
          <button 
            onClick={onClose}
            className="text-xs text-[#8C705C] hover:text-[#38261A] bg-[#DDD3B8] rounded-full w-6 h-6 flex items-center justify-center font-bold"
          >
            ✕
          </button>
        </div>

        {/* Portal Shortcuts */}
        <div className="mb-6">
          <div className="text-[11px] font-bold text-[#7C6250] uppercase tracking-wider mb-2">Jump To Portal</div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            <button 
              onClick={() => { onSelectPortal('meal_planner'); onClose(); }}
              className="clay-btn p-2 text-center text-xs font-bold text-[#38261A] flex flex-col items-center gap-1"
            >
              <span>🥣</span>
              <span>Meals</span>
            </button>
            <button 
              onClick={() => { onSelectPortal('track_goals'); onClose(); }}
              className="clay-btn p-2 text-center text-xs font-bold text-[#38261A] flex flex-col items-center gap-1"
            >
              <span>🎯</span>
              <span>Goals</span>
            </button>
            <button 
              onClick={() => { onSelectPortal('water_intake'); onClose(); }}
              className="clay-btn p-2 text-center text-xs font-bold text-[#38261A] flex flex-col items-center gap-1"
            >
              <span>💧</span>
              <span>Water</span>
            </button>
            <button 
              onClick={() => { onSelectPortal('exercise_log'); onClose(); }}
              className="clay-btn p-2 text-center text-xs font-bold text-[#38261A] flex flex-col items-center gap-1"
            >
              <span>🏃‍♀️</span>
              <span>Exercise</span>
            </button>
            <button 
              onClick={() => { onSelectPortal('reports'); onClose(); }}
              className="clay-btn p-2 text-center text-xs font-bold text-[#38261A] flex flex-col items-center gap-1"
            >
              <span>📊</span>
              <span>Reports</span>
            </button>
          </div>
        </div>

        {/* Search Results */}
        <div className="overflow-y-auto space-y-4 pr-1 flex-1">
          {/* Database Matches */}
          {filteredDatabase.length > 0 && (
            <div>
              <div className="text-[11px] font-bold text-[#7C6250] uppercase tracking-wider mb-2">Food Database Items</div>
              <div className="space-y-2">
                {filteredDatabase.map((item, idx) => (
                  <div key={idx} className="clay-recessed p-3 flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <span className="text-xl">{item.icon}</span>
                      <div>
                        <div className="text-xs font-bold text-[#38261A]">{item.name}</div>
                        <div className="text-[10px] text-[#7C6250]">{item.calories} kcal | P:{item.protein}g C:{item.carbs}g F:{item.fat}g</div>
                      </div>
                    </div>

                    <button 
                      onClick={() => handleAddPreset(item)}
                      className="clay-btn-green px-3 py-1 text-xs font-bold flex items-center space-x-1"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Add Meal</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Logged Meals */}
          {filteredMeals.length > 0 && (
            <div>
              <div className="text-[11px] font-bold text-[#7C6250] uppercase tracking-wider mb-2">Logged Meals</div>
              <div className="space-y-2">
                {filteredMeals.map((meal) => (
                  <div key={meal.id} className="clay-recessed p-3 flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <span className="text-xl">{meal.icon}</span>
                      <div>
                        <div className="text-xs font-bold text-[#38261A]">{meal.name}</div>
                        <div className="text-[10px] text-[#7C6250]">{meal.category} • {meal.calories} kcal</div>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold bg-[#FEECD0] text-[#A85122] px-2 py-0.5 rounded-md">
                      Logged
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Logged Exercises */}
          {filteredExercises.length > 0 && (
            <div>
              <div className="text-[11px] font-bold text-[#7C6250] uppercase tracking-wider mb-2">Logged Workouts</div>
              <div className="space-y-2">
                {filteredExercises.map((ex) => (
                  <div key={ex.id} className="clay-recessed p-3 flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <span className="text-xl">🔥</span>
                      <div>
                        <div className="text-xs font-bold text-[#38261A]">{ex.name}</div>
                        <div className="text-[10px] text-[#7C6250]">{ex.durationMin} min • {ex.caloriesBurned} kcal</div>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold bg-[#EBECCC] text-[#3B4E24] px-2 py-0.5 rounded-md">
                      {ex.category}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {query && filteredDatabase.length === 0 && filteredMeals.length === 0 && filteredExercises.length === 0 && (
            <div className="text-center py-8 text-xs text-[#7C6250]">
              No items found matching "{query}". Try searching "salad", "jog", or "protein".
            </div>
          )}
        </div>

      </div>
    </div>
  );
};
