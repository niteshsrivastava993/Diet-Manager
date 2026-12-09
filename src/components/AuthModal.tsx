import React, { useState } from 'react';
import { useDietManager } from '../context/DietManagerContext';
import { Lock, Mail, User, ShieldCheck, Check, AlertCircle, Sparkles, ArrowRight, Eye, EyeOff } from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: 'login' | 'register';
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  initialMode = 'login',
}) => {
  const { login, registerUser } = useDietManager();
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);

  // Form State
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Extended Profile fields for registration
  const [age, setAge] = useState(28);
  const [gender, setGender] = useState('female');
  const [height, setHeight] = useState(168);
  const [weight, setWeight] = useState(64.2);
  const [targetWeight, setTargetWeight] = useState(60.0);
  const [goal, setGoal] = useState<'Weight Loss' | 'Maintain Weight' | 'Weight Gain'>('Weight Loss');
  const [dietPreference, setDietPreference] = useState<'Vegetarian' | 'Non-Vegetarian' | 'Balanced'>('Balanced');
  const [activityLevel, setActivityLevel] = useState<'Sedentary' | 'Light' | 'Moderate' | 'Active'>('Moderate');

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  // Real-time password validations
  const hasMinLength = password.length >= 8;
  const hasUppercase = /[A-Z]/.test(password);
  const hasLowercase = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecial = /[!@#$%^&*(),.?":{}|<>\-_+=[\]\\/`~]/.test(password);
  const passwordsMatch = password.length > 0 && password === confirmPassword;

  // Real-time email validation
  const trimmedEmail = email.trim();
  const hasNoSpaces = !/\s/.test(trimmedEmail);
  const isValidEmailFormat = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(trimmedEmail);
  const isEmailValid = trimmedEmail.length > 0 && hasNoSpaces && isValidEmailFormat;

  const isRegisterFormValid =
    name.trim().length > 0 &&
    isEmailValid &&
    hasMinLength &&
    hasUppercase &&
    hasLowercase &&
    hasNumber &&
    hasSpecial &&
    passwordsMatch;

  const isLoginFormValid = email.trim().length > 0 && password.length > 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);
    setLoading(true);

    try {
      if (mode === 'login') {
        const sanitized = email.trim().toLowerCase();
        const res = await login({ email: sanitized, password });
        if (res.success) {
          setSuccessMessage('Logged in successfully!');
          setTimeout(() => {
            onClose();
          }, 500);
        } else {
          setErrorMessage(res.message || 'Invalid email or password');
        }
      } else {
        // Registration validations
        if (!isEmailValid) {
          setErrorMessage('Please provide a valid email without spaces');
          setLoading(false);
          return;
        }

        if (!passwordsMatch) {
          setErrorMessage('Passwords do not match');
          setLoading(false);
          return;
        }

        if (!hasMinLength || !hasUppercase || !hasLowercase || !hasNumber || !hasSpecial) {
          setErrorMessage('Password does not meet all security requirements');
          setLoading(false);
          return;
        }

        const res = await registerUser({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
          confirmPassword,
          age,
          gender,
          height,
          weight,
          targetWeight,
          goal,
          dietPreference,
          activityLevel,
          avatar: '🥑',
        });

        if (res.success) {
          setSuccessMessage('Account registered and profile created!');
          setTimeout(() => {
            onClose();
          }, 600);
        } else {
          setErrorMessage(res.message || (res.errors ? res.errors.join(', ') : 'Registration failed'));
        }
      }
    } catch (err) {
      setErrorMessage('Network or server error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Quick Demo Seed function for effortless evaluation
  const handleQuickDemoFill = () => {
    if (mode === 'login') {
      setEmail('alex.rivera@dietmanager.io');
      setPassword('SculptDiet2026!');
    } else {
      setName('Alex Rivera');
      setEmail('alex.rivera@dietmanager.io');
      setPassword('SculptDiet2026!');
      setConfirmPassword('SculptDiet2026!');
      setAge(28);
      setGender('female');
      setHeight(168);
      setWeight(64.2);
      setTargetWeight(60.0);
      setGoal('Weight Loss');
      setDietPreference('Balanced');
      setActivityLevel('Moderate');
    }
  };

  return (
    <div className="fixed inset-0 bg-black/45 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4">
      <div className="clay-card bg-[#F7F3E3] max-w-lg w-full p-5 sm:p-7 max-h-[94vh] overflow-y-auto">
        
        {/* Modal Top */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 clay-card-terracotta flex items-center justify-center text-2xl">
              🥑
            </div>
            <div>
              <h3 className="text-xl font-black text-[#38261A]">
                {mode === 'login' ? 'Sign In to Diet Manager' : 'Create Clay Account'}
              </h3>
              <p className="text-xs text-[#6B5240]">
                {mode === 'login' ? 'Access your personal health metrics' : 'Initialize sculpted profile & targets'}
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="clay-btn w-8 h-8 flex items-center justify-center text-xs font-bold text-[#38261A]"
          >
            ✕
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="clay-card bg-[#EFE8D3] p-1.5 flex items-center rounded-2xl mb-4">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setErrorMessage(null);
            }}
            className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all ${
              mode === 'login'
                ? 'clay-btn-terracotta text-[#38261A]'
                : 'text-[#6B5240] hover:text-[#38261A]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setErrorMessage(null);
            }}
            className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all ${
              mode === 'register'
                ? 'clay-btn-terracotta text-[#38261A]'
                : 'text-[#6B5240] hover:text-[#38261A]'
            }`}
          >
            Create Account
          </button>
        </div>

        {/* Error / Success Feedback */}
        {errorMessage && (
          <div className="clay-card bg-[#FEECD0] border border-[#DCA278] p-3 rounded-xl mb-4 flex items-center space-x-2 text-xs font-bold text-[#902A1A]">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div className="clay-card bg-[#EBECCC] border border-[#CDD4B1] p-3 rounded-xl mb-4 flex items-center space-x-2 text-xs font-bold text-[#3B4E24]">
            <Check className="w-4 h-4 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          
          {/* Registration: Name Field */}
          {mode === 'register' && (
            <div>
              <label className="text-xs font-bold text-[#6B5240] block mb-1">Full Name</label>
              <div className="clay-recessed px-3 py-2 flex items-center space-x-2">
                <User className="w-4 h-4 text-[#8C705C]" />
                <input 
                  type="text" 
                  required
                  placeholder="e.g. Alex Rivera"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-transparent border-none outline-none text-xs sm:text-sm font-bold text-[#38261A] placeholder-[#9C826E]"
                />
              </div>
            </div>
          )}

          {/* Email Field */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-bold text-[#6B5240]">Email Address</label>
              {mode === 'register' && email && (
                <span className={`text-[10px] font-bold ${isEmailValid ? 'text-[#4A5B2E]' : 'text-[#A85122]'}`}>
                  {isEmailValid ? '✓ Valid format' : 'No spaces & valid format required'}
                </span>
              )}
            </div>
            <div className="clay-recessed px-3 py-2 flex items-center space-x-2">
              <Mail className="w-4 h-4 text-[#8C705C]" />
              <input 
                type="email" 
                required
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value.replace(/\s+/g, ''))}
                className="w-full bg-transparent border-none outline-none text-xs sm:text-sm font-bold text-[#38261A] placeholder-[#9C826E]"
              />
            </div>
          </div>

          {/* Password Field */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-bold text-[#6B5240]">Password</label>
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-[10px] font-bold text-[#7A604F] hover:underline flex items-center space-x-1"
              >
                {showPassword ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                <span>{showPassword ? 'Hide' : 'Show'}</span>
              </button>
            </div>
            <div className="clay-recessed px-3 py-2 flex items-center space-x-2">
              <Lock className="w-4 h-4 text-[#8C705C]" />
              <input 
                type={showPassword ? 'text' : 'password'} 
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-transparent border-none outline-none text-xs sm:text-sm font-bold text-[#38261A] placeholder-[#9C826E]"
              />
            </div>
          </div>

          {/* Registration: Confirm Password */}
          {mode === 'register' && (
            <div>
              <label className="text-xs font-bold text-[#6B5240] block mb-1">Confirm Password</label>
              <div className="clay-recessed px-3 py-2 flex items-center space-x-2">
                <ShieldCheck className="w-4 h-4 text-[#8C705C]" />
                <input 
                  type={showPassword ? 'text' : 'password'} 
                  required
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full bg-transparent border-none outline-none text-xs sm:text-sm font-bold text-[#38261A] placeholder-[#9C826E]"
                />
              </div>
            </div>
          )}

          {/* Registration: Password Requirements Checklist */}
          {mode === 'register' && (
            <div className="clay-card bg-[#FFF9E2] p-3 rounded-xl space-y-1 text-[11px]">
              <div className="text-[10px] font-bold text-[#7A604F] uppercase tracking-wider mb-1">
                Password Security Criteria:
              </div>
              <div className="grid grid-cols-2 gap-1 text-[10.5px]">
                <span className={hasMinLength ? 'text-[#3B4E24] font-bold' : 'text-[#8C705C]'}>
                  {hasMinLength ? '✓' : '○'} Min 8 characters
                </span>
                <span className={hasUppercase ? 'text-[#3B4E24] font-bold' : 'text-[#8C705C]'}>
                  {hasUppercase ? '✓' : '○'} 1 Uppercase (A-Z)
                </span>
                <span className={hasLowercase ? 'text-[#3B4E24] font-bold' : 'text-[#8C705C]'}>
                  {hasLowercase ? '✓' : '○'} 1 Lowercase (a-z)
                </span>
                <span className={hasNumber ? 'text-[#3B4E24] font-bold' : 'text-[#8C705C]'}>
                  {hasNumber ? '✓' : '○'} 1 Number (0-9)
                </span>
                <span className={hasSpecial ? 'text-[#3B4E24] font-bold' : 'text-[#8C705C]'}>
                  {hasSpecial ? '✓' : '○'} 1 Special (!@#$...)
                </span>
                <span className={passwordsMatch ? 'text-[#3B4E24] font-bold' : 'text-[#8C705C]'}>
                  {passwordsMatch ? '✓' : '○'} Passwords match
                </span>
              </div>
            </div>
          )}

          {/* Registration: Biometrics & Goals */}
          {mode === 'register' && (
            <div className="space-y-3 pt-2 border-t border-[#E8DFC5]">
              <div className="text-xs font-black text-[#38261A]">Initial Biometrics & Target Setup:</div>
              
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-[10px] font-bold text-[#6B5240] block mb-0.5">Age</label>
                  <input 
                    type="number"
                    min="12"
                    max="100"
                    value={age}
                    onChange={(e) => setAge(Number(e.target.value))}
                    className="w-full clay-recessed px-2 py-1.5 text-xs font-bold text-[#38261A] outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-[#6B5240] block mb-0.5">Gender</label>
                  <select 
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="w-full clay-recessed px-2 py-1.5 text-xs font-bold text-[#38261A] outline-none"
                  >
                    <option value="female">Female</option>
                    <option value="male">Male</option>
                    <option value="non-binary">Other</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-[#6B5240] block mb-0.5">Height (cm)</label>
                  <input 
                    type="number"
                    min="80"
                    max="240"
                    value={height}
                    onChange={(e) => setHeight(Number(e.target.value))}
                    className="w-full clay-recessed px-2 py-1.5 text-xs font-bold text-[#38261A] outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-bold text-[#6B5240] block mb-0.5">Current Weight (kg)</label>
                  <input 
                    type="number"
                    step="0.1"
                    value={weight}
                    onChange={(e) => setWeight(Number(e.target.value))}
                    className="w-full clay-recessed px-2 py-1.5 text-xs font-bold text-[#38261A] outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-[#6B5240] block mb-0.5">Target Weight (kg)</label>
                  <input 
                    type="number"
                    step="0.1"
                    value={targetWeight}
                    onChange={(e) => setTargetWeight(Number(e.target.value))}
                    className="w-full clay-recessed px-2 py-1.5 text-xs font-bold text-[#38261A] outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-[10px] font-bold text-[#6B5240] block mb-0.5">Goal</label>
                  <select 
                    value={goal}
                    onChange={(e) => setGoal(e.target.value as any)}
                    className="w-full clay-recessed px-2 py-1.5 text-[11px] font-bold text-[#38261A] outline-none"
                  >
                    <option value="Weight Loss">Weight Loss</option>
                    <option value="Maintain Weight">Maintain</option>
                    <option value="Weight Gain">Weight Gain</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-[#6B5240] block mb-0.5">Diet</label>
                  <select 
                    value={dietPreference}
                    onChange={(e) => setDietPreference(e.target.value as any)}
                    className="w-full clay-recessed px-2 py-1.5 text-[11px] font-bold text-[#38261A] outline-none"
                  >
                    <option value="Balanced">Balanced</option>
                    <option value="Vegetarian">Vegetarian</option>
                    <option value="Non-Vegetarian">Non-Veg</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-[#6B5240] block mb-0.5">Activity</label>
                  <select 
                    value={activityLevel}
                    onChange={(e) => setActivityLevel(e.target.value as any)}
                    className="w-full clay-recessed px-2 py-1.5 text-[11px] font-bold text-[#38261A] outline-none"
                  >
                    <option value="Sedentary">Sedentary</option>
                    <option value="Light">Light</option>
                    <option value="Moderate">Moderate</option>
                    <option value="Active">Active</option>
                  </select>
                </div>
              </div>

            </div>
          )}

          {/* Quick Demo Pre-fill helper */}
          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              onClick={handleQuickDemoFill}
              className="text-[11px] font-bold text-[#8C461E] hover:underline flex items-center space-x-1"
            >
              <Sparkles className="w-3 h-3 text-[#DCA278]" />
              <span>Fill Demo Credentials</span>
            </button>
            <span className="text-[10px] text-[#7A604F]">Offline & Cloud Ready</span>
          </div>

          {/* Submit Button */}
          <div className="pt-3">
            <button 
              type="submit" 
              disabled={loading || (mode === 'register' ? !isRegisterFormValid : !isLoginFormValid)}
              className="w-full clay-btn-terracotta py-3 text-sm font-black text-[#38261A] flex items-center justify-center space-x-2 disabled:opacity-50 transition-all cursor-pointer"
            >
              {loading ? (
                <span>Authenticating...</span>
              ) : (
                <>
                  <span>{mode === 'login' ? 'Sign In' : 'Complete Registration'}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
