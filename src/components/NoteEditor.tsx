import { useEffect, useState, type FormEvent } from 'react';
import { Eye, PenLine, Pin, ShieldAlert } from 'lucide-react';
import type { Note, NoteInput, Project } from '../types';
import { Modal } from './Modal';
import { LoadingSpinner } from './StatusBadge';
import { MarkdownView } from './MarkdownView';

interface NoteEditorProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: NoteInput) => Promise<void>;
  projects: Project[];
  initial?: Note | null;
  defaultProjectId?: string;
  saving: boolean;
}

export function NoteEditor({
  open,
  onClose,
  onSubmit,
  projects,
  initial,
  defaultProjectId = '',
  saving,
}: NoteEditorProps) {
  const [title, setTitle] = useState('');
  const [projectId, setProjectId] = useState('');
  const [content, setContent] = useState('');
  const [pinned, setPinned] = useState(false);
  const [mode, setMode] = useState<'write' | 'preview'>('write');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setTitle(initial?.title ?? '');
    setProjectId(initial?.projectId ?? defaultProjectId);
    setContent(initial?.content ?? '');
    setPinned(initial?.pinned ?? false);
    setMode('write');
    setError('');
  }, [open, initial, defaultProjectId]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (saving) return;

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('Judul catatan wajib diisi.');
      return;
    }

    setError('');
    try {
      await onSubmit({
        ...(initial?.id ? { id: initial.id } : {}),
        projectId,
        title: trimmedTitle,
        content,
        pinned,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan catatan.');
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? 'Ubah Catatan' : 'Catatan Baru'}
      subtitle="Mendukung format Markdown (judul, daftar, tautan, checklist, dan blok kode)."
      size="lg"
      preventClose={saving}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div
          role="note"
          className="flex items-start gap-2.5 rounded-xl border border-[#D97706]/25 bg-[#D97706]/8 px-3.5 py-2.5 text-xs font-medium text-[#92400E] dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300"
        >
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706] dark:text-amber-400" />
          <span>Jangan simpan password atau API key di catatan.</span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label htmlFor="note-title" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Judul Catatan <span className="text-[#DC2626] dark:text-red-400">*</span>
            </label>
            <input
              id="note-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              disabled={saving}
              placeholder="Contoh: Checklist Deploy Produksi"
              className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-[#0F172A] outline-none transition-colors focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400 dark:disabled:bg-slate-800/50"
            />
          </div>

          <div>
            <label htmlFor="note-project" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Proyek
            </label>
            <select
              id="note-project"
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              disabled={saving}
              className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-[#0F172A] outline-none transition-colors focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-indigo-400 dark:disabled:bg-slate-800/50"
            >
              <option value="">Umum / Tanpa proyek</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label htmlFor="note-content" className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Isi Catatan (Markdown)
            </label>
            <div className="inline-flex rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setMode('write')}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  mode === 'write'
                    ? 'bg-white text-[#0F172A] shadow-sm dark:bg-slate-700 dark:text-slate-100'
                    : 'text-slate-600 hover:text-[#0F172A] dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <PenLine className="h-3 w-3" />
                Tulis
              </button>
              <button
                type="button"
                onClick={() => setMode('preview')}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  mode === 'preview'
                    ? 'bg-white text-[#0F172A] shadow-sm dark:bg-slate-700 dark:text-slate-100'
                    : 'text-slate-600 hover:text-[#0F172A] dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <Eye className="h-3 w-3" />
                Pratinjau
              </button>
            </div>
          </div>

          {mode === 'write' ? (
            <textarea
              id="note-content"
              rows={9}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              disabled={saving}
              placeholder="Tulis catatan dengan Markdown...&#10;&#10;Contoh:&#10;- [x] Arahkan DNS A record&#10;- [ ] Verifikasi SSL aktif"
              className="w-full resize-y rounded-xl border border-slate-200 bg-white px-3.5 py-3 font-mono text-xs leading-relaxed text-[#0F172A] outline-none transition-colors focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400 dark:disabled:bg-slate-800/50 sm:text-sm"
            />
          ) : (
            <div className="min-h-[210px] rounded-xl border border-slate-200 bg-slate-50/50 p-4 dark:border-slate-700 dark:bg-slate-800/40">
              <MarkdownView content={content} />
            </div>
          )}
        </div>

        <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300">
          <input
            type="checkbox"
            checked={pinned}
            onChange={(e) => setPinned(e.target.checked)}
            disabled={saving}
            className="h-4 w-4 rounded border-slate-300 accent-[#4F46E5] dark:border-slate-600"
          />
          <Pin className="h-4 w-4 text-slate-400" />
          <span>Sematkan (pin) catatan ini di bagian atas</span>
        </label>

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
            {saving ? 'Menyimpan...' : initial ? 'Simpan Perubahan' : 'Simpan Catatan'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
