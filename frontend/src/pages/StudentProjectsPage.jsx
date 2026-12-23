import React, { useEffect, useState } from 'react';
import { Plus, FolderGit2, Edit3, Trash2, ExternalLink, Github, FileText } from 'lucide-react';
import api, { getErrorMessage, resolveFileUrl } from '../api/client';
import DashboardLayout from '../components/DashboardLayout';
import { ConfirmDialog, EmptyState, Modal, PageLoader, Spinner } from '../components/UI';
import { useToast } from '../context/ToastContext';

const INITIAL_FORM = {
  title: '',
  description: '',
  category: 'Web Development',
  technologies: '',
  startDate: '',
  completionDate: '',
  githubUrl: '',
  liveDemoUrl: '',
  isPublic: true,
  image: null,
  document: null,
};

export default function StudentProjectsPage() {
  const { showToast } = useToast();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);

  const loadProjects = async () => {
    try {
      const res = await api.get('/api/projects');
      setProjects(res.data || []);
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to load projects'), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProjects();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm(INITIAL_FORM);
    setModalOpen(true);
  };

  const openEdit = (p) => {
    setEditing(p);
    setForm({
      title: p.title || '',
      description: p.description || '',
      category: p.category || 'Web Development',
      technologies: p.technologies || '',
      startDate: p.startDate || '',
      completionDate: p.completionDate || '',
      githubUrl: p.githubUrl || '',
      liveDemoUrl: p.liveDemoUrl || '',
      isPublic: p.isPublic !== false,
      image: null,
      document: null,
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('title', form.title);
      fd.append('description', form.description);
      fd.append('category', form.category);
      fd.append('technologies', form.technologies);
      if (form.startDate) fd.append('startDate', form.startDate);
      if (form.completionDate) fd.append('completionDate', form.completionDate);
      if (form.githubUrl) fd.append('githubUrl', form.githubUrl);
      if (form.liveDemoUrl) fd.append('liveDemoUrl', form.liveDemoUrl);
      fd.append('isPublic', String(form.isPublic));
      if (form.image) fd.append('image', form.image);
      if (form.document) fd.append('document', form.document);

      if (editing) {
        await api.put(`/api/projects/${editing.id}`, fd);
        showToast('Project updated!', 'success');
      } else {
        await api.post('/api/projects', fd);
        showToast('Project added to your portfolio!', 'success');
      }
      setModalOpen(false);
      await loadProjects();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to save project'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/api/projects/${deleteTarget.id}`);
      showToast('Project deleted.', 'success');
      setDeleteTarget(null);
      await loadProjects();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to delete project'), 'error');
    }
  };

  return (
    <DashboardLayout title="My Projects">
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">Project Portfolio</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Showcase real-world builds with source links, screenshots, and supporting documents.
          </p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition"
        >
          <Plus className="h-4 w-4" /> Add Project
        </button>
      </div>

      {loading ? (
        <PageLoader />
      ) : projects.length === 0 ? (
        <EmptyState
          icon={FolderGit2}
          title="No projects uploaded yet"
          description="Add your academic, hackathon, or personal projects so recruiters can inspect your engineering work."
          actionLabel="Add First Project"
          onAction={openCreate}
        />
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {projects.map((p) => (
            <div
              key={p.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              {p.imageUrl ? (
                <img src={resolveFileUrl(p.imageUrl)} alt={p.title} className="h-44 w-full object-cover" />
              ) : (
                <div className="flex h-36 items-center justify-center bg-gradient-to-br from-indigo-50 to-cyan-50 dark:from-indigo-950/60 dark:to-slate-800">
                  <FolderGit2 className="h-10 w-10 text-indigo-500" />
                </div>
              )}

              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                      {p.category}
                    </span>
                    <span className="text-[11px] font-medium text-slate-400">
                      {p.isPublic ? 'Public' : 'Private'}
                    </span>
                  </div>
                  <h3 className="mt-2.5 text-lg font-bold text-slate-900 dark:text-white">{p.title}</h3>
                  <p className="mt-1.5 text-sm text-slate-600 line-clamp-3 dark:text-slate-300">{p.description}</p>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {p.technologies?.split(',').filter(Boolean).map((tech) => (
                      <span
                        key={tech}
                        className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                      >
                        {tech.trim()}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-5 space-y-3 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <div className="flex flex-wrap gap-2">
                    {p.githubUrl && (
                      <a href={p.githubUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200">
                        <Github className="h-3.5 w-3.5" /> GitHub
                      </a>
                    )}
                    {p.liveDemoUrl && (
                      <a href={p.liveDemoUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-950 dark:text-indigo-300">
                        <ExternalLink className="h-3.5 w-3.5" /> Live Demo
                      </a>
                    )}
                    {p.documentUrl && (
                      <a href={resolveFileUrl(p.documentUrl)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 dark:bg-blue-950 dark:text-blue-300">
                        <FileText className="h-3.5 w-3.5" /> Docs
                      </a>
                    )}
                  </div>

                  <div className="flex justify-end gap-2">
                    <button onClick={() => openEdit(p)} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300">
                      <Edit3 className="h-3.5 w-3.5" /> Edit
                    </button>
                    <button onClick={() => setDeleteTarget(p)} className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:bg-rose-950/60 dark:text-rose-300">
                      <Trash2 className="h-3.5 w-3.5" /> Delete
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Project' : 'Add New Project'} maxWidth="max-w-2xl">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">Project Title *</label>
              <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Smart Campus Tracker" className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">Category *</label>
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white">
                {['Web Development', 'Mobile App', 'AI / Machine Learning', 'Cloud & DevOps', 'Data Science', 'Systems / Embedded', 'Other'].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">Description *</label>
            <textarea required rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Describe the problem solved, architecture, and impact..." className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">Technologies Used (comma-separated) *</label>
            <input required value={form.technologies} onChange={(e) => setForm({ ...form, technologies: e.target.value })} placeholder="React.js, Spring Boot, MySQL, Tailwind CSS" className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">Start Date</label>
              <input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">Completion Date</label>
              <input type="date" value={form.completionDate} onChange={(e) => setForm({ ...form, completionDate: e.target.value })} className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">GitHub Repository URL</label>
              <input type="url" value={form.githubUrl} onChange={(e) => setForm({ ...form, githubUrl: e.target.value })} placeholder="https://github.com/..." className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">Live Project URL</label>
              <input type="url" value={form.liveDemoUrl} onChange={(e) => setForm({ ...form, liveDemoUrl: e.target.value })} placeholder="https://demo.example.com" className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">Project Image (PNG / JPG / WEBP)</label>
              <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => setForm({ ...form, image: e.target.files?.[0] || null })} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">Supporting Document (PDF / Image)</label>
              <input type="file" accept=".pdf,.png,.jpg,.jpeg" onChange={(e) => setForm({ ...form, document: e.target.files?.[0] || null })} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800" />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
            <input type="checkbox" checked={form.isPublic} onChange={(e) => setForm({ ...form, isPublic: e.target.checked })} className="h-4 w-4 rounded border-slate-300 text-indigo-600" />
            Showcase this project on my public portfolio
          </label>

          <div className="flex justify-end gap-2.5 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">
              {saving && <Spinner size="sm" className="text-white" />}
              {editing ? 'Update Project' : 'Save Project'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Project"
        message={`Are you sure you want to permanently delete "${deleteTarget?.title}"?`}
        confirmLabel="Delete Project"
      />
    </DashboardLayout>
  );
}
