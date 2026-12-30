import {
  ArrowLeft,
  ExternalLink,
  GitBranch,
  Pencil,
  Pin,
  Plus,
  Trash2,
  User,
  Phone,
} from 'lucide-react';
import type { Asset, Note, Project } from '../types';
import { ProjectStatusBadge } from '../components/StatusBadge';
import { AssetTable } from '../components/AssetTable';
import { MarkdownView } from '../components/MarkdownView';
import { formatDateId, formatDateTimeId, getDaysRemaining } from '../utils/date';
import { getDisplayHost, isSafeHttpUrl } from '../utils/url';

interface ProjectDetailProps {
  project: Project;
  assets: Asset[];
  notes: Note[];
  projectsById: Map<string, Project>;
  resyncingId: string | null;
  onBack: () => void;
  onEditProject: (project: Project) => void;
  onDeleteProject: (project: Project) => void;
  onAddAsset: (projectId: string) => void;
  onEditAsset: (asset: Asset) => void;
  onDeleteAsset: (asset: Asset) => void;
  onRenewAsset: (asset: Asset) => void;
  onResyncAsset: (asset: Asset) => void;
  onAddNote: (projectId: string) => void;
  onEditNote: (note: Note) => void;
  onDeleteNote: (note: Note) => void;
  onTogglePinNote: (note: Note) => void;
}

export function ProjectDetail({
  project,
  assets,
  notes,
  projectsById,
  resyncingId,
  onBack,
  onEditProject,
  onDeleteProject,
  onAddAsset,
  onEditAsset,
  onDeleteAsset,
  onRenewAsset,
  onResyncAsset,
  onAddNote,
  onEditNote,
  onDeleteNote,
  onTogglePinNote,
}: ProjectDetailProps) {
  const sortedAssets = [...assets].sort(
    (a, b) => getDaysRemaining(a.expiryDate) - getDaysRemaining(b.expiryDate)
  );
  const sortedNotes = [...notes].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return (b.updatedAt || '').localeCompare(a.updatedAt || '');
  });

  const hasValidUrl = isSafeHttpUrl(project.url);
  const hasValidRepo = isSafeHttpUrl(project.repoUrl);

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex min-h-[36px] items-center gap-1.5 text-sm font-medium text-slate-500 transition-colors hover:text-[#0F172A] dark:text-slate-400 dark:hover:text-slate-100"
      >
        <ArrowLeft className="h-4 w-4" />
        Kembali ke Daftar Proyek
      </button>

      {/* Kartu Info Utama Proyek */}
      <section className="rounded-xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl font-bold tracking-tight text-[#0F172A] dark:text-slate-100 sm:text-2xl">
                {project.name}
              </h1>
              <ProjectStatusBadge status={project.status} />
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-slate-600 dark:text-slate-300">
              {project.clientName && (
                <span className="inline-flex items-center gap-1.5">
                  <User className="h-4 w-4 text-slate-400" />
                  {project.clientName}
                </span>
              )}
              {project.clientContact && (
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="h-4 w-4 text-slate-400" />
                  {project.clientContact}
                </span>
              )}
              {project.createdAt && (
                <span className="text-xs text-slate-400 tabular-nums dark:text-slate-500">
                  Dibuat {formatDateId(project.createdAt)}
                </span>
              )}
            </div>

            {(hasValidUrl || hasValidRepo) && (
              <div className="mt-4 flex flex-wrap items-center gap-3 text-sm font-medium">
                {hasValidUrl && (
                  <a
                    href={project.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs text-[#4F46E5] transition-colors hover:bg-[#4F46E5]/5 dark:border-slate-700 dark:bg-slate-800 dark:text-indigo-400 dark:hover:bg-indigo-500/15"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span className="max-w-[220px] truncate">{getDisplayHost(project.url)}</span>
                  </a>
                )}
                {hasValidRepo && (
                  <a
                    href={project.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    <GitBranch className="h-3.5 w-3.5" />
                    <span className="max-w-[220px] truncate">{getDisplayHost(project.repoUrl)}</span>
                  </a>
                )}
              </div>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => onEditProject(project)}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Pencil className="h-4 w-4" />
              Ubah
            </button>
            <button
              type="button"
              onClick={() => onDeleteProject(project)}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-[#DC2626]/25 bg-white px-3.5 text-sm font-medium text-[#DC2626] transition-colors hover:bg-[#DC2626]/5 dark:border-red-500/35 dark:bg-slate-800 dark:text-red-400 dark:hover:bg-red-500/15"
            >
              <Trash2 className="h-4 w-4" />
              Hapus
            </button>
          </div>
        </div>
      </section>

      {/* Aset Proyek */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[#0F172A] dark:text-slate-100">
              Aset Proyek{' '}
              <span className="font-normal text-slate-400 tabular-nums dark:text-slate-500">
                ({assets.length})
              </span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Domain, server, SSL, dan layanan yang terhubung ke proyek ini.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onAddAsset(project.id)}
            className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#4F46E5] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#4338CA]"
          >
            <Plus className="h-4 w-4" />
            Tambah Aset
          </button>
        </div>

        <AssetTable
          assets={sortedAssets}
          projectsById={projectsById}
          hideProjectColumn
          resyncingId={resyncingId}
          onEdit={onEditAsset}
          onDelete={onDeleteAsset}
          onRenew={onRenewAsset}
          onResync={onResyncAsset}
          emptyMessage="Belum ada aset untuk proyek ini. Tambahkan domain, server, atau SSL terkait."
        />
      </section>

      {/* Catatan Proyek */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[#0F172A] dark:text-slate-100">
              Catatan Proyek{' '}
              <span className="font-normal text-slate-400 tabular-nums dark:text-slate-500">
                ({notes.length})
              </span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Dokumentasi teknis dan checklist proyek. Jangan simpan password atau API key.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onAddNote(project.id)}
            className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-[#0F172A] transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
          >
            <Plus className="h-4 w-4" />
            Tambah Catatan
          </button>
        </div>

        {sortedNotes.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-white px-6 py-10 text-center dark:border-slate-700 dark:bg-slate-900">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Belum ada catatan untuk proyek ini.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {sortedNotes.map((note) => (
              <article
                key={note.id}
                className="flex flex-col rounded-xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-[#0F172A] dark:text-slate-100">
                      {note.title}
                    </h3>
                    <div className="mt-0.5 text-xs text-slate-400 tabular-nums dark:text-slate-500">
                      Diperbarui {formatDateTimeId(note.updatedAt)}
                      {note.pinned && ' · Disematkan'}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onTogglePinNote(note)}
                      aria-label={note.pinned ? 'Lepas sematan' : 'Sematkan catatan'}
                      className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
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
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-[#0F172A] dark:hover:bg-slate-800 dark:hover:text-slate-100"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteNote(note)}
                      aria-label={`Hapus catatan ${note.title}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-[#DC2626]/10 hover:text-[#DC2626] dark:hover:bg-red-500/15 dark:hover:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-3 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <MarkdownView content={note.content} />
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
