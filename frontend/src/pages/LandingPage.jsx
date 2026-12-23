import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  ArrowRight,
  BadgeCheck,
  FolderGit2,
  Award,
  Code2,
  UserCheck,
  SearchCheck,
  Sun,
  Moon,
  Sparkles,
  CheckCircle2,
  Mail,
  MapPin,
  Users,
  Lock,
} from 'lucide-react';
import api from '../api/client';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';

export default function LandingPage() {
  const { darkMode, toggleTheme } = useTheme();
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [statsError, setStatsError] = useState(false);

  useEffect(() => {
    api.get('/api/public/stats')
      .then((res) => setStats(res.data))
      .catch(() => setStatsError(true));
  }, []);

  const features = [
    {
      icon: BadgeCheck,
      title: 'Skill Verification',
      desc: 'Submit technical and soft skills backed by GitHub evidence and documents for formal admin verification.',
      color: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400',
    },
    {
      icon: FolderGit2,
      title: 'Project Portfolio',
      desc: 'Showcase engineering projects with tech tags, architecture docs, screenshots, GitHub repos, and live demo links.',
      color: 'bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400',
    },
    {
      icon: Award,
      title: 'Certificate Management',
      desc: 'Upload PDF or image certifications with credential IDs and issuer verification URLs in a clean gallery.',
      color: 'bg-cyan-50 text-cyan-600 dark:bg-cyan-950/60 dark:text-cyan-400',
    },
    {
      icon: Code2,
      title: 'Coding Assessments',
      desc: 'Solve Easy, Medium, and Hard challenges in C, C++, Java, and Python powered by Judge0 execution.',
      color: 'bg-violet-50 text-violet-600 dark:bg-violet-950/60 dark:text-violet-400',
    },
    {
      icon: UserCheck,
      title: 'Student Profiles',
      desc: 'Maintain an academic profile with social links, achievements timeline, and real-time completion tracking.',
      color: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400',
    },
    {
      icon: SearchCheck,
      title: 'Recruiter Discovery',
      desc: 'Share a clean public portfolio URL with verified skill badges, project proof, and downloadable resumes.',
      color: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400',
    },
  ];

  const steps = [
    { step: '01', title: 'Create an account', desc: 'Sign up with your college details, department, and student ID.' },
    { step: '02', title: 'Add your skills', desc: 'Select skill categories, proficiency levels, and years of experience.' },
    { step: '03', title: 'Upload evidence', desc: 'Attach projects, certificates, GitHub links, and achievement records.' },
    { step: '04', title: 'Verify your abilities', desc: 'Pass coding assessments and receive admin verification badges.' },
    { step: '05', title: 'Showcase your profile', desc: 'Share your public /student/username link with recruiters.' },
  ];

  const sampleTestimonials = [
    {
      quote: 'Instead of listing 15 buzzwords on a PDF resume, SkillProof let me share verified Java and Spring Boot projects directly with campus recruiters.',
      name: 'Aarav K. (Sample Student)',
      role: 'Final Year CSE Student',
    },
    {
      quote: 'Having coding assessment scores alongside verified certificates saves our technical screening team hours during internship drives.',
      name: 'Priya S. (Sample Reviewer)',
      role: 'Campus Hiring Lead',
    },
    {
      quote: 'Our department faculty can review student skill submissions and keep institutional portfolios trustworthy and organized.',
      name: 'Dr. Ramesh N. (Sample Faculty)',
      role: 'Training & Placement Coordinator',
    },
  ];

  const statItems = [
    { label: 'Registered Students', value: stats ? stats.registeredStudents : (statsError ? '—' : '...') },
    { label: 'Verified Skills', value: stats ? stats.verifiedSkills : (statsError ? '—' : '...') },
    { label: 'Projects Uploaded', value: stats ? stats.projectsUploaded : (statsError ? '—' : '...') },
    { label: 'Certificates Earned', value: stats ? stats.certificatesEarned : (statsError ? '—' : '...') },
  ];

  return (
    <div id="home" className="min-h-screen bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Navigation */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/90">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/25">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <span className="text-xl font-extrabold tracking-tight">
              Skill<span className="text-indigo-600 dark:text-indigo-400">Proof</span>
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a href="#home" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition">Home</a>
            <a href="#features" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition">Features</a>
            <a href="#how-it-works" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition">How It Works</a>
            <a href="#about" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition">About</a>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              onClick={toggleTheme}
              aria-label="Toggle Dark Mode"
              className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {darkMode ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
            </button>

            {user ? (
              <Link
                to={user.role === 'ADMIN' ? '/admin' : '/dashboard'}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition"
              >
                Dashboard <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 transition"
                >
                  <Users className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  User Login
                </Link>
                <Link
                  to="/admin/login"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-sm font-semibold text-amber-800 hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-300 dark:hover:bg-amber-950 transition"
                >
                  <Lock className="h-4 w-4" />
                  Admin Login
                </Link>
                <Link
                  to="/register"
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition"
                >
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-100 bg-gradient-to-b from-indigo-50/70 via-white to-white py-20 sm:py-28 dark:border-slate-900 dark:from-indigo-950/30 dark:via-slate-950 dark:to-slate-950">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-indigo-700 shadow-sm dark:border-indigo-800 dark:bg-slate-900 dark:text-indigo-300">
                <Sparkles className="h-3.5 w-3.5 text-cyan-500" />
                Verified Student Talent &amp; Portfolio Platform
              </div>
              <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl dark:text-white leading-[1.1]">
                Don&apos;t Just List Your Skills.{' '}
                <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-cyan-500 bg-clip-text text-transparent">
                  Prove Them.
                </span>
              </h1>
              <p className="mt-6 max-w-2xl text-lg leading-relaxed text-slate-600 dark:text-slate-300">
                SkillProof helps students showcase their real-world abilities through verified projects, certificates, coding assessments, and achievements.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 text-base font-semibold text-white shadow-lg shadow-indigo-500/25 hover:bg-indigo-700 transition"
                >
                  Create Student Account <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3.5 text-base font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 transition"
                >
                  <Users className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  User Login
                </Link>
                <Link
                  to="/admin/login"
                  className="inline-flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-5 py-3.5 text-base font-semibold text-amber-800 hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-300 dark:hover:bg-amber-950 transition"
                >
                  <Lock className="h-4 w-4" />
                  Admin Login
                </Link>
              </div>
            </div>

            {/* Generic Platform Overview Card */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm">
                      <ShieldCheck className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="font-bold text-slate-900 dark:text-white">SkillProof Platform</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">Role-Based Skill Verification System</p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                    <BadgeCheck className="h-3.5 w-3.5" /> Secure Access
                  </span>
                </div>

                <div className="mt-4 space-y-3">
                  {[
                    { skill: 'Student Skill & Project Portfolios', status: 'User Portal', badge: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300' },
                    { skill: 'Certificate & Evidence Reviews', status: 'Admin Verified', badge: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' },
                    { skill: 'Coding Assessments & Performance', status: 'Tracked Live', badge: 'bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300' },
                  ].map((row) => (
                    <div key={row.skill} className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-800/50">
                      <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">{row.skill}</span>
                      <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${row.badge}`}>
                        {row.status}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-4 flex items-center justify-between rounded-xl bg-slate-900 px-4 py-3 text-xs text-slate-200 dark:bg-slate-950">
                  <span>Protected by JWT Auth &amp; MySQL 8.0</span>
                  <CheckCircle2 className="h-4 w-4 text-cyan-400" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Live Database Statistics Section */}
      <section className="border-b border-slate-100 bg-slate-50/70 py-12 dark:border-slate-900 dark:bg-slate-900/40">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 gap-6 lg:grid-cols-4">
            {statItems.map((item) => (
              <div
                key={item.label}
                className="rounded-2xl border border-slate-200/80 bg-white p-6 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="text-3xl font-extrabold text-indigo-600 dark:text-indigo-400">{item.value}</div>
                <div className="mt-1 text-sm font-medium text-slate-600 dark:text-slate-400">{item.label}</div>
              </div>
            ))}
          </div>
          <p className="mt-4 text-center text-xs text-slate-400">
            Live platform metrics queried directly from the SkillProof MySQL database.
          </p>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Platform Capabilities
            </span>
            <h2 className="mt-2 text-3xl font-extrabold text-slate-900 sm:text-4xl dark:text-white">
              Everything Students Need to Build Credible Proof
            </h2>
            <p className="mt-3 text-base text-slate-600 dark:text-slate-400">
              Move beyond unverified resumes with structured evidence, admin-reviewed credentials, and live coding evaluations.
            </p>
          </div>

          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow-md transition dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className={`inline-flex h-12 w-12 items-center justify-center rounded-xl ${f.color}`}>
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">{f.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section id="how-it-works" className="border-y border-slate-100 bg-slate-50/70 py-20 dark:border-slate-900 dark:bg-slate-900/40">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-bold uppercase tracking-wider text-cyan-600 dark:text-cyan-400">
              Simple Workflow
            </span>
            <h2 className="mt-2 text-3xl font-extrabold text-slate-900 sm:text-4xl dark:text-white">
              How SkillProof Works
            </h2>
          </div>

          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
            {steps.map((s) => (
              <div
                key={s.step}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-xs font-bold text-white">
                  {s.step}
                </span>
                <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">{s.title}</h3>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl border border-slate-200 bg-gradient-to-br from-indigo-950 via-slate-900 to-slate-900 p-8 sm:p-12 text-white shadow-xl">
            <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">About SkillProof</span>
            <h2 className="mt-2 text-2xl sm:text-3xl font-extrabold">
              Bridging Academic Learning and Industry Trust
            </h2>
            <p className="mt-4 text-sm sm:text-base leading-relaxed text-slate-300">
              SkillProof is built for engineering colleges and students who want their technical skills to stand on verifiable proof rather than claims alone. By combining project artifacts, certificate reviews, standardized coding assessments, and faculty/admin verification into one shareable portfolio, students graduate with career-ready credibility.
            </p>
          </div>
        </div>
      </section>

      {/* Sample Testimonials */}
      <section className="border-t border-slate-100 bg-slate-50/70 py-20 dark:border-slate-900 dark:bg-slate-900/40">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
              Sample Content (Illustrative Examples)
            </span>
            <h2 className="mt-3 text-3xl font-extrabold text-slate-900 dark:text-white">
              Built for Students, Faculty &amp; Recruiters
            </h2>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {sampleTestimonials.map((t) => (
              <div
                key={t.name}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">&ldquo;{t.quote}&rdquo;</p>
                <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
                  <p className="text-sm font-bold text-slate-900 dark:text-white">{t.name}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{t.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-12 dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 md:grid-cols-3">
            <div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
                <span className="text-lg font-extrabold">SkillProof</span>
              </div>
              <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                Student Skill Verification &amp; Discovery Platform. Built with React, Spring Boot, and MySQL.
              </p>
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">Navigation</h4>
              <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
                <li><a href="#home" className="hover:text-indigo-600">Home</a></li>
                <li><a href="#features" className="hover:text-indigo-600">Features</a></li>
                <li><a href="#how-it-works" className="hover:text-indigo-600">How It Works</a></li>
                <li><Link to="/login" className="hover:text-indigo-600">User Login</Link></li>
                <li><Link to="/admin/login" className="hover:text-indigo-600">Admin Login</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">Contact</h4>
              <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
                <li className="flex items-center gap-2"><Mail className="h-4 w-4 text-indigo-500" /> support@skillproof.edu</li>
                <li className="flex items-center gap-2"><MapPin className="h-4 w-4 text-indigo-500" /> Department of Computer Science</li>
              </ul>
            </div>
          </div>
          <div className="mt-10 border-t border-slate-100 pt-6 text-center text-xs text-slate-400 dark:border-slate-900">
            &copy; {new Date().getFullYear()} SkillProof Platform. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
