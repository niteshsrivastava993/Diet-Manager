import React, { useState, useEffect } from 'react';
import { 
  MealItem, 
  WaterLog, 
  ExerciseItem, 
  PortalType 
} from './types';
import { DietManagerProvider, useDietManager } from './context/DietManagerContext';
import { Header } from './components/Header';
import { PortalGrid } from './components/PortalGrid';
import { MealPlannerView } from './components/MealPlannerView';
import { TrackGoalsView } from './components/TrackGoalsView';
import { WaterIntakeView } from './components/WaterIntakeView';
import { ExerciseLogView } from './components/ExerciseLogView';
import { ReportsView } from './components/ReportsView';
import { SearchModal } from './components/SearchModal';
import { ProfileModal } from './components/ProfileModal';
import { AuthModal } from './components/AuthModal';
import { EntryPage } from './components/EntryPage';
import { AuthPage } from './components/AuthPage';

type AppView = 'welcome' | 'auth' | 'app';

function getInitialViewAndPortal(): { view: AppView; portal: PortalType } {
  if (typeof window === 'undefined') {
    return { view: 'welcome', portal: 'portal_grid' };
  }
  const path = window.location.pathname.toLowerCase();
  const sessionEntered = sessionStorage.getItem('diet_manager_session_entered') === 'true';

  // If new application open or explicit welcome, ALWAYS start at welcome
  if (!sessionEntered || path === '/' || path === '/welcome') {
    return { view: 'welcome', portal: 'portal_grid' };
  }

  if (path === '/auth' || path === '/login' || path === '/register') {
    return { view: 'auth', portal: 'portal_grid' };
  }

  let portal: PortalType = 'portal_grid';
  if (path.includes('meal')) portal = 'meal_planner';
  else if (path.includes('goal')) portal = 'track_goals';
  else if (path.includes('water')) portal = 'water_intake';
  else if (path.includes('exercise')) portal = 'exercise_log';
  else if (path.includes('report')) portal = 'reports';

  return { view: 'app', portal };
}

