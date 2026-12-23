import React, { useEffect, useState } from 'react';
import { Trophy, Plus, Trash2, ExternalLink, FileText, Calendar } from 'lucide-react';
import api, { getErrorMessage, resolveFileUrl } from '../api/client';
import DashboardLayout from '../components/DashboardLayout';
import { ConfirmDialog, EmptyState, Modal, PageLoader, Spinner } from '../components/UI';
import { useToast } from '../context/ToastContext';

const CATEGORIES = [
  'Hackathon',
  'Coding Competition',
  'Internship',
  'Workshop',
  'Technical Event',
  'Academic',
];

export default function StudentAchievementsPage() {
  const { showToast } = useToast();
  const [achievements, setAchievements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const [form, setForm] = useState({
    title: '',
    category: 'Hackathon',
    description: '',
    achievementDate: '',
    issuerOrEvent: '',
    evidenceUrl: '',
    evidenceFile: null,
  });

  const loadAchievements = async () => {
    try {
      const res = await api.get('/api/achievements');
      setAchievements(res.data || []);
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to load achievements'), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAchievements();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('title', form.title);
      fd.append('category', form.category);
      fd.append('description', form.description);
      if (form.achievementDate) fd.append('achievementDate', form.achievementDate);
      if (form.issuerOrEvent) fd.append('issuerOrEvent', form.issuerOrEvent);
      if (form.evidenceUrl) fd.append('evidenceUrl', form.evidenceUrl);
      if (form.evidenceFile) fd.append('evidenceFile', form.evidenceFile);

      await api.post('/api/achievements', fd);
      showToast('Achievement added to your timeline!', 'success');
      setModalOpen(false);
      setForm({
        title: '',
        category: 'Hackathon',
        description: '',
        achievementDate: '',
        issuerOrEvent: '',
        evidenceUrl: '',
        evidenceFile: null,
      });
      await loadAchievements();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to save achievement'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/api/achievements/${deleteTarget.id}`);
      showToast('Achievement deleted.', 'success');
      setDeleteTarget(null);
      await loadAchievements();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to delete achievement'), 'error');
    }
  };

  return (
    <DashboardLayout title="Achievements">
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">Achievements Timeline</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Document hackathons, internships, coding competitions, workshops, and academic honors.
          </p>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition"
        >
          <Plus className="h-4 w-4" /> Add Achievement
        </button>
      </div>

      {loading ? (
        <PageLoader />
      ) : achievements.length === 0 ? (
        <EmptyState
          icon={Trophy}
          title="No achievements logged yet"
          description="Highlight your hackathon wins, internships, and technical events with supporting proof."
          actionLabel="Add First Achievement"
          onAction={() => setModalOpen(true)}
        />
      ) : (
        <div className="relative pl-6 space-y-5 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-indigo-200 dark:before:bg-indigo-900">
          {achievements.map((a) => (
            <div key={a.id} className="relative">
              <div className="absolute -left-[22px] top-6 h-3.5 w-3.5 rounded-full border-2 border-white bg-indigo-600 ring-2 ring-indigo-200 dark:border-slate-950 dark:ring-indigo-900" />
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-violet-50 px-2.5 py-0.5 text-xs font-semibold text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                      {a.category}
                    </span>
                    {a.achievementDate && (
                      <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                        <Calendar className="h-3.5 w-3.5" /> {a.achievementDate}
                      </span>
                    )}
                    {a.issuerOrEvent && (
                      <span className="text-xs font-medium text-slate-500 dark:text-slate-400">• {a.issuerOrEvent}</span>
                    )}
                  </div>
                  <button
                    onClick={() => setDeleteTarget(a)}
                    className="rounded-lg bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100 dark:bg-rose-950/60 dark:text-rose-300"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <h3 className="mt-2.5 text-lg font-bold text-slate-900 dark:text-white">{a.title}</h3>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">{a.description}</p>

                {(a.evidenceUrl || a.evidenceFileUrl) && (
                  <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                    {a.evidenceUrl && (
                      <a href={a.evidenceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                        View Evidence Link <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    {a.evidenceFileUrl && (
                      <a href={resolveFileUrl(a.evidenceFileUrl)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                        <FileText className="h-3 w-3" /> Attached Proof
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Achievement">
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">Title *</label>
            <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. 1st Place - Smart Campus Hackathon" className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">Category *</label>
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white">
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">Date</label>
              <input type="date" value={form.achievementDate} onChange={(e) => setForm({ ...form, achievementDate: e.target.value })} className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">Organization / Event</label>
            <input value={form.issuerOrEvent} onChange={(e) => setForm({ ...form, issuerOrEvent: e.target.value })} placeholder="e.g. RGUKT Innovation Cell" className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">Description *</label>
            <textarea required rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Describe your contribution, rank, or outcome..." className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">Supporting Evidence URL</label>
            <input type="url" value={form.evidenceUrl} onChange={(e) => setForm({ ...form, evidenceUrl: e.target.value })} placeholder="https://..." className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">Upload Evidence File (PDF / Image)</label>
            <input type="file" accept=".pdf,.png,.jpg,.jpeg,.webp" onChange={(e) => setForm({ ...form, evidenceFile: e.target.files?.[0] || null })} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800" />
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">
              {saving && <Spinner size="sm" className="text-white" />}
              Save Achievement
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Achievement"
        message={`Remove "${deleteTarget?.title}" from your timeline?`}
        confirmLabel="Delete"
      />
    </DashboardLayout>
  );
}
