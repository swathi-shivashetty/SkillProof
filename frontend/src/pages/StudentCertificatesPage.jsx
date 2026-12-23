import React, { useEffect, useState } from 'react';
import { Award, Plus, Trash2, ExternalLink, Eye, FileText } from 'lucide-react';
import api, { getErrorMessage, resolveFileUrl } from '../api/client';
import DashboardLayout from '../components/DashboardLayout';
import { ConfirmDialog, EmptyState, Modal, PageLoader, Spinner, StatusBadge } from '../components/UI';
import { useToast } from '../context/ToastContext';

const ALLOWED_TYPES = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp'];
const MAX_SIZE_BYTES = 5 * 1024 * 1024;

export default function StudentCertificatesPage() {
  const { showToast } = useToast();
  const [certs, setCerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [previewCert, setPreviewCert] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    certificateName: '',
    issuingOrganization: '',
    issueDate: '',
    expiryDate: '',
    credentialId: '',
    verificationUrl: '',
    file: null,
  });

  const loadCerts = async () => {
    try {
      const res = await api.get('/api/certificates');
      setCerts(res.data || []);
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to load certificates'), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCerts();
  }, []);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!ALLOWED_TYPES.includes(file.type)) {
      showToast('Invalid file type. Only PDF, PNG, JPG, or WEBP files are allowed.', 'error');
      e.target.value = '';
      return;
    }
    if (file.size > MAX_SIZE_BYTES) {
      showToast('File size exceeds the 5MB limit.', 'error');
      e.target.value = '';
      return;
    }
    setForm((prev) => ({ ...prev, file }));
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!form.file) {
      showToast('Please select a certificate file (PDF or image).', 'error');
      return;
    }
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('certificateName', form.certificateName);
      fd.append('issuingOrganization', form.issuingOrganization);
      fd.append('issueDate', form.issueDate);
      if (form.expiryDate) fd.append('expiryDate', form.expiryDate);
      if (form.credentialId) fd.append('credentialId', form.credentialId);
      if (form.verificationUrl) fd.append('verificationUrl', form.verificationUrl);
      fd.append('file', form.file);

      await api.post('/api/certificates', fd);
      showToast('Certificate uploaded and queued for admin verification.', 'success');
      setModalOpen(false);
      setForm({
        certificateName: '',
        issuingOrganization: '',
        issueDate: '',
        expiryDate: '',
        credentialId: '',
        verificationUrl: '',
        file: null,
      });
      await loadCerts();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to upload certificate'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/api/certificates/${deleteTarget.id}`);
      showToast('Certificate removed.', 'success');
      setDeleteTarget(null);
      await loadCerts();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to delete certificate'), 'error');
    }
  };

  return (
    <DashboardLayout title="Certificates">
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">Certificate Gallery</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Upload verified industry or academic certificates (PDF/Image, max 5MB).
          </p>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition"
        >
          <Plus className="h-4 w-4" /> Upload Certificate
        </button>
      </div>

      {loading ? (
        <PageLoader />
      ) : certs.length === 0 ? (
        <EmptyState
          icon={Award}
          title="No certificates uploaded"
          description="Upload course completions, cloud certifications, or workshop certificates to strengthen your dossier."
          actionLabel="Upload First Certificate"
          onAction={() => setModalOpen(true)}
        />
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {certs.map((c) => {
            const isImage = c.fileType?.startsWith('image/');
            return (
              <div
                key={c.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="relative h-40 bg-slate-100 dark:bg-slate-800 flex items-center justify-center overflow-hidden">
                  {isImage ? (
                    <img src={resolveFileUrl(c.fileUrl)} alt={c.certificateName} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex flex-col items-center gap-1.5 text-slate-500 dark:text-slate-400">
                      <FileText className="h-10 w-10 text-indigo-500" />
                      <span className="text-xs font-semibold">PDF Credential</span>
                    </div>
                  )}
                  <div className="absolute right-3 top-3">
                    <StatusBadge status={c.verificationStatus} />
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">{c.certificateName}</h3>
                    <p className="mt-1 text-sm font-medium text-indigo-600 dark:text-indigo-400">{c.issuingOrganization}</p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      Issued: {c.issueDate}
                      {c.expiryDate ? ` • Expires: ${c.expiryDate}` : ''}
                    </p>
                    {c.credentialId && (
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">ID: {c.credentialId}</p>
                    )}
                    {c.reviewerNotes && (
                      <p className="mt-2 rounded-lg bg-slate-50 p-2 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        <strong>Reviewer:</strong> {c.reviewerNotes}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                    <div className="flex gap-2">
                      <button
                        onClick={() => setPreviewCert(c)}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
                      >
                        <Eye className="h-3.5 w-3.5" /> Preview
                      </button>
                      {c.verificationUrl && (
                        <a
                          href={c.verificationUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-950 dark:text-indigo-300"
                        >
                          Verify <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                    <button
                      onClick={() => setDeleteTarget(c)}
                      className="rounded-lg bg-rose-50 p-1.5 text-rose-700 hover:bg-rose-100 dark:bg-rose-950/60 dark:text-rose-300"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Upload Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Upload Certificate">
        <form onSubmit={handleUpload} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">Certificate Name *</label>
            <input required value={form.certificateName} onChange={(e) => setForm({ ...form, certificateName: e.target.value })} placeholder="e.g. AWS Certified Cloud Practitioner" className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">Issuing Organization *</label>
            <input required value={form.issuingOrganization} onChange={(e) => setForm({ ...form, issuingOrganization: e.target.value })} placeholder="e.g. Amazon Web Services / Coursera / NPTEL" className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">Issue Date *</label>
              <input type="date" required value={form.issueDate} onChange={(e) => setForm({ ...form, issueDate: e.target.value })} className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">Expiry Date (Optional)</label>
              <input type="date" value={form.expiryDate} onChange={(e) => setForm({ ...form, expiryDate: e.target.value })} className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">Certificate ID</label>
              <input value={form.credentialId} onChange={(e) => setForm({ ...form, credentialId: e.target.value })} placeholder="e.g. CERT-99812" className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">Verification URL</label>
              <input type="url" value={form.verificationUrl} onChange={(e) => setForm({ ...form, verificationUrl: e.target.value })} placeholder="https://verify.issuer.org/..." className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">Certificate File (PDF / PNG / JPG, max 5MB) *</label>
            <input type="file" required accept=".pdf,.png,.jpg,.jpeg,.webp" onChange={handleFileChange} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800" />
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">
              {saving && <Spinner size="sm" className="text-white" />}
              Upload Certificate
            </button>
          </div>
        </form>
      </Modal>

      {/* Preview Modal */}
      <Modal open={Boolean(previewCert)} onClose={() => setPreviewCert(null)} title={previewCert?.certificateName || 'Certificate'} maxWidth="max-w-3xl">
        {previewCert && (
          previewCert.fileType?.startsWith('image/') ? (
            <img src={resolveFileUrl(previewCert.fileUrl)} alt={previewCert.certificateName} className="max-h-[70vh] mx-auto rounded-xl border border-slate-200 dark:border-slate-800" />
          ) : (
            <iframe src={resolveFileUrl(previewCert.fileUrl)} title={previewCert.certificateName} className="h-[70vh] w-full rounded-xl border border-slate-200 dark:border-slate-800" />
          )
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Certificate"
        message={`Are you sure you want to delete "${deleteTarget?.certificateName}"?`}
        confirmLabel="Delete"
      />
    </DashboardLayout>
  );
}
