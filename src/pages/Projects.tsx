import { useMemo, useState } from 'react';
import { Plus, Search, FolderKanban } from 'lucide-react';
import type { Asset, Note, Project, ProjectStatus } from '../types';
import { PROJECT_STATUS_LABELS } from '../types';
import { ProjectCard } from '../components/ProjectCard';

interface ProjectsProps {
  projects: Project[];
  assets: Asset[];
  notes: Note[];
  onAddProject: () => void;
  onOpenProject: (projectId: string) => void;
}

type StatusFilter = 'all' | ProjectStatus;

const FILTER_TABS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'Semua' },
  { value: 'prospek', label: PROJECT_STATUS_LABELS.prospek },
  { value: 'dikerjakan', label: PROJECT_STATUS_LABELS.dikerjakan },
  { value: 'live', label: PROJECT_STATUS_LABELS.live },
  { value: 'maintenance', label: PROJECT_STATUS_LABELS.maintenance },
  { value: 'selesai', label: PROJECT_STATUS_LABELS.selesai },
];

export function Projects({
  projects,
  assets,
  notes,
  onAddProject,
  onOpenProject,
}: ProjectsProps) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const assetsByProject = useMemo(() => {
    const map = new Map<string, Asset[]>();
    for (const a of assets) {
      if (!a.projectId) continue;
      const list = map.get(a.projectId) ?? [];
      list.push(a);
      map.set(a.projectId, list);
    }
    return map;
  }, [assets]);

  const noteCountByProject = useMemo(() => {
    const map = new Map<string, number>();
    for (const n of notes) {
      if (!n.projectId) continue;
      map.set(n.projectId, (map.get(n.projectId) ?? 0) + 1);
    }
    return map;
  }, [notes]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...projects]
      .filter((p) => {
        if (statusFilter !== 'all' && p.status !== statusFilter) return false;
        if (!q) return true;
        return (
          p.name.toLowerCase().includes(q) ||
          p.clientName.toLowerCase().includes(q) ||
          p.clientContact.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  }, [projects, query, statusFilter]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#0F172A] dark:text-slate-100 sm:text-2xl">
            Proyek
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Kelola daftar website dan aplikasi klien beserta tautan dan aset terkait.
          </p>
        </div>

        <button
          type="button"
          onClick={onAddProject}
          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#4F46E5] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#4338CA] sm:min-h-[40px]"
        >
          <Plus className="h-4 w-4" />
          Tambah Proyek
        </button>
      </div>

      {/* Pencarian & Filter */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama proyek, klien, atau kontak..."
            className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm text-[#0F172A] outline-none transition-colors focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400 sm:h-10"
          />
        </div>

        <div className="flex gap-1 overflow-x-auto rounded-xl bg-slate-100 p-1 dark:bg-slate-800/80">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setStatusFilter(tab.value)}
              className={`min-h-[36px] shrink-0 whitespace-nowrap rounded-lg px-3 text-xs font-medium transition-colors ${
                statusFilter === tab.value
                  ? 'bg-white text-[#0F172A] shadow-sm dark:bg-slate-700 dark:text-slate-100'
                  : 'text-slate-600 hover:text-[#0F172A] dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {projects.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-white px-6 py-14 text-center dark:border-slate-700 dark:bg-slate-900">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
            <FolderKanban className="h-5 w-5" />
          </div>
          <h3 className="text-sm font-semibold text-[#0F172A] dark:text-slate-100">Belum ada proyek</h3>
          <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">
            Buat proyek pertama Anda untuk mengelompokkan domain, server, SSL, dan catatan teknisnya.
          </p>
          <button
            type="button"
            onClick={onAddProject}
            className="mt-4 inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#4F46E5] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#4338CA] sm:min-h-[40px]"
          >
            <Plus className="h-4 w-4" />
            Tambah Proyek Pertama
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-white px-6 py-12 text-center dark:border-slate-700 dark:bg-slate-900">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Tidak ada proyek yang cocok dengan pencarian atau filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setStatusFilter('all');
            }}
            className="mt-3 text-sm font-semibold text-[#4F46E5] hover:underline dark:text-indigo-400"
          >
            Reset filter
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              assets={assetsByProject.get(project.id) ?? []}
              noteCount={noteCountByProject.get(project.id) ?? 0}
              onOpen={onOpenProject}
            />
          ))}
        </div>
      )}
    </div>
  );
}
