import { useMemo, useState } from 'react';
import { FileText, Pencil, Pin, Plus, Search, ShieldAlert, Trash2 } from 'lucide-react';
import type { Note, Project } from '../types';
import { MarkdownView } from '../components/MarkdownView';
import { formatDateTimeId } from '../utils/date';

interface NotesProps {
  notes: Note[];
  projects: Project[];
  projectsById: Map<string, Project>;
  onAddNote: () => void;
  onEditNote: (note: Note) => void;
  onDeleteNote: (note: Note) => void;
  onTogglePinNote: (note: Note) => void;
  onOpenProject: (projectId: string) => void;
}

export function Notes({
  notes,
  projects,
  projectsById,
  onAddNote,
  onEditNote,
  onDeleteNote,
  onTogglePinNote,
  onOpenProject,
}: NotesProps) {
  const [query, setQuery] = useState('');
  const [projectFilter, setProjectFilter] = useState('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...notes]
      .filter((n) => {
        if (projectFilter === 'general' && n.projectId) return false;
        if (projectFilter !== 'all' && projectFilter !== 'general' && n.projectId !== projectFilter) {
          return false;
        }
        if (!q) return true;
        const projName = n.projectId ? projectsById.get(n.projectId)?.name ?? '' : '';
        return (
          n.title.toLowerCase().includes(q) ||
          n.content.toLowerCase().includes(q) ||
          projName.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return (b.updatedAt || '').localeCompare(a.updatedAt || '');
      });
  }, [notes, projectsById, query, projectFilter]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#0F172A] dark:text-slate-100 sm:text-2xl">
            Catatan
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Catatan Markdown untuk dokumentasi teknis, checklist rilis, dan rangkuman proyek.
          </p>
        </div>

        <button
          type="button"
          onClick={onAddNote}
          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#4F46E5] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#4338CA] sm:min-h-[40px]"
        >
          <Plus className="h-4 w-4" />
          Tambah Catatan
        </button>
      </div>

      {/* Peringatan keamanan dari spec */}
      <div
        role="note"
        className="flex items-start gap-2.5 rounded-xl border border-[#D97706]/25 bg-[#D97706]/8 px-4 py-3 text-sm font-medium text-[#92400E] dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300"
      >
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706] dark:text-amber-400" />
        <span>Jangan simpan password atau API key di catatan.</span>
      </div>

      {/* Pencarian & Filter */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari judul atau isi catatan..."
            className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm text-[#0F172A] outline-none transition-colors focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400 sm:h-10"
          />
        </div>

        <select
          aria-label="Filter proyek catatan"
          value={projectFilter}
          onChange={(e) => setProjectFilter(e.target.value)}
          className="h-11 rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-[#0F172A] outline-none transition-colors focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-indigo-400 sm:h-10"
        >
          <option value="all">Semua Proyek</option>
          <option value="general">Umum (Tanpa proyek)</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>

      {notes.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-white px-6 py-14 text-center dark:border-slate-700 dark:bg-slate-900">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
            <FileText className="h-5 w-5" />
          </div>
          <h3 className="text-sm font-semibold text-[#0F172A] dark:text-slate-100">Belum ada catatan</h3>
          <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">
            Simpan panduan deploy, alur DNS, atau catatan pertemuan klien dengan format Markdown.
          </p>
          <button
            type="button"
            onClick={onAddNote}
            className="mt-4 inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#4F46E5] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#4338CA] sm:min-h-[40px]"
          >
            <Plus className="h-4 w-4" />
            Buat Catatan Pertama
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-white px-6 py-12 text-center dark:border-slate-700 dark:bg-slate-900">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Tidak ada catatan yang cocok dengan pencarian atau filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setProjectFilter('all');
            }}
            className="mt-3 text-sm font-semibold text-[#4F46E5] hover:underline dark:text-indigo-400"
          >
            Reset filter
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filtered.map((note) => {
            const project = note.projectId ? projectsById.get(note.projectId) : undefined;
            return (
              <article
                key={note.id}
                className={`flex flex-col rounded-xl border bg-white p-5 dark:bg-slate-900 ${
                  note.pinned
                    ? 'border-[#4F46E5]/35 dark:border-indigo-500/50'
                    : 'border-slate-200/80 dark:border-slate-800'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-base font-semibold text-[#0F172A] dark:text-slate-100">
                      {note.title}
                    </h3>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {project ? (
                        <button
                          type="button"
                          onClick={() => onOpenProject(project.id)}
                          className="font-medium text-[#4F46E5] hover:underline dark:text-indigo-400"
                        >
                          {project.name}
                        </button>
                      ) : (
                        <span>Umum</span>
                      )}
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{formatDateTimeId(note.updatedAt)}</span>
                      {note.pinned && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium text-[#4F46E5] dark:text-indigo-400">
                            Disematkan
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onTogglePinNote(note)}
                      aria-label={note.pinned ? 'Lepas sematan' : 'Sematkan catatan'}
                      title={note.pinned ? 'Lepas sematan' : 'Sematkan catatan'}
                      className={`inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors ${
                        note.pinned
                          ? 'bg-[#4F46E5]/10 text-[#4F46E5] dark:bg-indigo-500/20 dark:text-indigo-400'
                          : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200'
                      }`}
                    >
                      <Pin className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditNote(note)}
                      aria-label={`Ubah catatan ${note.title}`}
                      title="Ubah catatan"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-[#0F172A] dark:hover:bg-slate-800 dark:hover:text-slate-100"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteNote(note)}
                      aria-label={`Hapus catatan ${note.title}`}
                      title="Hapus catatan"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-[#DC2626]/10 hover:text-[#DC2626] dark:hover:bg-red-500/15 dark:hover:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-3 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <MarkdownView content={note.content} />
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
