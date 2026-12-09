import React, { useState } from 'react';
import { useDietManager } from '../context/DietManagerContext';
import { Lock, Mail, User, ShieldCheck, Check, AlertCircle, ArrowRight, Eye, EyeOff, ArrowLeft } from 'lucide-react';

interface AuthPageProps {
  onSuccess: () => void;
  onBackToWelcome: () => void;
  initialMode?: 'login' | 'register';
}

export const AuthPage: React.FC<AuthPageProps> = ({
  onSuccess,
  onBackToWelcome,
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

  // Profile setup for registration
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
            onSuccess();
          }, 350);
        } else {
          setErrorMessage(res.message || 'Invalid email or password');
        }
      } else {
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
          setErrorMessage('Password does not meet the security requirements');
          setLoading(false);
          return;
        }

        const sanitized = email.trim().toLowerCase();
        const res = await registerUser({
          name: name.trim(),
          email: sanitized,
          password,
          age: Number(age),
          gender,
          height: Number(height),
          weight: Number(weight),
          targetWeight: Number(targetWeight),
          goal,
          dietPreference,
          activityLevel,
        });

        if (res.success) {
          setSuccessMessage('Account created successfully! Welcome to Diet Manager.');
          setTimeout(() => {
            onSuccess();
          }, 450);
        } else {
          setErrorMessage(res.message || 'Registration failed');
        }
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Network error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F3E3] text-[#38261A] flex flex-col items-center justify-center p-4 sm:p-6 selection:bg-[#DCA278] selection:text-[#FFF9E2]">
      <div className="w-full max-w-lg mx-auto">
        
        {/* Navigation back to welcome */}
        <button
          onClick={onBackToWelcome}
          className="mb-4 inline-flex items-center space-x-2 text-xs font-bold text-[#6B5240] hover:text-[#38261A] cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Welcome Page</span>
        </button>

        {/* Auth Clay Card */}
        <div className="clay-card bg-[#F7F3E3] border border-[#E4DBC3] p-6 sm:p-8 rounded-3xl shadow-xl">
          
          {/* Header & Logo */}
          <div className="flex items-center justify-between mb-6 pb-4 border-b border-[#E8DFC5]">
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 clay-card-terracotta flex items-center justify-center text-2xl">
                🥑
              </div>
              <div>
                <h2 className="text-xl font-black text-[#38261A]">
                  {mode === 'login' ? 'Sign In' : 'Create Account'}
                </h2>
                <p className="text-xs text-[#6B5240] font-medium">
                  {mode === 'login'
                    ? 'Welcome back to Diet Manager'
                    : 'Personalize your health companion'}
                </p>
              </div>
            </div>

            {/* Switch Tabs */}
            <div className="clay-recessed p-1 flex rounded-xl">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setErrorMessage(null);
                  setSuccessMessage(null);
                }}
                className={`px-3 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  mode === 'login'
                    ? 'clay-btn-terracotta text-[#FFF9E2] shadow-sm'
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
                  setSuccessMessage(null);
                }}
                className={`px-3 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  mode === 'register'
                    ? 'clay-btn-terracotta text-[#FFF9E2] shadow-sm'
                    : 'text-[#6B5240] hover:text-[#38261A]'
                }`}
              >
                Register
              </button>
            </div>
          </div>

          {/* Feedback Messages */}
          {errorMessage && (
            <div className="mb-5 clay-card-terracotta p-3 rounded-2xl flex items-center space-x-2 text-xs font-bold text-[#FFF9E2] animate-shake">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {successMessage && (
            <div className="mb-5 clay-card-green p-3 rounded-2xl flex items-center space-x-2 text-xs font-bold text-[#273B18]">
              <Check className="w-4 h-4 shrink-0" />
              <span>{successMessage}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-bold text-[#5C4636] mb-1.5">
                  Your Full Name
                </label>
                <div className="clay-recessed flex items-center px-3.5 py-2.5 space-x-2.5">
                  <User className="w-4 h-4 text-[#8C705C]" />
                  <input
                    type="text"
                    required
                    placeholder="e.g. Alex Morgan"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-transparent border-none outline-none text-sm font-semibold text-[#38261A] placeholder-[#A08875]"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-[#5C4636] mb-1.5">
                Email Address
              </label>
              <div className="clay-recessed flex items-center px-3.5 py-2.5 space-x-2.5">
                <Mail className="w-4 h-4 text-[#8C705C]" />
                <input
                  type="email"
                  required
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-transparent border-none outline-none text-sm font-semibold text-[#38261A] placeholder-[#A08875]"
                />
              </div>
              {mode === 'register' && email.length > 0 && !isEmailValid && (
                <p className="text-[11px] text-[#A84A22] font-semibold mt-1 pl-1">
                  Enter a valid email without spaces
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-[#5C4636] mb-1.5">
                Password
              </label>
              <div className="clay-recessed flex items-center px-3.5 py-2.5 space-x-2.5">
                <Lock className="w-4 h-4 text-[#8C705C]" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-transparent border-none outline-none text-sm font-semibold text-[#38261A] placeholder-[#A08875]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-[#8C705C] hover:text-[#38261A] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-bold text-[#5C4636] mb-1.5">
                    Confirm Password
                  </label>
                  <div className="clay-recessed flex items-center px-3.5 py-2.5 space-x-2.5">
                    <ShieldCheck className="w-4 h-4 text-[#8C705C]" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      placeholder="••••••••"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full bg-transparent border-none outline-none text-sm font-semibold text-[#38261A] placeholder-[#A08875]"
                    />
                  </div>
                  {confirmPassword.length > 0 && !passwordsMatch && (
                    <p className="text-[11px] text-[#A84A22] font-semibold mt-1 pl-1">
                      Passwords do not match
                    </p>
                  )}
                </div>

                {/* Password Criteria checklist */}
                <div className="clay-recessed p-3 rounded-2xl text-[11px] space-y-1.5 text-[#5C4636]">
                  <span className="font-bold block text-xs text-[#38261A] mb-1">
                    Password Requirements:
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    <span className={`flex items-center space-x-1 ${hasMinLength ? 'text-[#3E5C28] font-bold' : 'opacity-70'}`}>
                      {hasMinLength ? '✓' : '•'} 8+ characters
                    </span>
                    <span className={`flex items-center space-x-1 ${hasUppercase ? 'text-[#3E5C28] font-bold' : 'opacity-70'}`}>
                      {hasUppercase ? '✓' : '•'} 1 Uppercase (A-Z)
                    </span>
                    <span className={`flex items-center space-x-1 ${hasLowercase ? 'text-[#3E5C28] font-bold' : 'opacity-70'}`}>
                      {hasLowercase ? '✓' : '•'} 1 Lowercase (a-z)
                    </span>
                    <span className={`flex items-center space-x-1 ${hasNumber ? 'text-[#3E5C28] font-bold' : 'opacity-70'}`}>
                      {hasNumber ? '✓' : '•'} 1 Number (0-9)
                    </span>
                    <span className={`flex items-center space-x-1 ${hasSpecial ? 'text-[#3E5C28] font-bold' : 'opacity-70'}`}>
                      {hasSpecial ? '✓' : '•'} 1 Special symbol
                    </span>
                  </div>
                </div>

                {/* Profile Goals quick setup */}
                <div className="pt-2 border-t border-[#E8DFC5] space-y-3">
                  <div className="text-xs font-bold text-[#38261A]">Personal Profile & Goal</div>

                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[10px] font-bold text-[#6B5240] mb-1">Age</label>
                      <input
                        type="number"
                        min="10"
                        max="120"
                        value={age}
                        onChange={(e) => setAge(Number(e.target.value))}
                        className="w-full clay-recessed px-2.5 py-1.5 text-xs font-bold text-[#38261A] border-none outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-[#6B5240] mb-1">Height (cm)</label>
                      <input
                        type="number"
                        min="50"
                        max="250"
                        value={height}
                        onChange={(e) => setHeight(Number(e.target.value))}
                        className="w-full clay-recessed px-2.5 py-1.5 text-xs font-bold text-[#38261A] border-none outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-[#6B5240] mb-1">Gender</label>
                      <select
                        value={gender}
                        onChange={(e) => setGender(e.target.value)}
                        className="w-full clay-recessed px-2 py-1.5 text-xs font-bold text-[#38261A] border-none outline-none"
                      >
                        <option value="female">Female</option>
                        <option value="male">Male</option>
                        <option value="other">Other</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] font-bold text-[#6B5240] mb-1">Current Wt (kg)</label>
                      <input
                        type="number"
                        step="0.1"
                        min="20"
                        max="300"
                        value={weight}
                        onChange={(e) => setWeight(Number(e.target.value))}
                        className="w-full clay-recessed px-2.5 py-1.5 text-xs font-bold text-[#38261A] border-none outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-[#6B5240] mb-1">Target Wt (kg)</label>
                      <input
                        type="number"
                        step="0.1"
                        min="20"
                        max="300"
                        value={targetWeight}
                        onChange={(e) => setTargetWeight(Number(e.target.value))}
                        className="w-full clay-recessed px-2.5 py-1.5 text-xs font-bold text-[#38261A] border-none outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] font-bold text-[#6B5240] mb-1">Primary Goal</label>
                      <select
                        value={goal}
                        onChange={(e) => setGoal(e.target.value as any)}
                        className="w-full clay-recessed px-2 py-1.5 text-xs font-bold text-[#38261A] border-none outline-none"
                      >
                        <option value="Weight Loss">Weight Loss</option>
                        <option value="Maintain Weight">Maintain Weight</option>
                        <option value="Weight Gain">Weight Gain</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-[#6B5240] mb-1">Diet Style</label>
                      <select
                        value={dietPreference}
                        onChange={(e) => setDietPreference(e.target.value as any)}
                        className="w-full clay-recessed px-2 py-1.5 text-xs font-bold text-[#38261A] border-none outline-none"
                      >
                        <option value="Balanced">Balanced</option>
                        <option value="Vegetarian">Vegetarian</option>
                        <option value="Non-Vegetarian">Non-Vegetarian</option>
                      </select>
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* Action Submit */}
            <div className="pt-3">
              <button
                type="submit"
                disabled={loading || (mode === 'register' && !isRegisterFormValid) || (mode === 'login' && !isLoginFormValid)}
                className={`w-full py-3 px-4 font-black rounded-2xl flex items-center justify-center space-x-2 transition-all cursor-pointer ${
                  loading || (mode === 'register' && !isRegisterFormValid) || (mode === 'login' && !isLoginFormValid)
                    ? 'opacity-50 cursor-not-allowed bg-[#D4CBB6] text-[#7A695A]'
                    : 'clay-btn-terracotta text-[#FFF9E2] shadow-md hover:shadow-lg'
                }`}
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-[#FFF9E2] border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <span>{mode === 'login' ? 'Sign In to Diet Manager' : 'Complete Registration'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Switch helper footer */}
          <div className="mt-6 text-center text-xs text-[#7A6452]">
            {mode === 'login' ? (
              <span>
                New to Diet Manager?{' '}
                <button
                  onClick={() => {
                    setMode('register');
                    setErrorMessage(null);
                    setSuccessMessage(null);
                  }}
                  className="font-bold text-[#8C461E] hover:underline cursor-pointer"
                >
                  Create an account
                </button>
              </span>
            ) : (
              <span>
                Already have an account?{' '}
                <button
                  onClick={() => {
                    setMode('login');
                    setErrorMessage(null);
                    setSuccessMessage(null);
                  }}
                  className="font-bold text-[#8C461E] hover:underline cursor-pointer"
                >
                  Sign in here
                </button>
              </span>
            )}
          </div>

        </div>
      </div>
    </div>
  );
};
