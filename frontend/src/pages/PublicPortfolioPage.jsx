import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ShieldCheck,
  BadgeCheck,
  Copy,
  Share2,
  Download,
  Github,
  Linkedin,
  Globe,
  ExternalLink,
  FolderGit2,
  Award,
  Trophy,
  ArrowLeft,
} from 'lucide-react';
import api, { resolveFileUrl } from '../api/client';
import { PageLoader, StatusBadge } from '../components/UI';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';

export default function PublicPortfolioPage() {
  const { username } = useParams();
  const { showToast } = useToast();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    setLoading(true);
    setNotFound(false);
    api.get(`/api/public/students/${username}`)
      .then((res) => setData(res.data))
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [username]);

  const profileUrl = window.location.href;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(profileUrl);
      showToast('Public profile link copied to clipboard!', 'success');
    } catch {
      showToast('Failed to copy link', 'error');
    }
  };

  const shareProfile = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${data?.student?.fullName} — SkillProof Portfolio`,
          url: profileUrl,
        });
        return;
      } catch {
        // fallback to copy
      }
    }
    copyLink();
  };

  const downloadResume = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center">
        <PageLoader label="Loading verified student portfolio..." />
      </div>
    );
  }

  if (notFound || !data) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center px-4 text-center">
        <ShieldCheck className="h-12 w-12 text-slate-400" />
        <h1 className="mt-4 text-2xl font-extrabold text-slate-900 dark:text-white">Portfolio Not Found</h1>
        <p className="mt-2 text-sm text-slate-500">No active student portfolio exists at /student/{username}.</p>
        <Link to="/" className="mt-6 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700">
          Return Home
        </Link>
      </div>
    );
  }

  const { student, skills = [], projects = [], certificates = [], achievements = [], passedAssessmentsCount = 0 } = data;
  const verifiedSkills = skills.filter((s) => s.verificationStatus === 'VERIFIED');

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 py-8 px-4">
      <div className="mx-auto max-w-5xl space-y-8">
        {/* Top Action Bar */}
        <div className="no-print flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link to={user ? (user.role === 'ADMIN' ? '/admin' : '/dashboard') : '/'} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200">
              <ArrowLeft className="h-3.5 w-3.5" /> {user ? 'Back to Dashboard' : 'SkillProof Home'}
            </Link>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 dark:text-indigo-400">
              <ShieldCheck className="h-4 w-4" /> SkillProof Verified Dossier
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            <button onClick={copyLink} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200">
              <Copy className="h-3.5 w-3.5" /> Copy Profile Link
            </button>
            <button onClick={shareProfile} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200">
              <Share2 className="h-3.5 w-3.5" /> Share Profile
            </button>
            <button onClick={downloadResume} className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700">
              <Download className="h-3.5 w-3.5" /> Download Resume
            </button>
          </div>
        </div>

        {/* Profile Header Card */}
        <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col sm:flex-row items-start gap-6">
            {student.profilePictureUrl ? (
              <img src={resolveFileUrl(student.profilePictureUrl)} alt={student.fullName} className="h-24 w-24 rounded-2xl object-cover ring-4 ring-indigo-50 dark:ring-indigo-950" />
            ) : (
              <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-3xl font-extrabold text-white">
                {student.fullName?.charAt(0)?.toUpperCase()}
              </div>
            )}

            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">{student.fullName}</h1>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                  <BadgeCheck className="h-4 w-4" /> {verifiedSkills.length} Verified Skills
                </span>
              </div>
              <p className="mt-1 text-sm font-medium text-slate-500 dark:text-slate-400">
                {student.department} &bull; {student.collegeName} &bull; {student.yearOfStudy}
                {student.graduationYear ? ` • Class of ${student.graduationYear}` : ''}
              </p>
              {student.bio && (
                <p className="mt-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300">{student.bio}</p>
              )}

              <div className="mt-4 flex flex-wrap gap-2">
                {student.githubUrl && (
                  <a href={student.githubUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                    <Github className="h-3.5 w-3.5" /> GitHub
                  </a>
                )}
                {student.linkedinUrl && (
                  <a href={student.linkedinUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                    <Linkedin className="h-3.5 w-3.5 text-blue-600" /> LinkedIn
                  </a>
                )}
                {student.portfolioUrl && (
                  <a href={student.portfolioUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                    <Globe className="h-3.5 w-3.5 text-cyan-600" /> Website
                  </a>
                )}
              </div>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3 border-t border-slate-100 pt-5 dark:border-slate-800 text-center">
            <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50">
              <p className="text-xl font-extrabold text-indigo-600 dark:text-indigo-400">{verifiedSkills.length}</p>
              <p className="text-xs font-medium text-slate-500">Verified Skills</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50">
              <p className="text-xl font-extrabold text-blue-600 dark:text-blue-400">{projects.length}</p>
              <p className="text-xs font-medium text-slate-500">Public Projects</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50">
              <p className="text-xl font-extrabold text-cyan-600 dark:text-cyan-400">{certificates.length}</p>
              <p className="text-xs font-medium text-slate-500">Verified Certificates</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50">
              <p className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400">{passedAssessmentsCount}</p>
              <p className="text-xs font-medium text-slate-500">Coding Challenges Passed</p>
            </div>
          </div>
        </section>

        {/* Skills */}
        <section>
          <h2 className="mb-4 text-xl font-extrabold text-slate-900 dark:text-white">Skills &amp; Verification</h2>
          {skills.length === 0 ? (
            <p className="text-sm text-slate-500">No skills added yet.</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {skills.map((s) => (
                <div key={s.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-slate-900 dark:text-white">{s.name}</h3>
                      <p className="text-xs text-slate-500">{s.category} &bull; {s.proficiencyLevel}</p>
                    </div>
                    <StatusBadge status={s.verificationStatus} />
                  </div>
                  {s.evidenceUrl && (
                    <a href={s.evidenceUrl} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400">
                      Evidence Link <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Projects */}
        <section>
          <h2 className="mb-4 flex items-center gap-2 text-xl font-extrabold text-slate-900 dark:text-white">
            <FolderGit2 className="h-5 w-5 text-indigo-600" /> Projects
          </h2>
          {projects.length === 0 ? (
            <p className="text-sm text-slate-500">No public projects showcased yet.</p>
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              {projects.map((p) => (
                <div key={p.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                  <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                    {p.category}
                  </span>
                  <h3 className="mt-2 text-lg font-bold text-slate-900 dark:text-white">{p.title}</h3>
                  <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">{p.description}</p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {p.technologies?.split(',').filter(Boolean).map((t) => (
                      <span key={t} className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">{t.trim()}</span>
                    ))}
                  </div>
                  <div className="mt-4 flex gap-3">
                    {p.githubUrl && (
                      <a href={p.githubUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-indigo-600 dark:text-slate-300">
                        <Github className="h-3.5 w-3.5" /> Repository
                      </a>
                    )}
                    {p.liveDemoUrl && (
                      <a href={p.liveDemoUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400">
                        <ExternalLink className="h-3.5 w-3.5" /> Live Demo
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Certificates & Achievements */}
        <div className="grid gap-6 md:grid-cols-2">
          <section>
            <h2 className="mb-4 flex items-center gap-2 text-xl font-extrabold text-slate-900 dark:text-white">
              <Award className="h-5 w-5 text-cyan-600" /> Verified Certificates
            </h2>
            {certificates.length === 0 ? (
              <p className="text-sm text-slate-500">No verified certificates yet.</p>
            ) : (
              <div className="space-y-3">
                {certificates.map((c) => (
                  <div key={c.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-bold text-slate-900 dark:text-white">{c.certificateName}</h3>
                        <p className="text-xs text-slate-500">{c.issuingOrganization} &bull; Issued {c.issueDate}</p>
                      </div>
                      <StatusBadge status={c.verificationStatus} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section>
            <h2 className="mb-4 flex items-center gap-2 text-xl font-extrabold text-slate-900 dark:text-white">
              <Trophy className="h-5 w-5 text-amber-500" /> Achievements
            </h2>
            {achievements.length === 0 ? (
              <p className="text-sm text-slate-500">No achievements added yet.</p>
            ) : (
              <div className="space-y-3">
                {achievements.map((a) => (
                  <div key={a.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <span className="text-[11px] font-bold uppercase text-indigo-600 dark:text-indigo-400">{a.category}</span>
                    <h3 className="mt-1 font-bold text-slate-900 dark:text-white">{a.title}</h3>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{a.description}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
