import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Zap, User as UserIcon, Mail, Lock, EyeOff, Eye, Sun, Moon } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import { auth, db } from '../lib/firebase';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';

export default function AuthPage({ mode }: { mode: 'login' | 'signup' }) {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    if (mode === 'signup' && password !== confirmPassword) {
      return setError('Passwords do not match');
    }
    if (password.length < 6) {
      return setError('Password must be at least 6 characters');
    }

    setLoading(true);
    try {
      if (mode === 'signup') {
        const { user } = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(user, { displayName: name });
        await setDoc(doc(db, 'users', user.uid), {
          name,
          email,
          createdAt: Date.now(),
          dailyRate: 1444.70,
          timezone: 'WIB'
        });
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
      navigate('/dashboard');
    } catch (err: any) {
      const code = err.code || err.message;
      if (code.includes('auth/user-not-found') || code.includes('auth/wrong-password') || code.includes('auth/invalid-credential')) {
        setError('Invalid email or password.');
      } else if (code.includes('auth/email-already-in-use')) {
        setError('This email is already registered.');
      } else if (code.includes('auth/weak-password')) {
        setError('Password should be at least 6 characters.');
      } else if (code.includes('auth/invalid-email')) {
        setError('Please enter a valid email address.');
      } else if (code.includes('auth/network-request-failed')) {
        setError('Network error. Please check your connection.');
      } else {
        setError('An unexpected error occurred. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col pt-16 px-8 items-center bg-slate-50 dark:bg-slate-950 relative">
      <button
        onClick={toggleTheme}
        className="absolute top-6 right-6 h-10 w-10 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-200 flex items-center justify-center"
        aria-label="Toggle theme"
        aria-pressed={theme === 'dark'}
      >
        {theme === 'dark' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
      </button>

      <div className="flex justify-center items-center gap-2 mb-10 bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 px-6 py-3 rounded-2xl shadow-sm">
        <div className="relative">
          <Zap className="h-8 w-8 text-slate-800 dark:text-slate-100" />
          <Zap className="h-8 w-8 text-indigo-600 absolute top-0 left-1 opacity-80" />
        </div>
        <h1 className="text-lg font-bold bg-clip-text text-transparent bg-gradient-to-r from-slate-800 to-slate-900 dark:from-slate-100 dark:to-slate-300">
          OmniWatt
        </h1>
      </div>

      <h2 className="text-3xl font-bold text-slate-900 dark:text-slate-100 mb-2">
        {mode === 'login' ? 'Sign In' : 'Sign Up'}
      </h2>
      <p className="text-slate-500 dark:text-slate-400 mb-8 font-medium">
        Please {mode === 'login' ? 'Sign In' : 'Sign Up'} to continue
      </p>

      <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-4 bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] border-2 border-slate-200 dark:border-slate-800 shadow-sm">
        {error && <div role="alert" className="text-red-500 text-sm text-center font-medium bg-red-50 dark:bg-red-500/10 py-2 rounded-xl border border-red-200 dark:border-red-900/50">{error}</div>}

        {mode === 'signup' && (
          <div className="relative">
            <UserIcon className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
            <input 
              type="text"
              required
              aria-label="Enter your name"
              placeholder="Enter your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full pl-12 pr-4 py-4 border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 rounded-2xl focus:outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 placeholder:text-slate-400"
            />
          </div>
        )}

        <div className="relative">
          <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
          <input 
            type="email"
            required
            aria-label="Enter your email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full pl-12 pr-4 py-4 border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 rounded-2xl focus:outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 placeholder:text-slate-400"
          />
        </div>

        <div className="relative">
          <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
          <input 
            type={showPassword ? "text" : "password"}
            required
            aria-label="Enter your password"
            placeholder="Enter your password"
            value={password}
            minLength={6}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full pl-12 pr-12 py-4 border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 rounded-2xl focus:outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 placeholder:text-slate-400"
          />
          <button 
            type="button" 
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            {showPassword ? <Eye className="h-5 w-5" /> : <EyeOff className="h-5 w-5" />}
          </button>
        </div>

        {mode === 'signup' && (
          <div className="relative">
            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
            <input 
              type={showPassword ? "text" : "password"}
              required
              placeholder="Confirm password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full pl-12 pr-4 py-4 border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 rounded-2xl focus:outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 placeholder:text-slate-400"
            />
          </div>
        )}

        <button 
          disabled={loading}
          className="w-full bg-indigo-600 text-white font-bold tracking-wide uppercase py-4 rounded-2xl hover:bg-indigo-700 transition-colors mt-6 shadow-sm disabled:opacity-70 text-sm"
        >
          {loading ? 'Processing...' : (mode === 'login' ? 'Sign In' : 'Sign Up')}
        </button>

        <p className="text-center text-slate-500 dark:text-slate-400 text-sm mt-4">
          {mode === 'login' ? "Don't have an account? " : "Already have an account? "}
          <Link to={mode === 'login' ? '/signup' : '/login'} className="text-indigo-600 hover:underline font-bold">
            {mode === 'login' ? 'Sign Up' : 'Sign In'}
          </Link>
        </p>
      </form>
    </div>
  );
}
