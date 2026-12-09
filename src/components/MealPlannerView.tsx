import React, { useState, useEffect, useMemo } from 'react';
import { MealItem, UserGoal, CategoryType, Food } from '../types';
import { foodDatabaseSuggestions } from '../data';
import { apiFoodService } from '../services/apiFoodService';
import { 
  Plus, 
  Trash2, 
  ArrowLeft, 
  Search, 
  Utensils, 
  Clock, 
  Flame, 
  ChevronRight, 
  Check, 
  Pencil, 
  Scale, 
  Sparkles,
  Calculator
} from 'lucide-react';

interface MealPlannerProps {
  meals: MealItem[];
  goals: UserGoal;
  onBack: () => void;
  onAddMeal: (meal: Omit<MealItem, 'id'>, payload?: any) => void;
  onEditMeal?: (id: string, updates: any) => void;
  onDeleteMeal: (id: string) => void;
  foodSuggestions?: Food[];
}

type MealType = 'Breakfast' | 'Lunch' | 'Dinner' | 'Snack';

export const MealPlannerView: React.FC<MealPlannerProps> = ({
  meals,
  goals,
  onBack,
  onAddMeal,
  onEditMeal,
  onDeleteMeal,
  foodSuggestions = foodDatabaseSuggestions,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<CategoryType | 'all'>('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingMeal, setEditingMeal] = useState<MealItem | null>(null);

  // Food search and selection state
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [searchResults, setSearchResults] = useState<Food[]>(foodSuggestions);
  const [selectedFood, setSelectedFood] = useState<Food | null>(null);
  const [quantityGrams, setQuantityGrams] = useState<number>(150);
  const [selectedMealType, setSelectedMealType] = useState<MealType>('Lunch');
  const [modalTab, setModalTab] = useState<'catalog' | 'custom'>('catalog');

  // Custom meal entry state
  const [customName, setCustomName] = useState('');
  const [customCalories, setCustomCalories] = useState<number | ''>(350);
  const [customProtein, setCustomProtein] = useState<number | ''>(25);
  const [customCarbs, setCustomCarbs] = useState<number | ''>(30);
  const [customFat, setCustomFat] = useState<number | ''>(12);
  const [customPortion, setCustomPortion] = useState('150g');
  const [customIcon, setCustomIcon] = useState('🥗');

  // Edit modal state
  const [editQuantity, setEditQuantity] = useState<number>(100);
  const [editMealType, setEditMealType] = useState<MealType>('Lunch');

  // Search foods via API or fallback
  useEffect(() => {
    let isCurrent = true;
    const timer = setTimeout(async () => {
      try {
        const catArg = filterCategory === 'all' ? undefined : filterCategory;
        const results = await apiFoodService.searchFoods(searchTerm, catArg);
        if (isCurrent && results && results.length > 0) {
          setSearchResults(results);
          if (!selectedFood && results.length > 0) {
            setSelectedFood(results[0]);
          }
          return;
        }
      } catch (err) {
        console.warn('Food search failed, using fallback suggestions:', err);
      }

      if (isCurrent) {
        let filtered = foodSuggestions;
        if (searchTerm.trim()) {
          const q = searchTerm.toLowerCase();
          filtered = filtered.filter(f => f.name.toLowerCase().includes(q));
        }
        if (filterCategory !== 'all') {
          filtered = filtered.filter(f => f.category.toLowerCase() === filterCategory.toLowerCase());
        }
        setSearchResults(filtered);
        if (!selectedFood && filtered.length > 0) {
          setSelectedFood(filtered[0]);
        }
      }
    }, 200);

    return () => {
      isCurrent = false;
      clearTimeout(timer);
    };
  }, [searchTerm, filterCategory, foodSuggestions]);

  // Set default selected food when results load
  useEffect(() => {
    if (!selectedFood && searchResults.length > 0) {
      setSelectedFood(searchResults[0]);
    }
  }, [searchResults, selectedFood]);

  // Dynamic nutrition calculation based on quantity:
  // Base is per 100g. If food has 100 kcal / 100g and user enters 150g -> 150 kcal.
  const calculatedNutrition = useMemo(() => {
    if (!selectedFood) {
      return { calories: 0, protein: 0, carbs: 0, fat: 0 };
    }
    const ratio = Math.max(0, quantityGrams) / 100;
    return {
      calories: Math.round(selectedFood.calories * ratio),
      protein: Math.round(selectedFood.protein * ratio * 10) / 10,
      carbs: Math.round(selectedFood.carbs * ratio * 10) / 10,
      fat: Math.round(selectedFood.fat * ratio * 10) / 10,
    };
  }, [selectedFood, quantityGrams]);

  // Today's meal filtering
  const filteredMeals = useMemo(() => {
    if (selectedCategory === 'all') return meals;
    return meals.filter(m => m.category === selectedCategory);
  }, [meals, selectedCategory]);

  // Daily totals calculations
  const totalCalories = meals.reduce((sum, m) => sum + (m.calories || 0), 0);
  const remainingCalories = Math.max(0, goals.dailyCaloriesTarget - totalCalories);
  const totalProtein = Math.round(meals.reduce((sum, m) => sum + (m.protein || 0), 0) * 10) / 10;
  const totalCarbs = Math.round(meals.reduce((sum, m) => sum + (m.carbs || 0), 0) * 10) / 10;
  const totalFat = Math.round(meals.reduce((sum, m) => sum + (m.fat || 0), 0) * 10) / 10;

  const handleAddSelectedFood = () => {
    if (!selectedFood) return;

    const categoryKey = selectedMealType.toLowerCase() as CategoryType;
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const todayDate = new Date().toISOString().split('T')[0];

    onAddMeal(
      {
        name: selectedFood.name,
        category: categoryKey,
        calories: calculatedNutrition.calories,
        protein: calculatedNutrition.protein,
        carbs: calculatedNutrition.carbs,
        fat: calculatedNutrition.fat,
        portion: `${quantityGrams}g`,
        icon: selectedFood.icon || '🥗',
        time: nowTime,
        foodId: selectedFood.id,
      },
      {
        foodId: selectedFood.id,
        mealType: selectedMealType,
        quantity: quantityGrams,
        date: todayDate,
        time: nowTime,
      }
    );

    setShowAddModal(false);
  };

  const handleCreateCustomMeal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) return;

    const categoryKey = selectedMealType.toLowerCase() as CategoryType;
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const todayDate = new Date().toISOString().split('T')[0];

    onAddMeal(
      {
        name: customName.trim(),
        category: categoryKey,
        calories: Number(customCalories) || 0,
        protein: Number(customProtein) || 0,
        carbs: Number(customCarbs) || 0,
        fat: Number(customFat) || 0,
        portion: customPortion || '1 portion',
        icon: customIcon || '🥑',
        time: nowTime,
      },
      {
        mealType: selectedMealType,
        quantity: parseInt(customPortion.match(/\d+/)?.[0] || '100', 10),
        customName: customName.trim(),
        customCalories: Number(customCalories) || 0,
        customProtein: Number(customProtein) || 0,
        customCarbs: Number(customCarbs) || 0,
        customFat: Number(customFat) || 0,
        icon: customIcon,
        date: todayDate,
        time: nowTime,
      }
    );

    // reset
    setCustomName('');
    setShowAddModal(false);
  };

  // Open Edit Modal for a meal
  const handleOpenEdit = (meal: MealItem) => {
    setEditingMeal(meal);
    const parsedQty = parseInt(meal.portion?.match(/\d+/)?.[0] || '100', 10);
    setEditQuantity(parsedQty);

    const mealTypeFormatted = (meal.category.charAt(0).toUpperCase() + meal.category.slice(1)) as MealType;
    setEditMealType(mealTypeFormatted || 'Lunch');
  };

  // Recalculate nutrition when editing quantity
  const editCalculatedNutrition = useMemo(() => {
    if (!editingMeal) return { calories: 0, protein: 0, carbs: 0, fat: 0 };
    const currentQty = parseInt(editingMeal.portion?.match(/\d+/)?.[0] || '100', 10) || 100;
    const baseRatio = editQuantity / currentQty;

    return {
      calories: Math.round(editingMeal.calories * baseRatio),
      protein: Math.round(editingMeal.protein * baseRatio * 10) / 10,
      carbs: Math.round(editingMeal.carbs * baseRatio * 10) / 10,
      fat: Math.round(editingMeal.fat * baseRatio * 10) / 10,
    };
  }, [editingMeal, editQuantity]);

  const handleSaveEdit = () => {
    if (!editingMeal || !onEditMeal) return;

    onEditMeal(editingMeal.id, {
      quantity: editQuantity,
      mealType: editMealType,
      calories: editCalculatedNutrition.calories,
      protein: editCalculatedNutrition.protein,
      carbs: editCalculatedNutrition.carbs,
      fat: editCalculatedNutrition.fat,
      portion: `${editQuantity}g`,
    });

    setEditingMeal(null);
  };

  const categoryIcons: Record<CategoryType, string> = {
    breakfast: '🥣',
    lunch: '🥗',
    dinner: '🍗',
    snack: '🥤',
  };

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-8 py-4">
      {/* Sticky Back Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div className="flex items-center space-x-3">
          <button 
            onClick={onBack}
            className="clay-btn p-3 text-[#38261A] flex items-center justify-center hover:scale-105 transition-transform"
            title="Back to Portal Grid"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="text-2xl sm:text-3xl font-black text-[#38261A]">
                Meal Planner Portal
              </h2>
              <span className="clay-pill bg-[#EBECCC] px-2.5 py-0.5 text-xs font-bold text-[#4D6133]">
                🥣 Core Nutrition Planner
              </span>
            </div>
            <p className="text-xs text-[#6B5240] font-medium mt-0.5">
              Food search, dynamic quantity scaling, and today's nutritional intake
            </p>
          </div>
        </div>

        <button 
          onClick={() => {
            setShowAddModal(true);
            setModalTab('catalog');
          }}
          className="clay-btn-green px-5 py-2.5 flex items-center space-x-2 text-sm font-bold shadow-md hover:scale-105 transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>+ Add Food / Meal</span>
        </button>
      </div>

      {/* Daily Nutrition Totals Header (Real calculated data) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {/* Consumed & Target Calories Card */}
        <div className="clay-card-green p-5">
          <div className="flex justify-between items-center mb-1">
            <span className="text-xs font-bold text-[#3B4E24]">Consumed Calories</span>
            <span className="text-[11px] font-bold text-[#4D6133] bg-[#EBECCC] px-2 py-0.5 rounded-full">
              {remainingCalories} kcal left
            </span>
          </div>
          <div className="text-3xl font-black text-[#2A3B18]">
            {totalCalories} <span className="text-sm font-normal text-[#4D6133]">/ {goals.dailyCaloriesTarget} kcal</span>
          </div>
          <div className="clay-progress-track h-2.5 mt-3">
            <div 
              className="clay-progress-bar bg-[#83A358] h-full transition-all duration-300"
              style={{ width: `${Math.min(100, (totalCalories / (goals.dailyCaloriesTarget || 2100)) * 100)}%` }}
            />
          </div>
        </div>

        {/* Protein Intake Card */}
        <div className="clay-card p-5">
          <div className="text-xs font-bold text-[#6B5240] mb-1">Protein Intake</div>
          <div className="text-3xl font-black text-[#38261A]">
            {totalProtein}g <span className="text-sm font-normal text-[#7C6250]">/ {goals.proteinTarget}g target</span>
          </div>
          <div className="clay-progress-track h-2.5 mt-3">
            <div 
              className="clay-progress-bar bg-[#DCA278] h-full transition-all duration-300"
              style={{ width: `${Math.min(100, (totalProtein / (goals.proteinTarget || 120)) * 100)}%` }}
            />
          </div>
        </div>

        {/* Carbohydrates Card */}
        <div className="clay-card-pistachio p-5">
          <div className="text-xs font-bold text-[#4B5A33] mb-1">Carbohydrates</div>
          <div className="text-3xl font-black text-[#2D3A1F]">
            {totalCarbs}g <span className="text-sm font-normal text-[#586A40]">/ {goals.carbsTarget}g target</span>
          </div>
          <div className="clay-progress-track h-2.5 mt-3">
            <div 
              className="clay-progress-bar bg-[#98AB72] h-full transition-all duration-300"
              style={{ width: `${Math.min(100, (totalCarbs / (goals.carbsTarget || 220)) * 100)}%` }}
            />
          </div>
        </div>

        {/* Healthy Fats Card */}
        <div className="clay-card p-5">
          <div className="text-xs font-bold text-[#6B5240] mb-1">Healthy Fats</div>
          <div className="text-3xl font-black text-[#38261A]">
            {totalFat}g <span className="text-sm font-normal text-[#7C6250]">/ {goals.fatTarget}g target</span>
          </div>
          <div className="clay-progress-track h-2.5 mt-3">
            <div 
              className="clay-progress-bar bg-[#E2B18E] h-full transition-all duration-300"
              style={{ width: `${Math.min(100, (totalFat / (goals.fatTarget || 65)) * 100)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex items-center space-x-2 overflow-x-auto pb-3 mb-6 scrollbar-none">
        {(['all', 'breakfast', 'lunch', 'dinner', 'snack'] as const).map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-4 py-2 text-xs font-bold rounded-2xl capitalize transition-all ${
              selectedCategory === cat 
                ? 'clay-btn-terracotta text-[#FFF9E2]' 
                : 'clay-btn text-[#6B5240]'
            }`}
          >
            {cat === 'all' ? '🍽️ All Meals' : `${categoryIcons[cat]} ${cat}`}
          </button>
        ))}
      </div>

      {/* Today's Meal List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredMeals.length === 0 ? (
          <div className="col-span-2 clay-recessed p-12 text-center text-[#6B5240]">
            <div className="text-4xl mb-2">🥗</div>
            <h4 className="font-bold text-lg text-[#38261A]">No meals logged in this category yet</h4>
            <p className="text-xs text-[#7C6250] mt-1 mb-4">
              Select a food from the catalog and adjust portion grams to compute calories.
            </p>
            <button 
              onClick={() => {
                setShowAddModal(true);
                setModalTab('catalog');
              }}
              className="clay-btn-green px-5 py-2 text-xs font-bold"
            >
              + Add Meal
            </button>
          </div>
        ) : (
          filteredMeals.map((meal) => (
            <div 
              key={meal.id} 
              className="clay-card p-5 flex items-center justify-between group hover:border-2 border-[#DCA278]/30 transition-all"
            >
              <div className="flex items-center space-x-4">
                <div className="w-14 h-14 clay-icon-badge bg-[#EBECCC] flex items-center justify-center text-2xl flex-shrink-0">
                  {meal.icon}
                </div>
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-bold text-[#A85122] capitalize bg-[#FEECD0] px-2 py-0.5 rounded-md">
                      {meal.category}
                    </span>
                    <span className="text-[11px] text-[#7C6250] font-medium flex items-center space-x-1">
                      <Clock className="w-3 h-3" />
                      <span>{meal.time}</span>
                    </span>
                  </div>
                  <h4 className="text-base font-black text-[#38261A] mt-1">
                    {meal.name}
                  </h4>
                  <div className="text-xs text-[#6B5240] font-medium flex items-center space-x-3 mt-1">
                    <span className="font-semibold text-[#38261A]">{meal.portion}</span>
                    <span>•</span>
                    <span className="font-bold text-[#2A3B18]">{meal.calories} kcal</span>
                  </div>
                  {/* Macros breakdown */}
                  <div className="flex items-center space-x-2 mt-2 text-[10px] font-bold text-[#7C6250]">
                    <span className="bg-[#EFE8D3] px-2 py-0.5 rounded-full">P: {meal.protein}g</span>
                    <span className="bg-[#EFE8D3] px-2 py-0.5 rounded-full">C: {meal.carbs}g</span>
                    <span className="bg-[#EFE8D3] px-2 py-0.5 rounded-full">F: {meal.fat}g</span>
                  </div>
                </div>
              </div>

              {/* Action Buttons: Edit & Delete */}
              <div className="flex items-center space-x-2">
                <button 
                  onClick={() => handleOpenEdit(meal)}
                  className="clay-btn p-2 text-[#4D6133] hover:bg-[#EBECCC] transition-colors"
                  title="Edit Meal Quantity / Type"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button 
                  onClick={() => onDeleteMeal(meal.id)}
                  className="clay-btn p-2 text-[#A85122] hover:bg-[#FCE3D2] transition-colors opacity-80 hover:opacity-100"
                  title="Delete Meal Entry"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* ======================================================== */}
      {/* ADD MEAL MODAL WITH FOOD SEARCH & DYNAMIC CALCULATION */}
      {/* ======================================================== */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/45 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4">
          <div className="clay-card bg-[#F7F3E3] max-w-2xl w-full p-5 sm:p-7 max-h-[92vh] overflow-y-auto shadow-2xl">
            {/* Modal Header */}
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center space-x-3">
                <div className="w-11 h-11 clay-icon-badge bg-[#EBECCC] flex items-center justify-center text-2xl">
                  🥗
                </div>
                <div>
                  <h3 className="text-xl font-black text-[#38261A]">Log Meal to Daily Plan</h3>
                  <p className="text-xs text-[#6B5240] font-medium">Search food database or specify custom meal details</p>
                </div>
              </div>
              <button 
                onClick={() => setShowAddModal(false)}
                className="clay-btn w-8 h-8 flex items-center justify-center text-xs font-bold text-[#38261A]"
              >
                ✕
              </button>
            </div>

            {/* Modal Tabs */}
            <div className="flex space-x-2 mb-5">
              <button
                onClick={() => setModalTab('catalog')}
                className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all ${
                  modalTab === 'catalog'
                    ? 'clay-btn-green text-[#2A3B18]'
                    : 'clay-btn text-[#6B5240]'
                }`}
              >
                🔍 Search Food Catalog & Scaler
              </button>
              <button
                onClick={() => setModalTab('custom')}
                className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all ${
                  modalTab === 'custom'
                    ? 'clay-btn-terracotta text-[#FFF9E2]'
                    : 'clay-btn text-[#6B5240]'
                }`}
              >
                ✍️ Custom Meal Entry
              </button>
            </div>

            {modalTab === 'catalog' ? (
              <div className="space-y-5">
                {/* Meal Type Selection */}
                <div>
                  <label className="text-xs font-bold text-[#6B5240] block mb-2">Select Meal Category:</label>
                  <div className="grid grid-cols-4 gap-2">
                    {(['Breakfast', 'Lunch', 'Dinner', 'Snack'] as const).map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setSelectedMealType(type)}
                        className={`py-2 px-1 text-xs font-bold rounded-xl text-center transition-all ${
                          selectedMealType === type
                            ? 'clay-btn-terracotta text-[#FFF9E2]'
                            : 'clay-btn text-[#6B5240]'
                        }`}
                      >
                        {type === 'Breakfast' && '🥣 '}
                        {type === 'Lunch' && '🥗 '}
                        {type === 'Dinner' && '🍗 '}
                        {type === 'Snack' && '🥤 '}
                        {type}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Food Search Input */}
                <div>
                  <label className="text-xs font-bold text-[#6B5240] block mb-1">Search Food Database:</label>
                  <div className="relative">
                    <Search className="w-4 h-4 text-[#6B5240] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input 
                      type="text"
                      placeholder="Search oatmeal, chicken breast, salmon, avocado, quinoa..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full clay-recessed pl-10 pr-4 py-2.5 text-sm font-medium text-[#38261A] outline-none"
                    />
                  </div>
                </div>

                {/* Food Category Quick Filter Chips */}
                <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 scrollbar-none">
                  {['all', 'Breakfast', 'Lunch', 'Dinner', 'Snack', 'Protein', 'Carbs'].map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setFilterCategory(cat.toLowerCase())}
                      className={`px-3 py-1 text-[11px] font-bold rounded-lg capitalize whitespace-nowrap ${
                        filterCategory === cat.toLowerCase()
                          ? 'bg-[#38261A] text-[#FFF9E2]'
                          : 'bg-[#EBECCC]/70 text-[#4D6133] hover:bg-[#EBECCC]'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                {/* Food Suggestions / Search Results List */}
                <div className="clay-recessed p-2 max-h-48 overflow-y-auto space-y-1.5">
                  {searchResults.length === 0 ? (
                    <div className="p-4 text-center text-xs text-[#6B5240]">
                      No matching foods found. Try another query or use Custom Meal entry.
                    </div>
                  ) : (
                    searchResults.map((food) => {
                      const isSelected = selectedFood?.id === food.id;
                      return (
                        <div
                          key={food.id}
                          onClick={() => setSelectedFood(food)}
                          className={`p-2.5 rounded-xl cursor-pointer flex items-center justify-between transition-all ${
                            isSelected
                              ? 'clay-card-green border-2 border-[#81A056]'
                              : 'hover:bg-[#EBECCC]/50 text-[#38261A]'
                          }`}
                        >
                          <div className="flex items-center space-x-3">
                            <span className="text-xl">{food.icon || '🥑'}</span>
                            <div>
                              <div className="text-xs font-black text-[#38261A] flex items-center space-x-1.5">
                                <span>{food.name}</span>
                                <span className="text-[10px] text-[#A85122] bg-[#FEECD0] px-1.5 py-0.2 rounded capitalize">
                                  {food.category}
                                </span>
                              </div>
                              <div className="text-[11px] text-[#6B5240] mt-0.5">
                                Base: <span className="font-bold text-[#2A3B18]">{food.calories} kcal</span> per 100g 
                                • P: {food.protein}g • C: {food.carbs}g • F: {food.fat}g
                              </div>
                            </div>
                          </div>

                          {isSelected && (
                            <div className="w-6 h-6 rounded-full bg-[#81A056] text-white flex items-center justify-center text-xs font-black">
                              ✓
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Selected Food & Quantity Scaler */}
                {selectedFood && (
                  <div className="clay-card-pistachio p-4 rounded-2xl border border-[#98AB72]/40">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center space-x-2">
                        <Scale className="w-4 h-4 text-[#3B4E24]" />
                        <span className="text-xs font-black text-[#2A3B18]">
                          Adjust Quantity & Nutrition Calculation
                        </span>
                      </div>
                      <span className="text-[11px] font-bold text-[#4D6133]">
                        {selectedFood.name}
                      </span>
                    </div>

                    {/* Grams Input & Quick Buttons */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center mb-3">
                      <div>
                        <label className="text-[11px] font-bold text-[#4D6133] block mb-1">
                          Enter Quantity (grams):
                        </label>
                        <div className="flex items-center space-x-2">
                          <input 
                            type="number"
                            min="1"
                            max="2500"
                            step="5"
                            value={quantityGrams}
                            onChange={(e) => setQuantityGrams(Math.max(1, Number(e.target.value)))}
                            className="w-full clay-recessed px-3 py-2 text-sm font-black text-[#2A3B18] outline-none"
                          />
                          <span className="text-xs font-bold text-[#4D6133]">grams</span>
                        </div>
                      </div>

                      {/* Quick Grams Buttons */}
                      <div>
                        <label className="text-[11px] font-bold text-[#4D6133] block mb-1">
                          Quick Presets:
                        </label>
                        <div className="flex items-center space-x-1.5">
                          {[50, 100, 150, 200, 250].map((preset) => (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => setQuantityGrams(preset)}
                              className={`px-2 py-1 text-xs font-bold rounded-lg transition-all ${
                                quantityGrams === preset
                                  ? 'bg-[#38261A] text-[#FFF9E2]'
                                  : 'clay-btn text-[#4D6133]'
                              }`}
                            >
                              {preset}g
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Live Calculated Nutrition Totals */}
                    <div className="clay-recessed p-3 rounded-xl bg-[#F7F3E3]">
                      <div className="flex items-center space-x-1.5 text-xs font-black text-[#2A3B18] mb-2">
                        <Calculator className="w-3.5 h-3.5 text-[#81A056]" />
                        <span>Calculated at {quantityGrams}g portion:</span>
                      </div>
                      <div className="grid grid-cols-4 gap-2 text-center">
                        <div className="clay-card-green py-2 px-1 rounded-xl">
                          <div className="text-[10px] text-[#4D6133] font-semibold">Calories</div>
                          <div className="text-base font-black text-[#2A3B18]">{calculatedNutrition.calories}</div>
                          <div className="text-[9px] text-[#4D6133]">kcal</div>
                        </div>
                        <div className="clay-card py-2 px-1 rounded-xl">
                          <div className="text-[10px] text-[#6B5240] font-semibold">Protein</div>
                          <div className="text-base font-black text-[#38261A]">{calculatedNutrition.protein}g</div>
                        </div>
                        <div className="clay-card py-2 px-1 rounded-xl">
                          <div className="text-[10px] text-[#6B5240] font-semibold">Carbs</div>
                          <div className="text-base font-black text-[#38261A]">{calculatedNutrition.carbs}g</div>
                        </div>
                        <div className="clay-card py-2 px-1 rounded-xl">
                          <div className="text-[10px] text-[#6B5240] font-semibold">Fat</div>
                          <div className="text-base font-black text-[#38261A]">{calculatedNutrition.fat}g</div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Submit Action */}
                <div className="flex justify-end space-x-3 pt-2">
                  <button 
                    type="button" 
                    onClick={() => setShowAddModal(false)}
                    className="clay-btn px-4 py-2 text-xs font-bold text-[#6B5240]"
                  >
                    Cancel
                  </button>
                  <button 
                    type="button"
                    onClick={handleAddSelectedFood}
                    disabled={!selectedFood}
                    className="clay-btn-green px-6 py-2.5 text-xs font-black text-[#2A3B18] shadow-md hover:scale-105 transition-all disabled:opacity-50"
                  >
                    + Add to {selectedMealType} ({calculatedNutrition.calories} kcal)
                  </button>
                </div>
              </div>
            ) : (
              /* Custom Meal Form */
              <form onSubmit={handleCreateCustomMeal} className="space-y-4">
                <div>
                  <label className="text-xs font-bold text-[#6B5240] block mb-1">Meal / Food Name</label>
                  <input 
                    type="text" 
                    required
                    placeholder="e.g. Avocado Toast with Poached Egg"
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    className="w-full clay-recessed px-4 py-2 text-sm font-medium text-[#38261A] outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-[#6B5240] block mb-1">Meal Category</label>
                    <select 
                      value={selectedMealType}
                      onChange={(e) => setSelectedMealType(e.target.value as MealType)}
                      className="w-full clay-recessed px-3 py-2 text-sm font-medium text-[#38261A] outline-none"
                    >
                      <option value="Breakfast">Breakfast</option>
                      <option value="Lunch">Lunch</option>
                      <option value="Dinner">Dinner</option>
                      <option value="Snack">Snack</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-[#6B5240] block mb-1">Portion Size</label>
                    <input 
                      type="text" 
                      value={customPortion}
                      onChange={(e) => setCustomPortion(e.target.value)}
                      placeholder="e.g. 150g"
                      className="w-full clay-recessed px-3 py-2 text-sm font-medium text-[#38261A] outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="text-xs font-bold text-[#6B5240] block mb-1">Calories (kcal)</label>
                    <input 
                      type="number" 
                      required
                      min="0"
                      value={customCalories}
                      onChange={(e) => setCustomCalories(Number(e.target.value))}
                      className="w-full clay-recessed px-3 py-2 text-sm font-medium text-[#38261A] outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-[#6B5240] block mb-1">Protein (g)</label>
                    <input 
                      type="number" 
                      min="0"
                      step="0.1"
                      value={customProtein}
                      onChange={(e) => setCustomProtein(Number(e.target.value))}
                      className="w-full clay-recessed px-3 py-2 text-sm font-medium text-[#38261A] outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-[#6B5240] block mb-1">Carbs (g)</label>
                    <input 
                      type="number" 
                      min="0"
                      step="0.1"
                      value={customCarbs}
                      onChange={(e) => setCustomCarbs(Number(e.target.value))}
                      className="w-full clay-recessed px-3 py-2 text-sm font-medium text-[#38261A] outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-[#6B5240] block mb-1">Fat (g)</label>
                    <input 
                      type="number" 
                      min="0"
                      step="0.1"
                      value={customFat}
                      onChange={(e) => setCustomFat(Number(e.target.value))}
                      className="w-full clay-recessed px-3 py-2 text-sm font-medium text-[#38261A] outline-none"
                    />
                  </div>
                </div>

                <div className="flex justify-end space-x-3 pt-4">
                  <button 
                    type="button" 
                    onClick={() => setShowAddModal(false)}
                    className="clay-btn px-4 py-2 text-xs font-bold"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit" 
                    className="clay-btn-terracotta px-5 py-2 text-xs font-bold"
                  >
                    Save Custom Meal
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* EDIT MEAL MODAL WITH REAL-TIME QUANTITY RECALCULATION */}
      {/* ======================================================== */}
      {editingMeal && (
        <div className="fixed inset-0 bg-black/45 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4">
          <div className="clay-card bg-[#F7F3E3] max-w-lg w-full p-6 sm:p-7 shadow-2xl">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 clay-icon-badge bg-[#EBECCC] flex items-center justify-center text-xl">
                  {editingMeal.icon}
                </div>
                <div>
                  <h3 className="text-lg font-black text-[#38261A]">Edit Meal: {editingMeal.name}</h3>
                  <p className="text-xs text-[#6B5240]">Modify meal portion quantity and meal category</p>
                </div>
              </div>
              <button 
                onClick={() => setEditingMeal(null)}
                className="clay-btn w-8 h-8 flex items-center justify-center text-xs font-bold text-[#38261A]"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4">
              {/* Meal Type Selection */}
              <div>
                <label className="text-xs font-bold text-[#6B5240] block mb-1">Meal Type</label>
                <div className="grid grid-cols-4 gap-2">
                  {(['Breakfast', 'Lunch', 'Dinner', 'Snack'] as const).map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setEditMealType(type)}
                      className={`py-2 text-xs font-bold rounded-xl text-center transition-all ${
                        editMealType === type
                          ? 'clay-btn-terracotta text-[#FFF9E2]'
                          : 'clay-btn text-[#6B5240]'
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              {/* Quantity Slider / Input */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-xs font-bold text-[#6B5240]">Quantity (grams)</label>
                  <span className="text-xs font-black text-[#2A3B18]">{editQuantity}g</span>
                </div>
                <div className="flex items-center space-x-3">
                  <input 
                    type="range"
                    min="25"
                    max="600"
                    step="5"
                    value={editQuantity}
                    onChange={(e) => setEditQuantity(Number(e.target.value))}
                    className="w-full accent-[#81A056]"
                  />
                  <input 
                    type="number"
                    min="1"
                    max="2000"
                    value={editQuantity}
                    onChange={(e) => setEditQuantity(Math.max(1, Number(e.target.value)))}
                    className="w-20 clay-recessed px-2 py-1 text-xs font-bold text-center text-[#38261A]"
                  />
                </div>
              </div>

              {/* Live recalculated nutrition box */}
              <div className="clay-recessed p-3 rounded-xl">
                <div className="text-[11px] font-bold text-[#4D6133] mb-2 flex items-center space-x-1">
                  <Calculator className="w-3.5 h-3.5" />
                  <span>Recalculated Nutrition for {editQuantity}g:</span>
                </div>
                <div className="grid grid-cols-4 gap-2 text-center">
                  <div className="clay-card-green p-2">
                    <div className="text-[10px] text-[#4D6133]">Calories</div>
                    <div className="text-sm font-black text-[#2A3B18]">{editCalculatedNutrition.calories}</div>
                    <div className="text-[9px] text-[#4D6133]">kcal</div>
                  </div>
                  <div className="clay-card p-2">
                    <div className="text-[10px] text-[#6B5240]">Protein</div>
                    <div className="text-sm font-black text-[#38261A]">{editCalculatedNutrition.protein}g</div>
                  </div>
                  <div className="clay-card p-2">
                    <div className="text-[10px] text-[#6B5240]">Carbs</div>
                    <div className="text-sm font-black text-[#38261A]">{editCalculatedNutrition.carbs}g</div>
                  </div>
                  <div className="clay-card p-2">
                    <div className="text-[10px] text-[#6B5240]">Fat</div>
                    <div className="text-sm font-black text-[#38261A]">{editCalculatedNutrition.fat}g</div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end space-x-3 pt-3">
                <button 
                  type="button"
                  onClick={() => setEditingMeal(null)}
                  className="clay-btn px-4 py-2 text-xs font-bold text-[#6B5240]"
                >
                  Cancel
                </button>
                <button 
                  type="button"
                  onClick={handleSaveEdit}
                  className="clay-btn-green px-5 py-2 text-xs font-bold text-[#2A3B18]"
                >
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