function DietManagerDashboard() {
  const {
    profile,
    goals,
    meals,
    waterLogs,
    waterHistory,
    exercises,
    exerciseHistory,
    weeklyReports,
    weightHistory,
    foodDatabase,
    authUser,
    isAuthenticated,
    isAuthLoading,
    addMeal,
    editMeal,
    deleteMeal,
    addWater,
    quickAddWater,
    deleteWater,
    addExercise,
    editExercise,
    deleteExercise,
    updateProfile,
    updateGoals,
    logWeight,
    editWeight,
    deleteWeight,
  } = useDietManager();

  const [appView, setAppView] = useState<AppView>(() => getInitialViewAndPortal().view);
  const [activePortal, setActivePortal] = useState<PortalType>(() => getInitialViewAndPortal().portal);
  const [showBrowserFrame, setShowBrowserFrame] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);

  // URL synchronization
  const updateUrl = (view: AppView, portal: PortalType) => {
    if (typeof window === 'undefined') return;
    let targetPath = '/welcome';
    if (view === 'welcome') {
      targetPath = '/welcome';
    } else if (view === 'auth') {
      targetPath = '/auth';
    } else {
      switch (portal) {
        case 'meal_planner':
          targetPath = '/meals';
          break;
        case 'track_goals':
          targetPath = '/goals';
          break;
        case 'water_intake':
          targetPath = '/water';
          break;
        case 'exercise_log':
          targetPath = '/exercise';
          break;
        case 'reports':
          targetPath = '/reports';
          break;
        default:
          targetPath = '/dashboard';
          break;
      }
    }

    if (window.location.pathname !== targetPath) {
      window.history.pushState({ view, portal }, '', targetPath);
    }
  };

  useEffect(() => {
    updateUrl(appView, activePortal);
  }, [appView, activePortal]);

  // Handle browser back/forward buttons
  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname.toLowerCase();
      const sessionEntered = sessionStorage.getItem('diet_manager_session_entered') === 'true';

      if (path === '/' || path === '/welcome') {
        setAppView('welcome');
      } else if (path === '/auth' || path === '/login' || path === '/register') {
        setAppView('auth');
      } else {
        // Protected routes
        if (!isAuthenticated && !sessionEntered) {
          setAppView('welcome');
          window.history.replaceState(null, '', '/welcome');
        } else {
          setAppView('app');
          if (path.includes('meal')) setActivePortal('meal_planner');
          else if (path.includes('goal')) setActivePortal('track_goals');
          else if (path.includes('water')) setActivePortal('water_intake');
          else if (path.includes('exercise')) setActivePortal('exercise_log');
          else if (path.includes('report')) setActivePortal('reports');
          else setActivePortal('portal_grid');
        }
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [isAuthenticated]);

  // Protected route enforcement
  useEffect(() => {
    if (!isAuthLoading && appView === 'app' && !isAuthenticated) {
      sessionStorage.removeItem('diet_manager_session_entered');
      setAppView('welcome');
      window.history.replaceState(null, '', '/welcome');
    }
  }, [isAuthLoading, appView, isAuthenticated]);

  // Keyboard shortcut listener (Cmd+K / Ctrl+K) for search modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsSearchOpen(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleGetStarted = () => {
    if (isAuthenticated) {
      sessionStorage.setItem('diet_manager_session_entered', 'true');
      setAppView('app');
    } else {
      setAppView('auth');
    }
  };

  const handleAuthSuccess = () => {
    sessionStorage.setItem('diet_manager_session_entered', 'true');
    setAppView('app');
  };

  const handleLogoutSuccess = () => {
    sessionStorage.removeItem('diet_manager_session_entered');
    setAppView('welcome');
    window.history.replaceState(null, '', '/welcome');
  };

  // Handlers for Meals - through service layer
  const handleAddMeal = (newMeal: Omit<MealItem, 'id'>, payload?: any) => {
    addMeal(newMeal, payload);
  };

  const handleEditMeal = (id: string, updates: any) => {
    editMeal(id, updates);
  };

  const handleDeleteMeal = (id: string) => {
    deleteMeal(id);
  };

  // Handlers for Water - through service layer
  const handleAddWater = (newWater: Omit<WaterLog, 'id'>) => {
    addWater(newWater);
  };

  const handleDeleteWater = (id: string) => {
    deleteWater(id);
  };

  // Handlers for Exercise - through service layer
  const handleAddExercise = (newEx: Omit<ExerciseItem, 'id'>) => {
    return addExercise(newEx);
  };

  const handleEditExercise = (id: string, updates: any) => {
    return editExercise(id, updates);
  };

  const handleDeleteExercise = (id: string) => {
    return deleteExercise(id);
  };

  // Handlers for Profile & Goals update - through service layer
  const handleUpdateProfile = (updated: Parameters<typeof updateProfile>[0]) => {
    updateProfile(updated);
  };

  const handleUpdateGoals = (updated: Parameters<typeof updateGoals>[0]) => {
    updateGoals(updated);
  };

  const totalCaloriesConsumed = meals.reduce((s, m) => s + m.calories, 0);

  // Dedicated Entry / Welcome View
  if (appView === 'welcome') {
    return (
      <EntryPage
        onGetStarted={handleGetStarted}
        onOpenLogin={() => setAppView('auth')}
      />
    );
  }

  // Dedicated Login / Registration View
  if (appView === 'auth') {
    return (
      <AuthPage
        onSuccess={handleAuthSuccess}
        onBackToWelcome={() => setAppView('welcome')}
      />
    );
  }

  // Loading state when restoring session
  if (appView === 'app' && isAuthLoading) {
    return (
      <div className="min-h-screen bg-[#F7F3E3] flex flex-col items-center justify-center p-6 text-[#38261A]">
        <div className="clay-card bg-[#F7F3E3] border border-[#E4DBC3] p-8 rounded-3xl flex flex-col items-center space-y-4 shadow-lg">
          <div className="w-14 h-14 clay-card-terracotta flex items-center justify-center text-3xl animate-bounce">
            🥑
          </div>
          <p className="text-sm font-bold text-[#6B5240]">Loading Diet Manager...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F3E3] text-[#38261A] p-2 sm:p-6 lg:p-8 selection:bg-[#DCA278] selection:text-[#FFF9E2]">
      
      {/* Container simulating Desktop Window / Clean Shell */}
      <div className={`mx-auto max-w-7xl transition-all ${showBrowserFrame ? 'clay-card bg-[#F7F3E3] border border-[#E4DBC3] overflow-hidden' : ''}`}>
        
        {/* Header Navigation */}
        <Header 
          profile={profile}
          goals={goals}
          activePortal={activePortal}
          onSelectPortal={(portal) => setActivePortal(portal)}
          onOpenSearch={() => setIsSearchOpen(true)}
          onOpenProfile={() => setIsProfileOpen(true)}
          showBrowserFrame={showBrowserFrame}
          onToggleBrowserFrame={() => setShowBrowserFrame(!showBrowserFrame)}
          searchQuery={searchQuery}
          onSearchChange={(q) => {
            setSearchQuery(q);
            if (q.trim()) setIsSearchOpen(true);
          }}
          isAuthenticated={isAuthenticated}
          onOpenAuth={() => setAppView('auth')}
        />

        {/* Unauthenticated subtle Clay Banner */}
        {!isAuthenticated && !isAuthLoading && (
          <div className="mx-4 sm:mx-8 mb-4 clay-card bg-[#FEECD0] border border-[#DCA278] p-3 sm:p-4 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-3 shadow-sm">
            <div className="flex items-center space-x-3 text-center sm:text-left">
              <div className="w-10 h-10 clay-card-terracotta flex items-center justify-center text-xl shrink-0">
                🥑
              </div>
              <div>
                <h4 className="text-xs sm:text-sm font-black text-[#38261A]">
                  Welcome to Diet Manager (Offline & Cloud Ready)
                </h4>
                <p className="text-[11px] text-[#6B5240] font-medium">
                  Sign in or create an account to store real biometrics, calculate Mifflin-St Jeor calorie targets, and track progress.
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-2 shrink-0">
              <button
                onClick={() => setIsAuthOpen(true)}
                className="clay-btn-terracotta px-4 py-2 text-xs font-bold text-[#38261A] cursor-pointer"
              >
                Sign In / Register
              </button>
            </div>
          </div>
        )}

        {/* View Router */}
        <main className="pb-8">
          {activePortal === 'portal_grid' && (
            <PortalGrid 
              meals={meals}
              goals={goals}
              waterLogs={waterLogs}
              exercises={exercises}
              onSelectPortal={(portal) => setActivePortal(portal)}
              onQuickAddWater={(ml) => handleAddWater({
                amountMl: ml,
                beverage: 'water',
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
              })}
            />
          )}

          {activePortal === 'meal_planner' && (
            <MealPlannerView 
              meals={meals}
              goals={goals}
              onBack={() => setActivePortal('portal_grid')}
              onAddMeal={handleAddMeal}
              onEditMeal={handleEditMeal}
              onDeleteMeal={handleDeleteMeal}
              foodSuggestions={foodDatabase}
            />
          )}

          {activePortal === 'track_goals' && (
            <TrackGoalsView 
              goals={goals}
              onBack={() => setActivePortal('portal_grid')}
              onUpdateGoals={handleUpdateGoals}
              weightHistory={weightHistory}
              onAddWeight={(wt, date, notes) => logWeight(wt, date, notes)}
              onEditWeight={(id, updates) => editWeight(id, updates)}
              onDeleteWeight={(id) => deleteWeight(id)}
            />
          )}

          {activePortal === 'water_intake' && (
            <WaterIntakeView 
              waterLogs={waterLogs}
              goals={goals}
              waterHistory={waterHistory}
              onBack={() => setActivePortal('portal_grid')}
              onAddWater={handleAddWater}
              onDeleteWater={handleDeleteWater}
            />
          )}

          {activePortal === 'exercise_log' && (
            <ExerciseLogView 
              exercises={exercises}
              exerciseHistory={exerciseHistory}
              goals={goals}
              totalCaloriesConsumed={totalCaloriesConsumed}
              onBack={() => setActivePortal('portal_grid')}
              onAddExercise={handleAddExercise}
              onEditExercise={handleEditExercise}
              onDeleteExercise={handleDeleteExercise}
            />
          )}

          {activePortal === 'reports' && (
            <ReportsView 
              goals={goals}
              meals={meals}
              waterLogs={waterLogs}
              exercises={exercises}
              weeklyReports={weeklyReports}
              onBack={() => setActivePortal('portal_grid')}
            />
          )}
        </main>

        {/* Tactile Clay Footer */}
        <footer className="w-full border-t border-[#E8DFC5] py-4 px-6 text-center text-xs text-[#7C6250] flex flex-col sm:flex-row items-center justify-between gap-2 bg-[#EFE8D3]/50">
          <div className="flex items-center space-x-2">
            <span className="clay-pill bg-[#FEECD0] px-2.5 py-0.5 font-bold text-[#8C461E]">Diet Manager 3D</span>
            <span>• Tactile Claymorphism Navigation System</span>
          </div>
          <div className="flex items-center space-x-4">
            <span className="hover:underline cursor-pointer" onClick={() => setActivePortal('portal_grid')}>Portals</span>
            <span className="hover:underline cursor-pointer" onClick={() => setIsProfileOpen(true)}>Profile</span>
            <span className="hover:underline cursor-pointer" onClick={() => setIsSearchOpen(true)}>⌘K Search</span>
          </div>
        </footer>

      </div>

      {/* Modals */}
      <SearchModal 
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        query={searchQuery}
        onQueryChange={setSearchQuery}
        meals={meals}
        exercises={exercises}
        onSelectPortal={(portal) => setActivePortal(portal)}
        onAddMeal={handleAddMeal}
        foodSuggestions={foodDatabase}
      />

      <ProfileModal 
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        profile={profile}
        goals={goals}
        onUpdateProfile={handleUpdateProfile}
        onUpdateGoals={handleUpdateGoals}
        onLogoutSuccess={handleLogoutSuccess}
      />

      <AuthModal 
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
      />

    </div>
  );
}

export default function App() {
  return (
    <DietManagerProvider>
      <DietManagerDashboard />
    </DietManagerProvider>
  );
}

