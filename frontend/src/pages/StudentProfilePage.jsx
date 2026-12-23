import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Camera, ExternalLink, Save } from 'lucide-react';
import api, { getErrorMessage, resolveFileUrl } from '../api/client';
import DashboardLayout from '../components/DashboardLayout';
import { PageLoader, Spinner } from '../components/UI';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function StudentProfilePage() {
  const { updateUserSession } = useAuth();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    collegeName: '',
    department: '',
    yearOfStudy: '',
    username: '',
    graduationYear: '',
    bio: '',
    technicalSkills: '',
    softSkills: '',
    githubUrl: '',
    linkedinUrl: '',
    portfolioUrl: '',
    profilePictureUrl: '',
  });

  useEffect(() => {
    api.get('/api/students/me')
      .then((res) => {
        const { user, profile } = res.data;
        setForm({
          fullName: user.fullName || '',
          email: user.email || '',
          collegeName: user.collegeName || '',
          department: user.department || '',
          yearOfStudy: user.yearOfStudy || '',
          username: profile.username || '',
          graduationYear: profile.graduationYear || '',
          bio: profile.bio || '',
          technicalSkills: profile.technicalSkills || '',
          softSkills: profile.softSkills || '',
          githubUrl: profile.githubUrl || '',
          linkedinUrl: profile.linkedinUrl || '',
          portfolioUrl: profile.portfolioUrl || '',
          profilePictureUrl: profile.profilePictureUrl || '',
        });
      })
      .finally(() => setLoading(false));
  }, []);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    setUploadingAvatar(true);
    try {
      const res = await api.post('/api/students/me/avatar', fd);
      setForm((prev) => ({ ...prev, profilePictureUrl: res.data.profilePictureUrl }));
      updateUserSession({ profilePictureUrl: res.data.profilePictureUrl });
      showToast('Profile picture updated!', 'success');
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to upload profile picture'), 'error');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        fullName: form.fullName,
        collegeName: form.collegeName,
        department: form.department,
        yearOfStudy: form.yearOfStudy,
        username: form.username,
        graduationYear: form.graduationYear ? Number(form.graduationYear) : null,
        bio: form.bio,
        technicalSkills: form.technicalSkills,
        softSkills: form.softSkills,
        githubUrl: form.githubUrl,
        linkedinUrl: form.linkedinUrl,
        portfolioUrl: form.portfolioUrl,
      };
      const res = await api.put('/api/students/me', payload);
      updateUserSession({
        fullName: res.data.user.fullName,
        collegeName: res.data.user.collegeName,
        department: res.data.user.department,
        username: res.data.profile.username,
      });
      showToast('Profile updated successfully!', 'success');
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not update profile'), 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="My Profile">
        <PageLoader />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="My Profile">
      <div className="mx-auto max-w-4xl space-y-6">
        {/* Header Card with Avatar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-4">
            <div className="relative">
              {form.profilePictureUrl ? (
                <img
                  src={resolveFileUrl(form.profilePictureUrl)}
                  alt={form.fullName}
                  className="h-20 w-20 rounded-full object-cover ring-4 ring-indigo-50 dark:ring-indigo-950"
                />
              ) : (
                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-indigo-600 text-2xl font-extrabold text-white">
                  {form.fullName?.charAt(0)?.toUpperCase() || 'S'}
                </div>
              )}
              <label className="absolute -bottom-1 -right-1 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white text-indigo-600 shadow-md ring-1 ring-slate-200 hover:bg-indigo-50 dark:bg-slate-800 dark:text-indigo-400 dark:ring-slate-700">
                {uploadingAvatar ? <Spinner size="sm" /> : <Camera className="h-4 w-4" />}
                <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={handleAvatarUpload} />
              </label>
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">{form.fullName}</h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">{form.email}</p>
              <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">Public URL: /student/{form.username}</p>
            </div>
          </div>

          {form.username && (
            <Link
              to={`/student/${form.username}`}
              className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-300"
            >
              Preview Public Profile <ExternalLink className="h-4 w-4" />
            </Link>
          )}
        </div>

        {/* Profile Form */}
        <form onSubmit={handleSubmit} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">Full Name *</label>
              <input name="fullName" required value={form.fullName} onChange={handleChange} className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">Email (Account Identifier)</label>
              <input disabled value={form.email} className="w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-800/40" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">College *</label>
              <input name="collegeName" required value={form.collegeName} onChange={handleChange} className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">Department *</label>
              <input name="department" required value={form.department} onChange={handleChange} className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">Year of Study</label>
              <input name="yearOfStudy" value={form.yearOfStudy} onChange={handleChange} className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">Graduation Year</label>
              <input type="number" name="graduationYear" min="2020" max="2035" value={form.graduationYear} onChange={handleChange} placeholder="e.g. 2026" className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">Public Portfolio Username</label>
              <input name="username" required value={form.username} onChange={handleChange} placeholder="e.g. your-username" className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">Professional Bio</label>
            <textarea name="bio" rows={3} value={form.bio} onChange={handleChange} placeholder="Summarize your strengths, interests, and career goals..." className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">Technical Skills Summary</label>
              <input name="technicalSkills" value={form.technicalSkills} onChange={handleChange} placeholder="Java, Spring Boot, React, MySQL" className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">Soft Skills Summary</label>
              <input name="softSkills" value={form.softSkills} onChange={handleChange} placeholder="Communication, Leadership, Problem Solving" className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">GitHub URL</label>
              <input type="url" name="githubUrl" value={form.githubUrl} onChange={handleChange} placeholder="https://github.com/..." className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">LinkedIn URL</label>
              <input type="url" name="linkedinUrl" value={form.linkedinUrl} onChange={handleChange} placeholder="https://linkedin.com/in/..." className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">Personal Portfolio URL</label>
              <input type="url" name="portfolioUrl" value={form.portfolioUrl} onChange={handleChange} placeholder="https://yoursite.dev" className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60 transition"
            >
              {saving ? <Spinner size="sm" className="text-white" /> : <Save className="h-4 w-4" />}
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}
