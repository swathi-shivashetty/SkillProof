import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ShieldCheck, Mail, Lock, ArrowRight, Users, Eye, EyeOff, ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../api/client';
import { Spinner } from '../components/UI';

export default function LoginPage({ defaultMode = 'STUDENT' }) {
  const { user, login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const initialMode = searchParams.get('role')?.toUpperCase() === 'ADMIN' ? 'ADMIN' : defaultMode;
  const [mode, setMode] = useState(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setMode(searchParams.get('role')?.toUpperCase() === 'ADMIN' ? 'ADMIN' : defaultMode);
    setError('');
  }, [defaultMode, searchParams]);

  useEffect(() => {
    if (user) {
      navigate(user.role === 'ADMIN' ? '/admin' : '/dashboard', { replace: true });
    }
  }, [user, navigate]);

  const isAdminMode = mode === 'ADMIN';

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError('');
    navigate(nextMode === 'ADMIN' ? '/admin/login' : '/login', { replace: true });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const loggedInUser = await login(email, password, rememberMe, mode);
      showToast(`Welcome back, ${loggedInUser.fullName}!`, 'success');
      navigate(loggedInUser.role === 'ADMIN' ? '/admin' : '/dashboard');
    } catch (err) {
      const msg = getErrorMessage(err, 'Invalid email or password. Please verify your credentials.');
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-indigo-50/50 to-cyan-50/40 px-4 py-12 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <div className="text-center">
          <Link
            to="/"
            className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl text-white shadow-lg transition ${
              isAdminMode
                ? 'bg-gradient-to-br from-slate-800 to-amber-600 shadow-amber-500/20'
                : 'bg-gradient-to-br from-indigo-600 to-violet-600 shadow-indigo-500/30'
            }`}
          >
            {isAdminMode ? <Lock className="h-6 w-6" /> : <ShieldCheck className="h-6 w-6" />}
          </Link>
          <h1 className="mt-4 text-2xl font-extrabold text-slate-900 dark:text-white">
            {isAdminMode ? 'Admin Portal Sign In' : 'User Portal Sign In'}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {isAdminMode
              ? 'Restricted access for authorized SkillProof administrators'
              : 'Access your skills, projects, certificates & coding assessments'}
          </p>
        </div>

        {/* Role Login Selector Tabs */}
        <div className="mt-6 grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => switchMode('STUDENT')}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
              !isAdminMode
                ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-400'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            User Login
          </button>
          <button
            type="button"
            onClick={() => switchMode('ADMIN')}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
              isAdminMode
                ? 'bg-slate-900 text-amber-300 shadow-sm dark:bg-amber-600 dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            <Lock className="h-3.5 w-3.5" />
            Admin Login
          </button>
        </div>

        {isAdminMode && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-300">
            <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
            <span>
              Student accounts are blocked from this portal. Only users with the <strong>ADMIN</strong> role in the database can sign in here.
            </span>
          </div>
        )}

        {error && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {isAdminMode ? 'Administrator Email' : 'Email Address'}
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={isAdminMode ? 'admin@skillproof.edu' : 'student@college.edu'}
                className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">Password</label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-10 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <button
                type="button"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-2.5 rounded p-0.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              Remember Me
            </label>
            <Link to="/" className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400">
              Back to Home
            </Link>
          </div>

          <button
            type="submit"
            disabled={loading}
            className={`flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold text-white shadow-md disabled:opacity-60 transition ${
              isAdminMode
                ? 'bg-slate-900 shadow-slate-900/20 hover:bg-slate-800 dark:bg-amber-600 dark:hover:bg-amber-700'
                : 'bg-indigo-600 shadow-indigo-500/25 hover:bg-indigo-700'
            }`}
          >
            {loading ? (
              <Spinner size="sm" className="text-white" />
            ) : (
              <>
                {isAdminMode ? 'Sign In as Admin' : 'Sign In as User'} <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>

        {!isAdminMode ? (
          <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
            New to SkillProof?{' '}
            <Link to="/register" className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400">
              Create Student Account
            </Link>
          </p>
        ) : (
          <p className="mt-6 text-center text-xs text-slate-500 dark:text-slate-400">
            Admin accounts are provisioned securely by existing administrators inside the Admin Console.
          </p>
        )}
      </div>
    </div>
  );
}
