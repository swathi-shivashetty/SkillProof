import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  FolderGit2,
  Cpu,
  BadgeCheck,
  Clock,
  Award,
  Search,
  Check,
  X,
  Trash2,
  Plus,
  ExternalLink,
  ShieldCheck,
  BarChart3,
  Download,
  Eye,
  Trophy,
  Code2,
  ShieldPlus,
  TrendingUp,
} from 'lucide-react';
import api, { getErrorMessage, resolveFileUrl } from '../api/client';
import DashboardLayout from '../components/DashboardLayout';
import { ConfirmDialog, DifficultyBadge, EmptyState, Modal, PageLoader, Spinner, StatusBadge } from '../components/UI';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function AdminDashboardPage({ section = 'overview' }) {
  const { user: currentAdmin } = useAuth();
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({});
  const [students, setStudents] = useState([]);
  const [studentQuery, setStudentQuery] = useState('');
  const [performance, setPerformance] = useState({ summary: {}, students: [], departmentBreakdown: [], departments: [] });
  const [selectedDept, setSelectedDept] = useState('');
  const [admins, setAdmins] = useState([]);
  const [verifications, setVerifications] = useState({ skills: [], certificates: [] });
  const [projects, setProjects] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [reports, setReports] = useState([]);

  const [confirmState, setConfirmState] = useState(null);
  const [reviewModal, setReviewModal] = useState(null);
  const [reviewComment, setReviewComment] = useState('');
  const [questionModal, setQuestionModal] = useState(false);
  const [adminModal, setAdminModal] = useState(false);
  const [detailModal, setDetailModal] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [exportingCsv, setExportingCsv] = useState(false);

  const [adminForm, setAdminForm] = useState({
    fullName: '',
    email: '',
    password: '',
    collegeName: '',
    department: '',
    adminId: '',
  });

  const [qForm, setQForm] = useState({
    title: '',
    slug: '',
    difficulty: 'Easy',
    topic: 'Arrays',
    description: '',
    inputFormat: '',
    outputFormat: '',
    constraintsText: '',
    sampleInput: '',
    sampleOutput: '',
    testCasesJson: '[{"input":"5","expectedOutput":"5","hidden":false}]',
    starterCodeJson: '{"python":"","java":"","c":"","cpp":""}',
    active: true,
  });
  const [submitting, setSubmitting] = useState(false);

  const loadSectionData = async (deptOverride = selectedDept) => {
    setLoading(true);
    try {
      const dashRes = await api.get('/api/admin/dashboard');
      setStats(dashRes.data?.stats || {});

      if (section === 'overview') {
        const perfRes = await api.get('/api/admin/performance');
        setPerformance(perfRes.data || { summary: {}, students: [], departmentBreakdown: [], departments: [] });
      } else if (section === 'performance') {
        const perfRes = await api.get('/api/admin/performance', {
          params: deptOverride ? { department: deptOverride } : {},
        });
        setPerformance(perfRes.data || { summary: {}, students: [], departmentBreakdown: [], departments: [] });
      } else if (section === 'students') {
        const res = await api.get('/api/admin/students', { params: { q: studentQuery } });
        setStudents(res.data || []);
      } else if (section === 'skills' || section === 'certificates') {
        const res = await api.get('/api/admin/verifications');
        setVerifications(res.data || { skills: [], certificates: [] });
      } else if (section === 'projects') {
        const res = await api.get('/api/admin/projects');
        setProjects(res.data || []);
      } else if (section === 'questions') {
        const res = await api.get('/api/admin/questions');
        setQuestions(res.data || []);
      } else if (section === 'admins') {
        const res = await api.get('/api/admin/admins');
        setAdmins(res.data || []);
      } else if (section === 'reports') {
        const res = await api.get('/api/admin/reports');
        setReports(res.data || []);
      }
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to load admin data'), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSectionData();
  }, [section]);

  const handleDeptChange = async (dept) => {
    setSelectedDept(dept);
    try {
      const perfRes = await api.get('/api/admin/performance', {
        params: dept ? { department: dept } : {},
      });
      setPerformance(perfRes.data || { summary: {}, students: [], departmentBreakdown: [], departments: [] });
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to filter performance data'), 'error');
    }
  };

  const handleExportCsv = async () => {
    setExportingCsv(true);
    try {
      const res = await api.get('/api/admin/export/students', { responseType: 'blob' });
      const blob = new Blob([res.data], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'skillproof-students-performance.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      showToast('Student performance report exported to CSV!', 'success');
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to export CSV report'), 'error');
    } finally {
      setExportingCsv(false);
    }
  };

  const openStudentDetails = async (studentId) => {
    setDetailModal({ loading: true });
    setDetailLoading(true);
    try {
      const res = await api.get(`/api/admin/students/${studentId}/details`);
      setDetailModal(res.data);
    } catch (err) {
      setDetailModal(null);
      showToast(getErrorMessage(err, 'Failed to load student details'), 'error');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleSearchStudents = async (e) => {
    e.preventDefault();
    try {
      const res = await api.get('/api/admin/students', { params: { q: studentQuery } });
      setStudents(res.data || []);
    } catch (err) {
      showToast(getErrorMessage(err, 'Search failed'), 'error');
    }
  };

  const toggleStudentStatus = async (student) => {
    try {
      await api.patch(`/api/admin/students/${student.id}/status`, { active: !student.active });
      showToast(`Student account ${!student.active ? 'activated' : 'suspended'}.`, 'success');
      setConfirmState(null);
      loadSectionData();
    } catch (err) {
      showToast(getErrorMessage(err, 'Action failed'), 'error');
    }
  };

  const deleteStudent = async (student) => {
    try {
      await api.delete(`/api/admin/students/${student.id}`);
      showToast('Student account deleted.', 'success');
      setConfirmState(null);
      loadSectionData();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to delete student'), 'error');
    }
  };

  const handleCreateAdmin = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/api/admin/admins', adminForm);
      showToast('New administrator account created and stored in database!', 'success');
      setAdminModal(false);
      setAdminForm({ fullName: '', email: '', password: '', collegeName: '', department: '', adminId: '' });
      loadSectionData();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to create admin account'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleAdminStatus = async (adminItem) => {
    try {
      await api.patch(`/api/admin/admins/${adminItem.id}/status`, { active: !adminItem.active });
      showToast(`Admin account ${!adminItem.active ? 'activated' : 'deactivated'}.`, 'success');
      setConfirmState(null);
      loadSectionData();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to update admin status'), 'error');
    }
  };

  const submitReview = async (status) => {
    if (!reviewModal) return;
    setSubmitting(true);
    try {
      const endpoint = reviewModal.type === 'SKILL'
        ? `/api/admin/verifications/skills/${reviewModal.item.id}`
        : `/api/admin/verifications/certificates/${reviewModal.item.id}`;
      await api.put(endpoint, { status, comment: reviewComment });
      showToast(`${reviewModal.type === 'SKILL' ? 'Skill' : 'Certificate'} marked as ${status}.`, 'success');
      setReviewModal(null);
      setReviewComment('');
      loadSectionData();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to submit review'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateQuestion = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/api/admin/questions', qForm);
      showToast('Coding question added!', 'success');
      setQuestionModal(false);
      loadSectionData();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to add coding question'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const deleteQuestion = async (q) => {
    try {
      await api.delete(`/api/admin/questions/${q.id}`);
      showToast('Coding question deleted.', 'success');
      setConfirmState(null);
      loadSectionData();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to delete question'), 'error');
    }
  };

  const updateReportStatus = async (report, status) => {
    try {
      await api.put(`/api/admin/reports/${report.id}`, { status, adminNotes: `Marked ${status} by admin` });
      showToast(`Report marked ${status}.`, 'success');
      loadSectionData();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to update report'), 'error');
    }
  };

  const titles = {
    overview: 'Admin Dashboard Overview',
    performance: 'User Performance Analytics',
    students: 'Registered Students',
    skills: 'Skill Verification Requests',
    certificates: 'Certificate Verification Queue',
    projects: 'Platform Projects Explorer',
    questions: 'Manage Coding Questions',
    admins: 'Administrator Accounts',
    reports: 'Platform Reports',
  };

  const kpiCards = [
    { label: 'Total Students', value: stats.totalStudents ?? 0, icon: Users, color: 'text-indigo-600 bg-indigo-50 dark:bg-indigo-950/70' },
    { label: 'Total Projects', value: stats.totalProjects ?? 0, icon: FolderGit2, color: 'text-blue-600 bg-blue-50 dark:bg-blue-950/70' },
    { label: 'Verified Skills', value: stats.verifiedSkills ?? 0, icon: BadgeCheck, color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/70' },
    { label: 'Pending Reviews', value: stats.pendingVerificationRequests ?? 0, icon: Clock, color: 'text-amber-600 bg-amber-50 dark:bg-amber-950/70' },
    { label: 'Certificates', value: stats.certificatesUploaded ?? 0, icon: Award, color: 'text-cyan-600 bg-cyan-50 dark:bg-cyan-950/70' },
    { label: 'Admin Accounts', value: stats.totalAdmins ?? 0, icon: ShieldCheck, color: 'text-violet-600 bg-violet-50 dark:bg-violet-950/70' },
  ];

  const getScoreColor = (score) => {
    if (score >= 70) return 'bg-emerald-500';
    if (score >= 40) return 'bg-indigo-500';
    return 'bg-amber-500';
  };

  return (
    <DashboardLayout title={titles[section] || 'Admin Dashboard'}>
      {loading ? (
        <PageLoader />
      ) : (
        <>
          {/* OVERVIEW */}
          {section === 'overview' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-6 text-white shadow-lg">
                <div>
                  <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-cyan-300">
                    <ShieldCheck className="h-4 w-4" /> Role-Protected Admin Console
                  </div>
                  <h2 className="mt-3 text-2xl font-extrabold">SkillProof Platform Governance</h2>
                  <p className="mt-1 text-sm text-slate-300">
                    Monitor student performance, inspect complete user records, verify credentials, and manage administrator accounts.
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  <Link
                    to="/admin/performance"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-500 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-400 transition"
                  >
                    <BarChart3 className="h-4 w-4" /> View Performance
                  </Link>
                  <button
                    onClick={handleExportCsv}
                    disabled={exportingCsv}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-4 py-2.5 text-xs font-bold text-white ring-1 ring-white/20 hover:bg-white/20 transition disabled:opacity-60"
                  >
                    <Download className="h-4 w-4" /> {exportingCsv ? 'Exporting...' : 'Export CSV'}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
                {kpiCards.map((k) => {
                  const Icon = k.icon;
                  return (
                    <div key={k.label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                      <div className={`mb-2.5 inline-flex h-9 w-9 items-center justify-center rounded-xl ${k.color}`}>
                        <Icon className="h-4 w-4" />
                      </div>
                      <p className="text-xs font-medium text-slate-500">{k.label}</p>
                      <p className="mt-0.5 text-2xl font-extrabold text-slate-900 dark:text-white">{k.value}</p>
                    </div>
                  );
                })}
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <Link to="/admin/skills" className="rounded-2xl border border-slate-200 bg-white p-5 hover:border-indigo-300 transition dark:border-slate-800 dark:bg-slate-900">
                  <p className="text-sm font-bold text-slate-900 dark:text-white">Pending Skill Verifications</p>
                  <p className="mt-1 text-3xl font-extrabold text-amber-600">{stats.pendingSkills ?? 0}</p>
                  <p className="mt-2 text-xs font-semibold text-indigo-600">Review Skill Queue &rarr;</p>
                </Link>
                <Link to="/admin/certificates" className="rounded-2xl border border-slate-200 bg-white p-5 hover:border-indigo-300 transition dark:border-slate-800 dark:bg-slate-900">
                  <p className="text-sm font-bold text-slate-900 dark:text-white">Pending Certificate Reviews</p>
                  <p className="mt-1 text-3xl font-extrabold text-cyan-600">{stats.pendingCertificates ?? 0}</p>
                  <p className="mt-2 text-xs font-semibold text-indigo-600">Review Certificate Queue &rarr;</p>
                </Link>
                <Link to="/admin/performance" className="rounded-2xl border border-slate-200 bg-white p-5 hover:border-indigo-300 transition dark:border-slate-800 dark:bg-slate-900">
                  <p className="text-sm font-bold text-slate-900 dark:text-white">Avg Platform Score</p>
                  <p className="mt-1 text-3xl font-extrabold text-emerald-600">{performance.summary?.avgPlatformScore ?? 0}%</p>
                  <p className="mt-2 text-xs font-semibold text-indigo-600">Open Performance Analytics &rarr;</p>
                </Link>
              </div>

              {/* Top Performers Preview */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="mb-4 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Trophy className="h-5 w-5 text-amber-500" />
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">Top Performing Students</h3>
                  </div>
                  <Link to="/admin/performance" className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400">
                    Full Leaderboard &rarr;
                  </Link>
                </div>
                {(performance.students || []).length === 0 ? (
                  <p className="py-6 text-center text-sm text-slate-400">No students registered yet.</p>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {performance.students.slice(0, 5).map((st, idx) => (
                      <div key={st.id} className="flex flex-wrap items-center justify-between gap-4 py-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-extrabold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                            #{idx + 1}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-slate-900 dark:text-white">{st.fullName}</p>
                            <p className="truncate text-xs text-slate-500">{st.department} &bull; {st.collegeName}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="text-right">
                            <p className="text-sm font-extrabold text-indigo-600 dark:text-indigo-400">{st.performanceScore} / 100</p>
                            <p className="text-[11px] text-slate-500">{st.verifiedSkills} verified skills &bull; {st.projectsCount} projects</p>
                          </div>
                          <button
                            onClick={() => openStudentDetails(st.id)}
                            className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                          >
                            Details
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* USER PERFORMANCE ANALYTICS (ADMIN ONLY) */}
          {section === 'performance' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-indigo-200 bg-indigo-50/70 p-4 dark:border-indigo-900/60 dark:bg-indigo-950/30">
                <div className="flex items-start gap-2.5 text-xs text-indigo-900 dark:text-indigo-200">
                  <TrendingUp className="h-4 w-4 shrink-0 mt-0.5 text-indigo-600 dark:text-indigo-400" />
                  <span>
                    <strong>Admin-Only Analytics:</strong> Composite Performance Score (0–100) is computed from live MySQL records: Verified Skills (30 pts), Projects (20 pts), Verified Certificates (15 pts), Achievements (10 pts), and Coding Assessment Avg (25 pts).
                  </span>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <select
                    value={selectedDept}
                    onChange={(e) => handleDeptChange(e.target.value)}
                    className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  >
                    <option value="">All Departments</option>
                    {(performance.departments || []).map((dept) => (
                      <option key={dept} value={dept}>{dept}</option>
                    ))}
                  </select>
                  <button
                    onClick={handleExportCsv}
                    disabled={exportingCsv}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                  >
                    <Download className="h-3.5 w-3.5" /> {exportingCsv ? 'Exporting...' : 'Export CSV Report'}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                  <p className="text-xs font-medium text-slate-500">Avg Platform Score</p>
                  <p className="mt-1 text-3xl font-extrabold text-indigo-600 dark:text-indigo-400">{performance.summary?.avgPlatformScore ?? 0}</p>
                  <p className="mt-1 text-xs text-slate-400">out of 100 points</p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                  <p className="text-xs font-medium text-slate-500">Top Performer</p>
                  <p className="mt-1 truncate text-xl font-extrabold text-slate-900 dark:text-white">{performance.summary?.topPerformerName || '—'}</p>
                  <p className="mt-1 text-xs font-semibold text-emerald-600">{performance.summary?.topPerformerScore ?? 0} / 100 pts</p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                  <p className="text-xs font-medium text-slate-500">Assessment Attempts</p>
                  <p className="mt-1 text-3xl font-extrabold text-violet-600 dark:text-violet-400">{performance.summary?.totalAttempts ?? 0}</p>
                  <p className="mt-1 text-xs text-slate-400">Total coding submissions</p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                  <p className="text-xs font-medium text-slate-500">Assessment Pass Rate</p>
                  <p className="mt-1 text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">{performance.summary?.passRate ?? 0}%</p>
                  <p className="mt-1 text-xs text-slate-400">Score &ge; 60% threshold</p>
                </div>
              </div>

              {/* Department Breakdown Chart */}
              {(performance.departmentBreakdown || []).length > 0 && (
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                  <h3 className="mb-4 text-base font-bold text-slate-900 dark:text-white">Department Performance Comparison</h3>
                  <div className="space-y-4">
                    {performance.departmentBreakdown.map((dept) => (
                      <div key={dept.department}>
                        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="font-bold text-slate-800 dark:text-slate-100">
                            {dept.department} <span className="font-normal text-slate-500">({dept.studentCount} students)</span>
                          </span>
                          <span className="text-slate-600 dark:text-slate-300">
                            Avg: <strong>{dept.avgScore}</strong>/100 &bull; {dept.verifiedSkills} verified skills &bull; {dept.projectsCount} projects
                          </span>
                        </div>
                        <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${getScoreColor(dept.avgScore)}`}
                            style={{ width: `${Math.max(2, Math.min(100, dept.avgScore))}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Leaderboard Table */}
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="border-b border-slate-100 px-5 py-4 dark:border-slate-800">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">Student Performance Leaderboard</h3>
                </div>
                {(performance.students || []).length === 0 ? (
                  <div className="p-8">
                    <EmptyState icon={BarChart3} title="No student records found" description="Try selecting a different department or wait for students to register." />
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-800/60">
                        <tr>
                          <th className="px-4 py-3">Rank</th>
                          <th className="px-4 py-3">Student</th>
                          <th className="px-4 py-3">Department</th>
                          <th className="px-4 py-3">Skills (Ver/Tot)</th>
                          <th className="px-4 py-3">Projects / Certs</th>
                          <th className="px-4 py-3">Coding Avg</th>
                          <th className="px-4 py-3 min-w-[160px]">Performance Score</th>
                          <th className="px-4 py-3">Inspect</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {performance.students.map((st, idx) => (
                          <tr key={st.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                            <td className="px-4 py-3 font-extrabold text-slate-700 dark:text-slate-200">#{idx + 1}</td>
                            <td className="px-4 py-3">
                              <p className="font-bold text-slate-900 dark:text-white">{st.fullName}</p>
                              <p className="text-xs text-slate-500">{st.email}</p>
                            </td>
                            <td className="px-4 py-3 text-xs">
                              <p className="font-medium">{st.department}</p>
                              <p className="text-slate-500">{st.yearOfStudy}</p>
                            </td>
                            <td className="px-4 py-3 text-xs font-semibold">
                              <span className="text-emerald-600 dark:text-emerald-400">{st.verifiedSkills}</span> / {st.totalSkills}
                            </td>
                            <td className="px-4 py-3 text-xs">
                              {st.projectsCount} proj &bull; {st.verifiedCertificatesCount}/{st.certificatesCount} cert
                            </td>
                            <td className="px-4 py-3 text-xs font-semibold">
                              {st.assessmentsAttempted > 0 ? `${st.avgAssessmentScore}% (${st.assessmentsAttempted})` : 'No attempts'}
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2">
                                <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                                  <div
                                    className={`h-full rounded-full ${getScoreColor(st.performanceScore)}`}
                                    style={{ width: `${Math.max(2, Math.min(100, st.performanceScore))}%` }}
                                  />
                                </div>
                                <span className="w-10 text-right text-xs font-extrabold text-slate-900 dark:text-white">
                                  {st.performanceScore}
                                </span>
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <button
                                onClick={() => openStudentDetails(st.id)}
                                className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-950 dark:text-indigo-300"
                              >
                                <Eye className="h-3.5 w-3.5" /> Details
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* REGISTERED STUDENTS */}
          {section === 'students' && (
            <div className="space-y-4">
              <form onSubmit={handleSearchStudents} className="flex flex-wrap gap-2">
                <div className="relative flex-1 min-w-[240px]">
                  <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                  <input
                    value={studentQuery}
                    onChange={(e) => setStudentQuery(e.target.value)}
                    placeholder="Search students by name, email, college, department, or student ID..."
                    className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
                <button type="submit" className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700">
                  Search
                </button>
                <button
                  type="button"
                  onClick={handleExportCsv}
                  disabled={exportingCsv}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  <Download className="h-4 w-4" /> CSV
                </button>
              </form>

              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
                {students.length === 0 ? (
                  <div className="p-8">
                    <EmptyState icon={Users} title="No students found" description="No registered student accounts match your current search filter." />
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-800/60">
                        <tr>
                          <th className="px-4 py-3">Student</th>
                          <th className="px-4 py-3">College / Dept</th>
                          <th className="px-4 py-3">Verified Skills</th>
                          <th className="px-4 py-3">Projects / Certs</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {students.map((st) => (
                          <tr key={st.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                            <td className="px-4 py-3">
                              <p className="font-bold text-slate-900 dark:text-white">{st.fullName}</p>
                              <p className="text-xs text-slate-500">{st.email} &bull; {st.studentId}</p>
                            </td>
                            <td className="px-4 py-3 text-xs">
                              <p className="font-medium">{st.collegeName}</p>
                              <p className="text-slate-500">{st.department} ({st.yearOfStudy})</p>
                            </td>
                            <td className="px-4 py-3 font-semibold">{st.verifiedSkillsCount} / {st.skillsCount}</td>
                            <td className="px-4 py-3 text-xs">{st.projectsCount} projects &bull; {st.certificatesCount} certs</td>
                            <td className="px-4 py-3">
                              <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${st.active ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-300'}`}>
                                {st.active ? 'Active' : 'Suspended'}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex flex-wrap gap-1.5">
                                <button
                                  onClick={() => openStudentDetails(st.id)}
                                  className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-950 dark:text-indigo-300"
                                >
                                  <Eye className="h-3.5 w-3.5" /> Details
                                </button>
                                {st.username && (
                                  <Link to={`/student/${st.username}`} className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold hover:bg-slate-50 dark:border-slate-700">
                                    Portfolio
                                  </Link>
                                )}
                                <button
                                  onClick={() => setConfirmState({
                                    title: st.active ? 'Suspend Student Account' : 'Activate Student Account',
                                    message: `Are you sure you want to ${st.active ? 'suspend' : 'activate'} ${st.fullName}?`,
                                    label: st.active ? 'Suspend' : 'Activate',
                                    action: () => toggleStudentStatus(st),
                                  })}
                                  className="rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 hover:bg-amber-100 dark:bg-amber-950 dark:text-amber-300"
                                >
                                  {st.active ? 'Suspend' : 'Activate'}
                                </button>
                                <button
                                  onClick={() => setConfirmState({
                                    title: 'Delete Student Account',
                                    message: `Permanently delete ${st.fullName} and all associated skills, projects, and certificates?`,
                                    label: 'Delete Account',
                                    action: () => deleteStudent(st),
                                  })}
                                  className="rounded-lg bg-rose-50 px-2 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:bg-rose-950 dark:text-rose-300"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* SKILL VERIFICATIONS */}
          {section === 'skills' && (
            <div className="space-y-4">
              {verifications.skills.length === 0 ? (
                <EmptyState icon={BadgeCheck} title="No skill submissions yet" description="When students submit skills with evidence, they will appear here for admin review." />
              ) : (
                verifications.skills.map((sk) => (
                  <div key={sk.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-bold text-slate-900 dark:text-white">{sk.skillName}</h3>
                          <StatusBadge status={sk.verificationStatus} />
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                          Student: <strong>{sk.studentName}</strong> ({sk.studentEmail}) &bull; {sk.category} &bull; {sk.proficiencyLevel} &bull; {sk.yearsOfExperience} yrs
                        </p>
                        {sk.evidenceDescription && (
                          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{sk.evidenceDescription}</p>
                        )}
                        <div className="mt-2 flex flex-wrap gap-2">
                          {sk.evidenceUrl && (
                            <a href={sk.evidenceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline">
                              Evidence Link <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                          {sk.evidenceFileUrl && (
                            <a href={resolveFileUrl(sk.evidenceFileUrl)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline">
                              Uploaded File <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </div>
                      </div>

                      <div className="flex shrink-0 gap-2">
                        <button
                          onClick={() => { setReviewModal({ type: 'SKILL', item: sk }); setReviewComment(sk.reviewerNotes || ''); }}
                          className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                        >
                          Review Decision
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* CERTIFICATE VERIFICATIONS */}
          {section === 'certificates' && (
            <div className="space-y-4">
              {verifications.certificates.length === 0 ? (
                <EmptyState icon={Award} title="No certificates submitted yet" description="Uploaded student certificates will appear in this queue for verification." />
              ) : (
                verifications.certificates.map((cert) => (
                  <div key={cert.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-bold text-slate-900 dark:text-white">{cert.certificateName}</h3>
                          <StatusBadge status={cert.verificationStatus} />
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                          Student: <strong>{cert.studentName}</strong> &bull; Issuer: {cert.issuingOrganization} &bull; Issued: {cert.issueDate}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-3">
                          <a href={resolveFileUrl(cert.fileUrl)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline">
                            Inspect Certificate File <ExternalLink className="h-3 w-3" />
                          </a>
                          {cert.verificationUrl && (
                            <a href={cert.verificationUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline">
                              External Verification URL <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </div>
                      </div>

                      <button
                        onClick={() => { setReviewModal({ type: 'CERTIFICATE', item: cert }); setReviewComment(cert.reviewerNotes || ''); }}
                        className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 shrink-0"
                      >
                        Approve / Reject
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* PROJECTS */}
          {section === 'projects' && (
            projects.length === 0 ? (
              <EmptyState icon={FolderGit2} title="No projects uploaded yet" description="Student project submissions will appear here." />
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {projects.map((p) => (
                  <div key={p.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span className="font-semibold text-indigo-600">{p.category}</span>
                      <span>By {p.studentName} ({p.studentCollege})</span>
                    </div>
                    <h3 className="mt-2 text-base font-bold text-slate-900 dark:text-white">{p.title}</h3>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{p.description}</p>
                    <p className="mt-2 text-xs text-slate-500">Tech: {p.technologies}</p>
                  </div>
                ))}
              </div>
            )
          )}

          {/* CODING QUESTIONS */}
          {section === 'questions' && (
            <div className="space-y-4">
              <div className="flex justify-end">
                <button
                  onClick={() => setQuestionModal(true)}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  <Plus className="h-4 w-4" /> Add Coding Question
                </button>
              </div>
              {questions.length === 0 ? (
                <EmptyState icon={Code2} title="No coding questions" description="Add coding challenges to make them available in student assessments." actionLabel="Add Coding Question" onAction={() => setQuestionModal(true)} />
              ) : (
                <div className="space-y-3">
                  {questions.map((q) => (
                    <div key={q.id} className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-bold text-slate-900 dark:text-white">{q.title}</h3>
                          <DifficultyBadge difficulty={q.difficulty} />
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">{q.topic} &bull; Slug: {q.slug}</p>
                      </div>
                      <button
                        onClick={() => setConfirmState({
                          title: 'Delete Coding Question',
                          message: `Delete "${q.title}" and its attempt records?`,
                          label: 'Delete Question',
                          action: () => deleteQuestion(q),
                        })}
                        className="rounded-lg bg-rose-50 p-2 text-rose-700 hover:bg-rose-100 dark:bg-rose-950 dark:text-rose-300"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ADMIN ACCOUNTS MANAGEMENT (ADMIN ONLY) */}
          {section === 'admins' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Manage administrator accounts stored in the MySQL database. Public registration never grants admin access.
                </p>
                <button
                  onClick={() => setAdminModal(true)}
                  className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 dark:bg-amber-600 dark:hover:bg-amber-700"
                >
                  <ShieldPlus className="h-4 w-4" /> Add Administrator
                </button>
              </div>

              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-800/60">
                      <tr>
                        <th className="px-4 py-3">Administrator</th>
                        <th className="px-4 py-3">Admin ID</th>
                        <th className="px-4 py-3">Organization / Dept</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {admins.map((a) => {
                        const isSelf = currentAdmin?.id === a.id;
                        return (
                          <tr key={a.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                            <td className="px-4 py-3">
                              <p className="font-bold text-slate-900 dark:text-white">
                                {a.fullName} {isSelf && <span className="ml-1.5 rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">You</span>}
                              </p>
                              <p className="text-xs text-slate-500">{a.email}</p>
                            </td>
                            <td className="px-4 py-3 text-xs font-mono">{a.adminId || '—'}</td>
                            <td className="px-4 py-3 text-xs">
                              <p className="font-medium">{a.collegeName}</p>
                              <p className="text-slate-500">{a.department}</p>
                            </td>
                            <td className="px-4 py-3">
                              <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${a.active ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-300'}`}>
                                {a.active ? 'Active' : 'Disabled'}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              {isSelf ? (
                                <span className="text-xs text-slate-400">Current session</span>
                              ) : (
                                <button
                                  onClick={() => setConfirmState({
                                    title: a.active ? 'Deactivate Administrator' : 'Activate Administrator',
                                    message: `Are you sure you want to ${a.active ? 'deactivate' : 'activate'} admin account ${a.email}?`,
                                    label: a.active ? 'Deactivate' : 'Activate',
                                    action: () => toggleAdminStatus(a),
                                  })}
                                  className="rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 hover:bg-amber-100 dark:bg-amber-950 dark:text-amber-300"
                                >
                                  {a.active ? 'Deactivate' : 'Activate'}
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* REPORTS */}
          {section === 'reports' && (
            <div className="space-y-3">
              {reports.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
                  No reports submitted yet.
                </div>
              ) : (
                reports.map((r) => (
                  <div key={r.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                    <div>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold dark:bg-slate-800">{r.status}</span>
                      <h3 className="mt-1.5 font-bold text-slate-900 dark:text-white">{r.reason}</h3>
                      <p className="text-xs text-slate-500">Target: {r.targetType} #{r.targetId} &bull; Reporter: {r.reporterName}</p>
                      {r.details && <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{r.details}</p>}
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => updateReportStatus(r, 'RESOLVED')} className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white">Resolve</button>
                      <button onClick={() => updateReportStatus(r, 'DISMISSED')} className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold dark:border-slate-700">Dismiss</button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </>
      )}

      {/* Full Student Details Inspector Modal */}
      <Modal
        open={Boolean(detailModal)}
        onClose={() => setDetailModal(null)}
        title="Full Student Record (Admin View)"
        maxWidth="max-w-3xl"
      >
        {detailLoading || !detailModal?.student ? (
          <PageLoader label="Loading student database record..." />
        ) : (
          <div className="space-y-5 text-sm">
            <div className="grid gap-3 sm:grid-cols-2 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/50">
              <div><span className="text-xs text-slate-500">Full Name</span><p className="font-bold">{detailModal.student.fullName}</p></div>
              <div><span className="text-xs text-slate-500">Email</span><p className="font-semibold break-all">{detailModal.student.email}</p></div>
              <div><span className="text-xs text-slate-500">Student ID</span><p className="font-semibold">{detailModal.student.studentId || '—'}</p></div>
              <div><span className="text-xs text-slate-500">College / Department</span><p className="font-semibold">{detailModal.student.collegeName} &bull; {detailModal.student.department}</p></div>
              <div><span className="text-xs text-slate-500">Year / Graduation</span><p className="font-semibold">{detailModal.student.yearOfStudy} {detailModal.student.graduationYear ? `(${detailModal.student.graduationYear})` : ''}</p></div>
              <div><span className="text-xs text-slate-500">Status</span><p className="font-semibold">{detailModal.student.active ? 'Active' : 'Suspended'}</p></div>
              {detailModal.student.bio && (
                <div className="sm:col-span-2"><span className="text-xs text-slate-500">Bio</span><p className="text-slate-700 dark:text-slate-300">{detailModal.student.bio}</p></div>
              )}
            </div>

            <div>
              <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">Skills ({detailModal.skills.length})</h4>
              {detailModal.skills.length === 0 ? (
                <p className="text-xs text-slate-400">No skills submitted yet.</p>
              ) : (
                <div className="grid gap-2 sm:grid-cols-2">
                  {detailModal.skills.map((s) => (
                    <div key={s.id} className="flex items-center justify-between rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-white">{s.name}</p>
                        <p className="text-xs text-slate-500">{s.proficiencyLevel} &bull; {s.yearsOfExperience} yrs</p>
                      </div>
                      <StatusBadge status={s.verificationStatus} />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">Projects ({detailModal.projects.length})</h4>
              {detailModal.projects.length === 0 ? (
                <p className="text-xs text-slate-400">No projects uploaded yet.</p>
              ) : (
                <div className="space-y-2">
                  {detailModal.projects.map((p) => (
                    <div key={p.id} className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                      <p className="font-semibold text-slate-900 dark:text-white">{p.title} <span className="text-xs font-normal text-indigo-600">({p.category})</span></p>
                      <p className="text-xs text-slate-500">Tech: {p.technologies}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">Certificates ({detailModal.certificates.length})</h4>
              {detailModal.certificates.length === 0 ? (
                <p className="text-xs text-slate-400">No certificates uploaded yet.</p>
              ) : (
                <div className="space-y-2">
                  {detailModal.certificates.map((c) => (
                    <div key={c.id} className="flex items-center justify-between rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-white">{c.certificateName}</p>
                        <p className="text-xs text-slate-500">{c.issuingOrganization} &bull; Issued: {c.issueDate}</p>
                      </div>
                      <StatusBadge status={c.verificationStatus} />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">Coding Assessment Attempts ({detailModal.attempts.length})</h4>
              {detailModal.attempts.length === 0 ? (
                <p className="text-xs text-slate-400">No coding assessments attempted yet.</p>
              ) : (
                <div className="space-y-2">
                  {detailModal.attempts.map((at) => (
                    <div key={at.id} className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-800">
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-white">{at.questionTitle}</p>
                        <p className="text-slate-500">{at.difficulty} &bull; {at.language} &bull; {at.executionStatus}</p>
                      </div>
                      <span className="rounded-full bg-indigo-50 px-2.5 py-1 font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                        {at.score}% ({at.passedTestCases}/{at.totalTestCases})
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Add Administrator Modal */}
      <Modal open={adminModal} onClose={() => setAdminModal(false)} title="Create Administrator Account">
        <form onSubmit={handleCreateAdmin} className="space-y-3.5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">Full Name *</label>
              <input required value={adminForm.fullName} onChange={(e) => setAdminForm({ ...adminForm, fullName: e.target.value })} placeholder="e.g. Faculty Reviewer" className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">Admin ID</label>
              <input value={adminForm.adminId} onChange={(e) => setAdminForm({ ...adminForm, adminId: e.target.value })} placeholder="e.g. ADMIN-002" className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">Email Address *</label>
            <input type="email" required value={adminForm.email} onChange={(e) => setAdminForm({ ...adminForm, email: e.target.value })} placeholder="reviewer@skillproof.edu" className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">Password (min 8 chars) *</label>
            <input type="password" required minLength={8} value={adminForm.password} onChange={(e) => setAdminForm({ ...adminForm, password: e.target.value })} placeholder="Strong password" className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">Organization / College *</label>
              <input required value={adminForm.collegeName} onChange={(e) => setAdminForm({ ...adminForm, collegeName: e.target.value })} placeholder="SkillProof Central" className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">Department *</label>
              <input required value={adminForm.department} onChange={(e) => setAdminForm({ ...adminForm, department: e.target.value })} placeholder="Verification & Governance" className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setAdminModal(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold dark:border-slate-700">Cancel</button>
            <button type="submit" disabled={submitting} className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60 dark:bg-amber-600 dark:hover:bg-amber-700">
              {submitting && <Spinner size="sm" className="text-white" />} Create Admin
            </button>
          </div>
        </form>
      </Modal>

      {/* Review Decision Modal */}
      <Modal
        open={Boolean(reviewModal)}
        onClose={() => setReviewModal(null)}
        title={`Review ${reviewModal?.type === 'SKILL' ? 'Skill' : 'Certificate'}`}
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Submission: <strong>{reviewModal?.item?.skillName || reviewModal?.item?.certificateName}</strong> by{' '}
            <strong>{reviewModal?.item?.studentName}</strong>
          </p>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">Reviewer Notes / Feedback</label>
            <textarea
              rows={3}
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder="Optional feedback explaining approval or rejection..."
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div className="flex justify-end gap-2.5">
            <button
              disabled={submitting}
              onClick={() => submitReview('REJECTED')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
            >
              <X className="h-4 w-4" /> Reject
            </button>
            <button
              disabled={submitting}
              onClick={() => submitReview('VERIFIED')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              {submitting ? <Spinner size="sm" className="text-white" /> : <Check className="h-4 w-4" />} Approve &amp; Verify
            </button>
          </div>
        </div>
      </Modal>

      {/* Add Coding Question Modal */}
      <Modal open={questionModal} onClose={() => setQuestionModal(false)} title="Add Coding Question" maxWidth="max-w-2xl">
        <form onSubmit={handleCreateQuestion} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <input required placeholder="Title" value={qForm.title} onChange={(e) => setQForm({ ...qForm, title: e.target.value })} className="rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
            <input required placeholder="Slug (e.g. palindrome-check)" value={qForm.slug} onChange={(e) => setQForm({ ...qForm, slug: e.target.value })} className="rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
            <select value={qForm.difficulty} onChange={(e) => setQForm({ ...qForm, difficulty: e.target.value })} className="rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>
            <input required placeholder="Topic (e.g. Arrays)" value={qForm.topic} onChange={(e) => setQForm({ ...qForm, topic: e.target.value })} className="rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
          </div>
          <textarea required rows={2} placeholder="Problem Description" value={qForm.description} onChange={(e) => setQForm({ ...qForm, description: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
          <div className="grid gap-3 sm:grid-cols-2">
            <input required placeholder="Input Format" value={qForm.inputFormat} onChange={(e) => setQForm({ ...qForm, inputFormat: e.target.value })} className="rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
            <input required placeholder="Output Format" value={qForm.outputFormat} onChange={(e) => setQForm({ ...qForm, outputFormat: e.target.value })} className="rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
            <input required placeholder="Sample Input" value={qForm.sampleInput} onChange={(e) => setQForm({ ...qForm, sampleInput: e.target.value })} className="rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
            <input required placeholder="Sample Output" value={qForm.sampleOutput} onChange={(e) => setQForm({ ...qForm, sampleOutput: e.target.value })} className="rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
          </div>
          <textarea required rows={2} placeholder="Test Cases JSON" value={qForm.testCasesJson} onChange={(e) => setQForm({ ...qForm, testCasesJson: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-800" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setQuestionModal(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold">Cancel</button>
            <button type="submit" disabled={submitting} className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white">Save Question</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmState)}
        onClose={() => setConfirmState(null)}
        onConfirm={confirmState?.action}
        title={confirmState?.title || 'Confirm Action'}
        message={confirmState?.message || ''}
        confirmLabel={confirmState?.label || 'Confirm'}
      />
    </DashboardLayout>
  );
}
