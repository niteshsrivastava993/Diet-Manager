import React from 'react';
import { ArrowRight, Sparkles, CheckCircle2, UserCheck } from 'lucide-react';
import { useDietManager } from '../context/DietManagerContext';

interface EntryPageProps {
  onGetStarted: () => void;
  onOpenLogin?: () => void;
}

export const EntryPage: React.FC<EntryPageProps> = ({
  onGetStarted,
  onOpenLogin,
}) => {
  const { isAuthenticated, authUser, profile } = useDietManager();
  const displayName = authUser?.name || profile?.name || 'Friend';

  return (
    <div className="min-h-screen bg-[#F7F3E3] text-[#38261A] flex flex-col items-center justify-center p-4 sm:p-6 selection:bg-[#DCA278] selection:text-[#FFF9E2]">
      {/* Decorative subtle ambient circles */}
      <div className="w-full max-w-lg mx-auto flex flex-col items-center">
        
        {/* Main Claymorphic Welcome Card */}
        <div className="w-full clay-card bg-[#F7F3E3] border border-[#E4DBC3] p-8 sm:p-12 flex flex-col items-center text-center shadow-xl">
          
          {/* Logo 3D Badge */}
          <div className="w-20 h-20 sm:w-24 sm:h-24 clay-card-terracotta flex items-center justify-center text-4xl sm:text-5xl mb-6 transform hover:rotate-6 transition-transform cursor-pointer">
            🥑
          </div>

          {/* Badge Pill */}
          <div className="inline-flex items-center space-x-1.5 clay-pill bg-[#EBECCC] px-3.5 py-1 text-xs font-bold text-[#4A5B2E] uppercase tracking-wider mb-4">
            <Sparkles className="w-3.5 h-3.5 text-[#5D7038]" />
            <span>Tactile Health & Nutrition</span>
          </div>

          {/* Title */}
          <h1 className="text-3xl sm:text-4xl font-black text-[#38261A] tracking-tight mb-3">
            Diet Manager
          </h1>

          {/* Core Tagline */}
          <p className="text-sm sm:text-base text-[#6B5240] font-medium max-w-sm mb-2 leading-relaxed">
            Your personal diet & progress companion.
          </p>

          <p className="text-xs sm:text-sm text-[#8C705C] font-normal max-w-xs mb-8">
            Plan your meals. Track your goals. Build healthier habits.
          </p>

          {/* Authenticated user quick badge */}
          {isAuthenticated && (
            <div className="w-full clay-recessed px-4 py-2.5 mb-6 flex items-center justify-center space-x-2 text-xs font-semibold text-[#4A3728]">
              <UserCheck className="w-4 h-4 text-[#8C461E]" />
              <span>Signed in as <strong className="text-[#38261A]">{displayName}</strong></span>
            </div>
          )}

          {/* Primary Action Button */}
          <button
            onClick={onGetStarted}
            className="w-full clay-btn-terracotta py-4 px-8 text-base sm:text-lg font-black text-[#FFF9E2] flex items-center justify-center space-x-3 cursor-pointer group shadow-lg hover:shadow-xl transition-all"
          >
            <span>{isAuthenticated ? 'Enter Diet Manager' : 'Get Started'}</span>
            <ArrowRight className="w-5 h-5 transform group-hover:translate-x-1.5 transition-transform" />
          </button>

          {/* Secondary helper text */}
          {!isAuthenticated ? (
            <div className="mt-6 flex items-center space-x-2 text-xs text-[#7C6250]">
              <span>Already have an account?</span>
              <button
                onClick={onOpenLogin || onGetStarted}
                className="font-bold text-[#8C461E] hover:underline cursor-pointer"
              >
                Sign In
              </button>
            </div>
          ) : (
            <div className="mt-6 flex items-center space-x-2 text-xs text-[#7C6250]">
              <span>Need to switch accounts?</span>
              <button
                onClick={onOpenLogin || onGetStarted}
                className="font-bold text-[#8C461E] hover:underline cursor-pointer"
              >
                Switch Account
              </button>
            </div>
          )}
        </div>

        {/* Tactile Bottom Branding Footer */}
        <div className="mt-6 text-center text-xs text-[#8C705C] flex items-center space-x-2">
          <span className="clay-pill bg-[#FEECD0] px-2.5 py-0.5 font-bold text-[#8C461E]">
            MERN Stack
          </span>
          <span>• Local MongoDB & Offline Fallback</span>
        </div>

      </div>
    </div>
  );
};
