import React, { useState } from 'react';
import { Search, User, Flame, Calendar, Sparkles, Monitor, Smartphone, Check } from 'lucide-react';
import { UserProfile, UserGoal } from '../types';

interface HeaderProps {
  profile: UserProfile;
  goals: UserGoal;
  activePortal: string;
  onSelectPortal: (portal: any) => void;
  onOpenSearch: () => void;
  onOpenProfile: () => void;
  showBrowserFrame: boolean;
  onToggleBrowserFrame: () => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  isAuthenticated?: boolean;
  onOpenAuth?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  profile,
  goals,
  activePortal,
  onSelectPortal,
  onOpenSearch,
  onOpenProfile,
  showBrowserFrame,
  onToggleBrowserFrame,
  searchQuery,
  onSearchChange,
  isAuthenticated = false,
  onOpenAuth,
}) => {
  const [selectedDate, setSelectedDate] = useState("Today, Aug 10");

  return (
    <header className="w-full mb-6">
      {/* Optional Browser Window Top Frame */}
      {showBrowserFrame && (
        <div className="w-full bg-[#E8DFC5] rounded-t-2xl border-b border-[#D8CEB0] px-4 py-2.5 flex items-center justify-between text-xs text-[#5C4636] font-medium shadow-inner">
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 rounded-full bg-[#E57373] shadow-[inset_1px_1px_2px_rgba(255,255,255,0.6)]"></div>
            <div className="w-3 h-3 rounded-full bg-[#FFB74D] shadow-[inset_1px_1px_2px_rgba(255,255,255,0.6)]"></div>
            <div className="w-3 h-3 rounded-full bg-[#81C784] shadow-[inset_1px_1px_2px_rgba(255,255,255,0.6)]"></div>
          </div>
          <div className="flex-1 max-w-xl mx-4">
            <div className="clay-recessed px-4 py-1 flex items-center justify-center space-x-2 text-[#6C5342]">
              <span className="opacity-60 text-[11px]">🔒 https://</span>
              <span className="font-semibold text-[11px] text-[#3D2B1F]">dietmanager.app</span>
              <span className="opacity-60 text-[11px]">/sculpt/portals</span>
            </div>
          </div>
          <div className="flex items-center space-x-3 text-[11px]">
            <span className="bg-[#DDD3B8] px-2.5 py-0.5 rounded-full text-[#4A3728] font-semibold">Desktop App</span>
            <button 
              onClick={onToggleBrowserFrame}
              className="hover:underline text-[#7A604F]"
              title="Hide browser frame"
            >
              Minimize
            </button>
          </div>
        </div>
      )}

      {/* Main Navbar Header */}
      <div className={`w-full px-4 sm:px-8 py-4 flex flex-col md:flex-row items-center justify-between gap-4 ${showBrowserFrame ? 'bg-[#F7F3E3] rounded-b-2xl shadow-sm' : ''}`}>
        
        {/* Brand Logo & Back to Grid */}
        <div className="flex items-center space-x-4 w-full md:w-auto justify-between md:justify-start">
          <div 
            onClick={() => onSelectPortal('portal_grid')}
            className="flex items-center space-x-3 cursor-pointer group"
          >
            <div className="w-12 h-12 clay-card-terracotta flex items-center justify-center text-2xl transform group-hover:rotate-6 transition-transform">
              🥑
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="text-xl font-black text-[#38261A] tracking-tight">
                  Diet Manager
                </h1>
                <span className="clay-pill bg-[#EBECCC] px-2.5 py-0.5 text-[10px] font-bold text-[#4A5B2E] uppercase tracking-wider">
                  Claymorphism
                </span>
              </div>
              <p className="text-xs text-[#6B5240] font-medium">Tactile Sculptural Health</p>
            </div>
          </div>

          {/* Mobile frame toggle button */}
          <button 
            onClick={onToggleBrowserFrame}
            className="md:hidden clay-btn px-2.5 py-1 text-xs text-[#5C4130] flex items-center space-x-1"
          >
            <Monitor className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Recessed Search Bar */}
        <div className="w-full md:w-80 lg:w-96 relative">
          <div className="clay-recessed flex items-center px-4 py-2.5 space-x-3">
            <Search className="w-4 h-4 text-[#8C705C]" />
            <input 
              type="text"
              placeholder="Search meals, exercises, goals..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              onFocus={onOpenSearch}
              className="w-full bg-transparent border-none outline-none text-sm font-medium text-[#38261A] placeholder-[#9C826E]"
            />
            {searchQuery && (
              <button 
                onClick={() => onSearchChange('')}
                className="text-xs text-[#8C705C] hover:text-[#38261A] bg-[#DDD3B8] rounded-full w-5 h-5 flex items-center justify-center"
              >
                ✕
              </button>
            )}
            <kbd className="hidden sm:inline-block text-[10px] font-bold bg-[#E4D8BD] text-[#6B5240] px-2 py-0.5 rounded-md shadow-inner">
              ⌘K
            </kbd>
          </div>
        </div>

        {/* Right Section: Date & User Profile */}
        <div className="flex items-center space-x-3.5 w-full md:w-auto justify-end">
          
          {/* Frame Toggle for Desktop */}
          <button
            onClick={onToggleBrowserFrame}
            className="hidden md:flex clay-btn px-3 py-2 text-xs text-[#4A3525] items-center space-x-1.5"
            title="Toggle simulated browser window frame"
          >
            <Monitor className="w-3.5 h-3.5" />
            <span className="font-semibold">{showBrowserFrame ? "Full Canvas" : "Browser Frame"}</span>
          </button>

          {/* Streak Counter */}
          <div className="clay-pill bg-[#FEECD0] px-3 py-1.5 flex items-center space-x-1.5 text-xs font-bold text-[#A85122]">
            <Flame className="w-4 h-4 fill-[#DCA278] text-[#DCA278] animate-pulse" />
            <span>{goals.dailyStreak} Days</span>
          </div>

          {/* User Profile or Sign In Button */}
          {isAuthenticated ? (
            <button 
              onClick={onOpenProfile}
              className="clay-btn p-1.5 flex items-center space-x-2.5 text-left pr-3.5 group cursor-pointer"
              title="Open Profile Settings"
            >
              <div className="w-9 h-9 clay-card-terracotta flex items-center justify-center text-lg rounded-xl transform group-hover:scale-105 transition-transform relative">
                {profile.avatar}
                <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-[#81C784] rounded-full border-2 border-[#F7F3E3]"></div>
              </div>
              <div className="hidden sm:block">
                <div className="text-xs font-bold text-[#38261A] line-clamp-1">{profile.name}</div>
                <div className="text-[10px] text-[#4A5B2E] font-semibold">{profile.targetWeightKg} kg Target</div>
              </div>
            </button>
          ) : (
            <button
              onClick={onOpenAuth}
              className="clay-btn-terracotta px-3.5 py-2 flex items-center space-x-2 text-xs font-bold text-[#38261A] cursor-pointer"
              title="Sign In / Register"
            >
              <User className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </button>
          )}

        </div>
      </div>
    </header>
  );
};
