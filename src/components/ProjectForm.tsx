import { useState, useEffect, type FormEvent } from 'react';
import type { Project, ProjectInput, ProjectStatus } from '../types';
import { PROJECT_STATUS_LABELS } from '../types';
import { Modal } from './Modal';
import { LoadingSpinner } from './StatusBadge';
import { isSafeHttpUrl } from '../utils/url';

interface ProjectFormProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: ProjectInput) => Promise<void>;
  initial?: Project | null;
  saving: boolean;
}

const STATUS_OPTIONS: ProjectStatus[] = ['prospek', 'dikerjakan', 'live', 'maintenance', 'selesai'];

export function ProjectForm({ open, onClose, onSubmit, initial, saving }: ProjectFormProps) {
  const [name, setName] = useState('');
  const [clientName, setClientName] = useState('');
  const [clientContact, setClientContact] = useState('');
  const [status, setStatus] = useState<ProjectStatus>('prospek');
  const [url, setUrl] = useState('');
  const [repoUrl, setRepoUrl] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setName(initial?.name ?? '');
    setClientName(initial?.clientName ?? '');
    setClientContact(initial?.clientContact ?? '');
    setStatus(initial?.status ?? 'prospek');
    setUrl(initial?.url ?? '');
    setRepoUrl(initial?.repoUrl ?? '');
    setError('');
  }, [open, initial]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (saving) return;

    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Nama proyek wajib diisi.');
      return;
    }
    if (url.trim() && !isSafeHttpUrl(url)) {
      setError('URL Website harus diawali https:// atau http://.');
      return;
    }
    if (repoUrl.trim() && !isSafeHttpUrl(repoUrl)) {
      setError('URL Repository harus diawali https:// atau http://.');
      return;
    }

    setError('');
    try {
      await onSubmit({
        ...(initial?.id ? { id: initial.id } : {}),
        name: trimmedName,
        clientName: clientName.trim(),
        clientContact: clientContact.trim(),
        status,
        url: url.trim(),
        repoUrl: repoUrl.trim(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan proyek.');
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? 'Ubah Proyek' : 'Tambah Proyek Baru'}
      subtitle={
        initial
          ? 'Perubahan nama proyek atau klien otomatis memperbarui pengingat kalender aset terkait.'
          : 'Catat informasi proyek klien beserta tautan situs dan repository.'
      }
      preventClose={saving}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="proj-name" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Nama Proyek <span className="text-[#DC2626] dark:text-red-400">*</span>
          </label>
          <input
            id="proj-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={saving}
            placeholder="Contoh: Toko Online Kopi Nusantara"
            className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-[#0F172A] outline-none transition-colors focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400 dark:disabled:bg-slate-800/50"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="proj-client" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Nama Klien
            </label>
            <input
              id="proj-client"
              type="text"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              disabled={saving}
              placeholder="Contoh: PT Kopi Nusantara"
              className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-[#0F172A] outline-none transition-colors focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400 dark:disabled:bg-slate-800/50"
            />
          </div>

          <div>
            <label htmlFor="proj-contact" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Kontak Klien
            </label>
            <input
              id="proj-contact"
              type="text"
              value={clientContact}
              onChange={(e) => setClientContact(e.target.value)}
              disabled={saving}
              placeholder="No. HP / WhatsApp / Email"
              className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-[#0F172A] outline-none transition-colors focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400 dark:disabled:bg-slate-800/50"
            />
          </div>
        </div>

        <div>
          <label htmlFor="proj-status" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Status Proyek
          </label>
          <select
            id="proj-status"
            value={status}
            onChange={(e) => setStatus(e.target.value as ProjectStatus)}
            disabled={saving}
            className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-[#0F172A] outline-none transition-colors focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-indigo-400 dark:disabled:bg-slate-800/50"
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {PROJECT_STATUS_LABELS[opt]}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="proj-url" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
              URL Website
            </label>
            <input
              id="proj-url"
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              disabled={saving}
              placeholder="https://contoh.id"
              className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-[#0F172A] outline-none transition-colors focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400 dark:disabled:bg-slate-800/50"
            />
          </div>

          <div>
            <label htmlFor="proj-repo" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
              URL Repository
            </label>
            <input
              id="proj-repo"
              type="url"
              value={repoUrl}
              onChange={(e) => setRepoUrl(e.target.value)}
              disabled={saving}
              placeholder="https://github.com/..."
              className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-[#0F172A] outline-none transition-colors focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400 dark:disabled:bg-slate-800/50"
            />
          </div>
        </div>

        {error && (
          <div role="alert" className="rounded-xl bg-[#DC2626]/8 px-3.5 py-2.5 text-xs font-medium text-[#B91C1C] dark:bg-red-500/15 dark:text-red-300">
            {error}
          </div>
        )}

        <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 dark:border-slate-800 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 sm:min-h-[40px]"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#4F46E5] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#4338CA] disabled:cursor-not-allowed disabled:opacity-60 sm:min-h-[40px]"
          >
            {saving && <LoadingSpinner className="h-4 w-4" />}
            {saving ? 'Menyimpan...' : initial ? 'Simpan Perubahan' : 'Simpan Proyek'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
