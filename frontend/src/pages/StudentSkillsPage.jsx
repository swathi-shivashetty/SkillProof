import React, { useEffect, useState } from 'react';
import { Plus, Cpu, Edit3, Trash2, ExternalLink, FileText, ShieldAlert } from 'lucide-react';
import api, { getErrorMessage, resolveFileUrl } from '../api/client';
import DashboardLayout from '../components/DashboardLayout';
import { ConfirmDialog, EmptyState, Modal, PageLoader, Spinner, StatusBadge } from '../components/UI';
import { useToast } from '../context/ToastContext';

const DEFAULT_CATEGORIES = [
  'Programming Languages',
  'Web Development',
  'Database Management',
  'Cloud Computing',
  'Artificial Intelligence',
  'Data Science',
  'Networking',
  'Communication',
  'Problem Solving',
];

const PROFICIENCY_LEVELS = ['Beginner', 'Intermediate', 'Advanced', 'Expert'];

export default function StudentSkillsPage({ verificationView = false }) {
  const { showToast } = useToast();
  const [skills, setSkills] = useState([]);
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [catalog, setCatalog] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingSkill, setEditingSkill] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const [form, setForm] = useState({
    skillName: '',
    category: 'Programming Languages',
    proficiencyLevel: 'Intermediate',
    yearsOfExperience: '1.0',
    evidenceDescription: '',
    evidenceUrl: '',
    evidenceFile: null,
  });

  const loadData = async () => {
    try {
      const [skillsRes, catRes] = await Promise.all([
        api.get('/api/skills'),
        api.get('/api/skills/catalog'),
      ]);
      setSkills(skillsRes.data || []);
      if (catRes.data?.categories?.length) setCategories(catRes.data.categories);
      if (catRes.data?.skills) setCatalog(catRes.data.skills);
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to load skills'), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openCreateModal = () => {
    setEditingSkill(null);
    setForm({
      skillName: '',
      category: categories[0] || 'Programming Languages',
      proficiencyLevel: 'Intermediate',
      yearsOfExperience: '1.0',
      evidenceDescription: '',
      evidenceUrl: '',
      evidenceFile: null,
    });
    setModalOpen(true);
  };

  const openEditModal = (skill) => {
    setEditingSkill(skill);
    setForm({
      skillName: skill.skillName,
      category: skill.category,
      proficiencyLevel: skill.proficiencyLevel,
      yearsOfExperience: String(skill.yearsOfExperience ?? 0),
      evidenceDescription: skill.evidenceDescription || '',
      evidenceUrl: skill.evidenceUrl || '',
      evidenceFile: null,
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('skillName', form.skillName);
      fd.append('category', form.category);
      fd.append('proficiencyLevel', form.proficiencyLevel);
      fd.append('yearsOfExperience', form.yearsOfExperience || '0');
      fd.append('evidenceDescription', form.evidenceDescription);
      fd.append('evidenceUrl', form.evidenceUrl);
      if (form.evidenceFile) fd.append('evidenceFile', form.evidenceFile);

      if (editingSkill) {
        fd.append('resubmitForVerification', 'true');
        await api.put(`/api/skills/${editingSkill.id}`, fd);
        showToast('Skill updated and submitted for verification review.', 'success');
      } else {
        await api.post('/api/skills', fd);
        showToast('Skill added with Pending status awaiting admin verification.', 'success');
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to save skill'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/api/skills/${deleteTarget.id}`);
      showToast('Skill removed.', 'success');
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to delete skill'), 'error');
    }
  };

  const filtered = skills.filter((s) => statusFilter === 'ALL' || s.verificationStatus === statusFilter);

  return (
    <DashboardLayout title={verificationView ? 'Skill Verification Status' : 'My Skills'}>
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
            {verificationView ? 'Skill Verification Queue & Badges' : 'Technical & Soft Skills'}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            New skills start as <strong>Pending Review</strong> until an administrator verifies your supporting evidence.
          </p>
        </div>
        <button
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition"
        >
          <Plus className="h-4 w-4" /> Submit Skill for Verification
        </button>
      </div>

      {/* Notice banner */}
      <div className="mb-6 flex items-start gap-3 rounded-2xl border border-indigo-200 bg-indigo-50/70 p-4 text-sm text-indigo-900 dark:border-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-200">
        <ShieldAlert className="h-5 w-5 shrink-0 text-indigo-600 dark:text-indigo-400 mt-0.5" />
        <p>
          Skills are never automatically marked verified upon submission. Attach GitHub links, project evidence, or documents so administrators can approve your verified badge.
        </p>
      </div>

      {/* Filter Pills */}
      <div className="mb-6 flex flex-wrap gap-2">
        {['ALL', 'VERIFIED', 'PENDING', 'REJECTED'].map((st) => (
          <button
            key={st}
            onClick={() => setStatusFilter(st)}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
              statusFilter === st
                ? 'bg-indigo-600 text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            {st === 'ALL' ? `All (${skills.length})` : `${st} (${skills.filter((s) => s.verificationStatus === st).length})`}
          </button>
        ))}
      </div>

      {loading ? (
        <PageLoader />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Cpu}
          title="No skills found"
          description="Add your programming, cloud, web, or soft skills along with evidence to request verification."
          actionLabel="Add Your First Skill"
          onAction={openCreateModal}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((skill) => (
            <div
              key={skill.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">{skill.skillName}</h3>
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {skill.category} &bull; {skill.proficiencyLevel} &bull; {skill.yearsOfExperience} yrs
                    </p>
                  </div>
                  <StatusBadge status={skill.verificationStatus} />
                </div>

                {skill.evidenceDescription && (
                  <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">{skill.evidenceDescription}</p>
                )}

                <div className="mt-3 flex flex-wrap gap-2">
                  {skill.evidenceUrl && (
                    <a
                      href={skill.evidenceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-indigo-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-indigo-400"
                    >
                      Evidence Link <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  {skill.evidenceFileUrl && (
                    <a
                      href={resolveFileUrl(skill.evidenceFileUrl)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-blue-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-blue-400"
                    >
                      <FileText className="h-3 w-3" /> Uploaded Evidence
                    </a>
                  )}
                </div>

                {skill.reviewerNotes && (
                  <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-300">
                    <strong>Reviewer Note:</strong> {skill.reviewerNotes}
                  </div>
                )}
              </div>

              <div className="mt-4 flex justify-end gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                <button
                  onClick={() => openEditModal(skill)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Edit3 className="h-3.5 w-3.5" /> Edit / Resubmit
                </button>
                <button
                  onClick={() => setDeleteTarget(skill)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:bg-rose-950/50 dark:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingSkill ? `Update ${editingSkill.skillName}` : 'Add Skill & Submit for Verification'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {!editingSkill && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">Skill Name *</label>
              <input
                list="skill-catalog-list"
                required
                value={form.skillName}
                onChange={(e) => {
                  const val = e.target.value;
                  const match = catalog.find((c) => c.name.toLowerCase() === val.toLowerCase());
                  setForm((prev) => ({
                    ...prev,
                    skillName: val,
                    category: match ? match.category : prev.category,
                  }));
                }}
                placeholder="e.g. Java, React.js, Docker, MySQL"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <datalist id="skill-catalog-list">
                {catalog.map((c) => (
                  <option key={c.id} value={c.name} />
                ))}
              </datalist>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-1">
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">Category *</label>
              <select
                disabled={Boolean(editingSkill)}
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">Proficiency *</label>
              <select
                value={form.proficiencyLevel}
                onChange={(e) => setForm({ ...form, proficiencyLevel: e.target.value })}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {PROFICIENCY_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>{lvl}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">Years Exp *</label>
              <input
                type="number"
                step="0.5"
                min="0"
                max="20"
                required
                value={form.yearsOfExperience}
                onChange={(e) => setForm({ ...form, yearsOfExperience: e.target.value })}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">Supporting Evidence Description *</label>
            <textarea
              rows={3}
              required
              value={form.evidenceDescription}
              onChange={(e) => setForm({ ...form, evidenceDescription: e.target.value })}
              placeholder="Explain projects built, coursework, or practical experience proving this skill..."
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">Evidence URL (GitHub / Portfolio / Demo)</label>
            <input
              type="url"
              value={form.evidenceUrl}
              onChange={(e) => setForm({ ...form, evidenceUrl: e.target.value })}
              placeholder="https://github.com/..."
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">Upload Evidence Document (PDF / PNG / JPG, max 5MB)</label>
            <input
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.webp"
              onChange={(e) => setForm({ ...form, evidenceFile: e.target.files?.[0] || null })}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">
              {saving && <Spinner size="sm" className="text-white" />}
              Submit for Verification
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Skill"
        message={`Are you sure you want to remove "${deleteTarget?.skillName}" from your skills list?`}
        confirmLabel="Delete Skill"
      />
    </DashboardLayout>
  );
}
