import React, { useState, useEffect } from 'react';
import { UserProfile, UserGoal, AuthUser } from '../types';
import { useDietManager } from '../context/DietManagerContext';
import { User, LogOut, Check, Flame, Activity, Target, Scale, HeartPulse, Sparkles } from 'lucide-react';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: UserProfile;
  goals: UserGoal;
  onUpdateProfile: (updated: Partial<UserProfile>) => void;
  onUpdateGoals: (updated: Partial<UserGoal>) => void;
  onLogoutSuccess?: () => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  isOpen,
  onClose,
  profile,
  goals,
  onUpdateProfile,
  onUpdateGoals,
  onLogoutSuccess,
}) => {
  const { authUser, updateAuthProfile, logout, isAuthenticated } = useDietManager();

  const [name, setName] = useState(profile.name);
  const [email, setEmail] = useState(profile.email || (authUser ? authUser.email : ''));
  const [avatar, setAvatar] = useState(profile.avatar || '🥑');
  const [age, setAge] = useState<number>(profile.age || (authUser ? authUser.age : 28));
  const [gender, setGender] = useState<string>(profile.gender || (authUser ? authUser.gender : 'female'));
  const [heightCm, setHeightCm] = useState<number>(profile.heightCm || (authUser ? authUser.height : 168));
  const [weightKg, setWeightKg] = useState<number>(goals.currentWeightKg || profile.weightKg || (authUser ? authUser.weight : 64.2));
  const [targetWeightKg, setTargetWeightKg] = useState<number>(goals.targetWeightKg || profile.targetWeightKg || (authUser ? authUser.targetWeight : 60.0));
  
  const [goal, setGoal] = useState<'Weight Loss' | 'Maintain Weight' | 'Weight Gain'>(
    (profile.goal as any) || (authUser ? authUser.goal : 'Weight Loss')
  );
  
  const [dietPref, setDietPref] = useState<'Vegetarian' | 'Non-Vegetarian' | 'Balanced'>(
    (profile.dietPreference as any) || (authUser ? authUser.dietPreference : 'Balanced')
  );
  
  const [actLevel, setActLevel] = useState<'Sedentary' | 'Light' | 'Moderate' | 'Active'>(
    (profile.activityLevel as any) || (authUser ? authUser.activityLevel : 'Moderate')
  );

  const [isSaving, setIsSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Sync state whenever authUser or profile changes
  useEffect(() => {
    if (authUser) {
      setName(authUser.name);
      setEmail(authUser.email);
      setAvatar(authUser.avatar || '🥑');
      setAge(authUser.age);
      setGender(authUser.gender);
      setHeightCm(authUser.height);
      setWeightKg(authUser.weight);
      setTargetWeightKg(authUser.targetWeight);
      setGoal(authUser.goal);
      setDietPref(authUser.dietPreference);
      setActLevel(authUser.activityLevel);
    } else {
      setName(profile.name);
      setEmail(profile.email || '');
      setAvatar(profile.avatar);
      setAge(profile.age || 28);
      setGender(profile.gender || 'female');
      setHeightCm(profile.heightCm || 168);
      setWeightKg(goals.currentWeightKg || profile.weightKg || 64.2);
      setTargetWeightKg(goals.targetWeightKg || profile.targetWeightKg || 60.0);
    }
  }, [authUser, profile, goals, isOpen]);

  if (!isOpen) return null;

  // Real-time client-side calculation of BMI
  const heightM = (heightCm || 168) / 100;
  const currentBMI = Math.round(((weightKg || 64.2) / (heightM * heightM)) * 10) / 10;
  
  let bmiCategory = 'Normal weight';
  let bmiColor = 'bg-[#EBECCC] text-[#3B4E24]';
  if (currentBMI < 18.5) {
    bmiCategory = 'Underweight';
    bmiColor = 'bg-[#FEECD0] text-[#8C461E]';
  } else if (currentBMI >= 25 && currentBMI < 30) {
    bmiCategory = 'Overweight';
    bmiColor = 'bg-[#FEECD0] text-[#A85122]';
  } else if (currentBMI >= 30) {
    bmiCategory = 'Obese';
    bmiColor = 'bg-[#FAD2C0] text-[#902A1A]';
  }

  // Real-time calculation of Estimated Daily Calorie Target
  let baseBmr = 10 * (weightKg || 64.2) + 6.25 * (heightCm || 168) - 5 * (age || 28);
  if (gender === 'female' || gender === 'woman') {
    baseBmr -= 161;
  } else if (gender === 'male' || gender === 'man') {
    baseBmr += 5;
  } else {
    baseBmr -= 78;
  }

  let actMultiplier = 1.375;
  if (actLevel === 'Sedentary') actMultiplier = 1.2;
  else if (actLevel === 'Light') actMultiplier = 1.375;
  else if (actLevel === 'Moderate') actMultiplier = 1.55;
  else if (actLevel === 'Active') actMultiplier = 1.725;

  let estimatedCalories = baseBmr * actMultiplier;
  if (goal === 'Weight Loss') estimatedCalories -= 500;
  else if (goal === 'Weight Gain') estimatedCalories += 500;
  const dailyCalorieTarget = Math.max(1200, Math.round(estimatedCalories / 10) * 10);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setStatusMessage(null);

    try {
      if (isAuthenticated && authUser) {
        // Update via backend protected route
        const res = await updateAuthProfile({
          name,
          age: Number(age),
          gender,
          height: Number(heightCm),
          weight: Number(weightKg),
          targetWeight: Number(targetWeightKg),
          goal,
          dietPreference: dietPref,
          activityLevel: actLevel,
          avatar,
        });

        if (res.success) {
          setStatusMessage({ type: 'success', text: 'Profile & biometrics updated in database!' });
          setTimeout(() => {
            onClose();
          }, 600);
        } else {
          setStatusMessage({ type: 'error', text: res.message || 'Failed to update profile' });
        }
      } else {
        // Fallback for local demo profile
        onUpdateProfile({
          name,
          avatar,
          age: Number(age),
          gender,
          heightCm: Number(heightCm),
          weightKg: Number(weightKg),
          targetWeightKg: Number(targetWeightKg),
          dietPreference: dietPref,
          activityLevel: actLevel,
          goal,
          bmi: currentBMI,
          dailyCalorieTarget,
        });
        onUpdateGoals({
          currentWeightKg: Number(weightKg),
          targetWeightKg: Number(targetWeightKg),
          dailyCaloriesTarget: dailyCalorieTarget,
        });
        onClose();
      }
    } catch (err) {
      setStatusMessage({ type: 'error', text: 'Error saving profile changes' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    onClose();
    if (onLogoutSuccess) {
      onLogoutSuccess();
    }
  };

  const avatarOptions = ['🥑', '🥗', '🥣', '🍑', '🧘‍♀️', '🏋️‍♀️', '🏆', '🍏'];

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4">
      <div className="clay-card bg-[#F7F3E3] max-w-xl w-full p-5 sm:p-7 max-h-[92vh] overflow-y-auto">
        
        {/* Header */}
        <div className="flex items-center justify-between mb-5 border-b border-[#E8DFC5] pb-4">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 clay-card-terracotta flex items-center justify-center text-2xl">
              {avatar}
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-xl font-black text-[#38261A]">User Profile</h3>
                {isAuthenticated && (
                  <span className="clay-pill bg-[#CDD4B1] px-2 py-0.5 text-[10px] font-bold text-[#3B4E24]">
                    Verified
                  </span>
                )}
              </div>
              <p className="text-xs text-[#6B5240] font-medium">{email || 'Authenticated Account'}</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="clay-btn w-8 h-8 flex items-center justify-center text-xs font-bold text-[#38261A]"
          >
            ✕
          </button>
        </div>

        {/* Calculated Biometrics Clay Summary Card */}
        <div className="clay-card bg-[#FFF9E2] border border-[#EBECCC] p-4 mb-5 grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div className="clay-recessed p-2.5 text-center">
            <div className="text-[10px] font-bold text-[#7A604F] uppercase tracking-wider">Calculated BMI</div>
            <div className="text-lg font-black text-[#38261A] mt-0.5">{currentBMI}</div>
            <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold mt-1 ${bmiColor}`}>
              {bmiCategory}
            </span>
          </div>

          <div className="clay-recessed p-2.5 text-center">
            <div className="text-[10px] font-bold text-[#7A604F] uppercase tracking-wider">Calorie Target</div>
            <div className="text-lg font-black text-[#A85122] mt-0.5">{dailyCalorieTarget}</div>
            <span className="text-[10px] text-[#6B5240] font-bold">kcal / day</span>
          </div>

          <div className="clay-recessed p-2.5 text-center col-span-2 sm:col-span-1">
            <div className="text-[10px] font-bold text-[#7A604F] uppercase tracking-wider">Weight Goal</div>
            <div className="text-lg font-black text-[#38261A] mt-0.5">
              {weightKg} → {targetWeightKg}
            </div>
            <span className="text-[10px] text-[#4A5B2E] font-bold">kg</span>
          </div>
        </div>

        {statusMessage && (
          <div className={`p-3 rounded-xl text-xs font-bold mb-4 ${
            statusMessage.type === 'success' ? 'bg-[#EBECCC] text-[#3B4E24]' : 'bg-[#FEECD0] text-[#902A1A]'
          }`}>
            {statusMessage.text}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          
          {/* Avatar selector */}
          <div>
            <label className="text-xs font-bold text-[#6B5240] block mb-1.5">Avatar Emoji:</label>
            <div className="flex items-center space-x-2 overflow-x-auto pb-1">
              {avatarOptions.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => setAvatar(emoji)}
                  className={`w-9 h-9 rounded-xl text-lg flex items-center justify-center transition-all ${
                    avatar === emoji ? 'clay-card-terracotta scale-110' : 'clay-btn'
                  }`}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>

          {/* Name and Email */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-[#6B5240] block mb-1">Full Name</label>
              <input 
                type="text" 
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full clay-recessed px-3 py-2 text-sm font-bold text-[#38261A] outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#6B5240] block mb-1">Account Email</label>
              <input 
                type="email" 
                disabled
                value={email}
                className="w-full clay-recessed px-3 py-2 text-sm font-medium text-[#7A604F] outline-none opacity-80 cursor-not-allowed"
                title="Email is bound to this authenticated account"
              />
            </div>
          </div>

          {/* Biometrics: Age, Gender, Height */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-bold text-[#6B5240] block mb-1">Age</label>
              <input 
                type="number" 
                min="10"
                max="120"
                value={age}
                onChange={(e) => setAge(Number(e.target.value))}
                className="w-full clay-recessed px-3 py-2 text-sm font-bold text-[#38261A] outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-[#6B5240] block mb-1">Gender</label>
              <select 
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="w-full clay-recessed px-3 py-2 text-xs font-bold text-[#38261A] outline-none"
              >
                <option value="female">Female</option>
                <option value="male">Male</option>
                <option value="non-binary">Non-binary</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-[#6B5240] block mb-1">Height (cm)</label>
              <input 
                type="number"
                min="80"
                max="250" 
                value={heightCm}
                onChange={(e) => setHeightCm(Number(e.target.value))}
                className="w-full clay-recessed px-3 py-2 text-sm font-bold text-[#38261A] outline-none"
              />
            </div>
          </div>

          {/* Current Weight & Target Weight */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-[#6B5240] block mb-1">Current Weight (kg)</label>
              <input 
                type="number"
                step="0.1" 
                min="20"
                max="300"
                value={weightKg}
                onChange={(e) => setWeightKg(Number(e.target.value))}
                className="w-full clay-recessed px-3 py-2 text-sm font-bold text-[#38261A] outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-[#6B5240] block mb-1">Target Weight (kg)</label>
              <input 
                type="number" 
                step="0.1"
                min="20"
                max="300"
                value={targetWeightKg}
                onChange={(e) => setTargetWeightKg(Number(e.target.value))}
                className="w-full clay-recessed px-3 py-2 text-sm font-bold text-[#38261A] outline-none"
              />
            </div>
          </div>

          {/* Goal & Diet Preference */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-[#6B5240] block mb-1">Fitness Goal</label>
              <select 
                value={goal}
                onChange={(e) => setGoal(e.target.value as any)}
                className="w-full clay-recessed px-3 py-2 text-xs font-bold text-[#38261A] outline-none"
              >
                <option value="Weight Loss">Weight Loss (-500 kcal)</option>
                <option value="Maintain Weight">Maintain Weight</option>
                <option value="Weight Gain">Weight Gain (+500 kcal)</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-[#6B5240] block mb-1">Diet Preference</label>
              <select 
                value={dietPref}
                onChange={(e) => setDietPref(e.target.value as any)}
                className="w-full clay-recessed px-3 py-2 text-xs font-bold text-[#38261A] outline-none"
              >
                <option value="Balanced">Balanced</option>
                <option value="Vegetarian">Vegetarian</option>
                <option value="Non-Vegetarian">Non-Vegetarian</option>
              </select>
            </div>
          </div>

          {/* Activity Level */}
          <div>
            <label className="text-xs font-bold text-[#6B5240] block mb-1">Activity Level</label>
            <select 
              value={actLevel}
              onChange={(e) => setActLevel(e.target.value as any)}
              className="w-full clay-recessed px-3 py-2 text-xs font-bold text-[#38261A] outline-none"
            >
              <option value="Sedentary">Sedentary (Little or no exercise, desk job)</option>
              <option value="Light">Light (Light exercise 1-3 days/week)</option>
              <option value="Moderate">Moderate (Moderate exercise 3-5 days/week)</option>
              <option value="Active">Active (Heavy exercise 6-7 days/week)</option>
            </select>
          </div>

          {/* Action Buttons */}
          <div className="pt-4 flex flex-col-reverse sm:flex-row items-center justify-between gap-3 border-t border-[#E8DFC5]">
            {isAuthenticated ? (
              <button 
                type="button" 
                onClick={handleLogout}
                className="clay-btn text-[#902A1A] hover:bg-[#FEECD0] px-4 py-2 text-xs font-bold flex items-center space-x-1.5 w-full sm:w-auto justify-center"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Log Out</span>
              </button>
            ) : <div />}

            <div className="flex items-center space-x-2 w-full sm:w-auto justify-end">
              <button 
                type="button" 
                onClick={onClose}
                className="clay-btn px-4 py-2 text-xs font-bold text-[#5C4130]"
              >
                Cancel
              </button>
              <button 
                type="submit" 
                disabled={isSaving}
                className="clay-btn-terracotta px-5 py-2 text-xs font-bold text-[#38261A] flex items-center space-x-1.5"
              >
                {isSaving ? (
                  <span>Saving...</span>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Save Profile</span>
                  </>
                )}
              </button>
            </div>
          </div>

        </form>
      </div>
    </div>
  );
};
