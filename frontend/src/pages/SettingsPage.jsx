import React from 'react';
import { Link } from 'react-router-dom';
import { Sun, Moon, Copy, ExternalLink, ShieldCheck } from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function SettingsPage() {
  const { darkMode, toggleTheme } = useTheme();
  const { user } = useAuth();
  const { showToast } = useToast();

  const publicUrl = `${window.location.origin}/student/${user?.username || ''}`;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      showToast('Public portfolio link copied!', 'success');
    } catch {
      showToast('Could not copy link', 'error');
    }
  };

  return (
    <DashboardLayout title="Settings">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">Appearance</h3>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Toggle between Light and Dark mode across the SkillProof interface.</p>
          <div className="mt-4 flex items-center justify-between rounded-xl border border-slate-200 p-4 dark:border-slate-800">
            <div className="flex items-center gap-3">
              {darkMode ? <Moon className="h-5 w-5 text-indigo-400" /> : <Sun className="h-5 w-5 text-amber-500" />}
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">{darkMode ? 'Dark Mode Active' : 'Light Mode Active'}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Saved automatically for your browser.</p>
              </div>
            </div>
            <button
              onClick={toggleTheme}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              Switch to {darkMode ? 'Light' : 'Dark'}
            </button>
          </div>
        </div>

        {user?.role !== 'ADMIN' && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Public Portfolio Link</h3>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Share this URL with recruiters or add it to your resume.</p>
            <div className="mt-4 flex flex-col sm:flex-row gap-2">
              <input readOnly value={publicUrl} className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-700 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-200" />
              <button onClick={copyLink} className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800">
                <Copy className="h-4 w-4" /> Copy
              </button>
              <Link to={`/student/${user?.username || ''}`} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
                Open <ExternalLink className="h-4 w-4" />
              </Link>
            </div>
          </div>
        )}

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400">
            <ShieldCheck className="h-5 w-5" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Account Security</h3>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-3 text-sm">
            <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50">
              <span className="text-xs text-slate-500">Email</span>
              <p className="font-semibold break-all">{user?.email}</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50">
              <span className="text-xs text-slate-500">{user?.role === 'ADMIN' ? 'Admin ID' : 'Student ID'}</span>
              <p className="font-semibold">{user?.studentId || '—'}</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50">
              <span className="text-xs text-slate-500">Role</span>
              <p className="font-semibold">{user?.role}</p>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
