import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Cpu,
  BadgeCheck,
  FolderGit2,
  Award,
  Code2,
  Sparkles,
  ExternalLink,
  Activity,
} from 'lucide-react';
import api from '../api/client';
import DashboardLayout from '../components/DashboardLayout';
import { PageLoader } from '../components/UI';
import {
  SkillDistributionChart,
  AssessmentPerformanceChart,
  MonthlyProgressChart,
} from '../components/Charts';

export default function StudentOverview() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/api/students/me')
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <DashboardLayout title="Dashboard Overview">
        <PageLoader />
      </DashboardLayout>
    );
  }

  const user = data?.user || {};
  const profile = data?.profile || {};
  const stats = data?.stats || {};

  const kpis = [
    { label: 'Total Skills', value: stats.totalSkills ?? 0, icon: Cpu, tone: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-400' },
    { label: 'Verified Skills', value: stats.verifiedSkills ?? 0, icon: BadgeCheck, tone: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-400' },
    { label: 'Uploaded Projects', value: stats.uploadedProjects ?? 0, icon: FolderGit2, tone: 'bg-blue-50 text-blue-600 dark:bg-blue-950/70 dark:text-blue-400' },
    { label: 'Certificates', value: stats.certificatesCount ?? 0, icon: Award, tone: 'bg-cyan-50 text-cyan-600 dark:bg-cyan-950/70 dark:text-cyan-400' },
    { label: 'Avg Assessment Score', value: `${stats.averageAssessmentScore ?? 0}%`, icon: Code2, tone: 'bg-violet-50 text-violet-600 dark:bg-violet-950/70 dark:text-violet-400' },
  ];

  return (
    <DashboardLayout title="Dashboard Overview">
      {/* Welcome Banner */}
      <div className="mb-6 rounded-2xl bg-gradient-to-r from-indigo-900 via-indigo-700 to-blue-700 p-6 sm:p-8 text-white shadow-lg">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
              <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
              Verified Student Workspace
            </div>
            <h2 className="mt-3 text-2xl sm:text-3xl font-extrabold">
              Welcome back, {user.fullName}
            </h2>
            <p className="mt-1 text-sm text-indigo-100">
              {user.department} &bull; {user.collegeName} &bull; {user.yearOfStudy}
            </p>
            <div className="mt-4 flex flex-wrap gap-2.5">
              <Link
                to="/dashboard/skills"
                className="rounded-xl bg-white px-4 py-2 text-xs font-bold text-indigo-900 hover:bg-indigo-50 transition"
              >
                + Add Skill Evidence
              </Link>
              <Link
                to="/dashboard/assessments"
                className="rounded-xl bg-white/15 px-4 py-2 text-xs font-bold text-white ring-1 ring-white/25 hover:bg-white/25 transition"
              >
                Take Coding Assessment
              </Link>
              {profile.username && (
                <Link
                  to={`/student/${profile.username}`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-400/20 px-4 py-2 text-xs font-bold text-cyan-100 ring-1 ring-cyan-300/30 hover:bg-cyan-400/30 transition"
                >
                  Public Portfolio <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          </div>

          {/* Profile Completion Card */}
          <div className="w-full lg:w-72 rounded-2xl bg-white/10 p-4 backdrop-blur-sm ring-1 ring-white/15">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span>Profile Completion</span>
              <span className="text-cyan-300 font-bold">{stats.profileCompletion ?? 0}%</span>
            </div>
            <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-white/20">
              <div
                className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all duration-500"
                style={{ width: `${stats.profileCompletion ?? 0}%` }}
              />
            </div>
            <p className="mt-2 text-[11px] text-indigo-100">
              {(stats.profileCompletion ?? 0) < 100
                ? 'Complete your bio, social links, projects, and certificates to reach 100%.'
                : 'Your profile is complete and ready for recruiters!'}
            </p>
          </div>
        </div>
      </div>

      {/* KPI Row */}
      <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <div
              key={k.label}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <div className={`mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl ${k.tone}`}>
                <Icon className="h-5 w-5" />
              </div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{k.label}</p>
              <p className="mt-0.5 text-2xl font-extrabold text-slate-900 dark:text-white">{k.value}</p>
            </div>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="mb-6 grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h3 className="mb-4 text-sm font-bold text-slate-900 dark:text-white">Skill Distribution</h3>
          <SkillDistributionChart data={data?.skillDistribution} />
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h3 className="mb-4 text-sm font-bold text-slate-900 dark:text-white">Assessment Performance</h3>
          <AssessmentPerformanceChart data={data?.assessmentPerformance} />
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h3 className="mb-4 text-sm font-bold text-slate-900 dark:text-white">Monthly Progress</h3>
          <MonthlyProgressChart data={data?.monthlyProgress} />
        </div>
      </div>

      {/* Recent Activities */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex items-center gap-2">
          <Activity className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
          <h3 className="text-base font-bold text-slate-900 dark:text-white">Recent Activities</h3>
        </div>
        {(data?.recentActivities || []).length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-400">
            No activities recorded yet. Start by adding a skill, project, or certificate.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {data.recentActivities.map((act, idx) => (
              <div key={idx} className="flex items-center justify-between py-3 gap-4">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">{act.title}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{act.subtitle}</p>
                </div>
                <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {act.type}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
