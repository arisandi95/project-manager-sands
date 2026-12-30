import { useMemo, useState } from 'react';
import { Plus, Search, Globe } from 'lucide-react';
import type { Asset, AssetType, ExpiryUrgency, Project } from '../types';
import { ASSET_TYPE_LABELS } from '../types';
import { AssetTable } from '../components/AssetTable';
import { getDaysRemaining, getExpiryUrgency } from '../utils/date';

interface AssetsProps {
  assets: Asset[];
  projectsById: Map<string, Project>;
  resyncingId: string | null;
  onAddAsset: () => void;
  onEditAsset: (asset: Asset) => void;
  onDeleteAsset: (asset: Asset) => void;
  onRenewAsset: (asset: Asset) => void;
  onResyncAsset: (asset: Asset) => void;
  onOpenProject: (projectId: string) => void;
}

type TypeFilter = 'all' | AssetType;
type UrgencyFilter = 'all' | ExpiryUrgency | 'sync-error';

const TYPE_TABS: { value: TypeFilter; label: string }[] = [
  { value: 'all', label: 'Semua' },
  { value: 'domain', label: ASSET_TYPE_LABELS.domain },
  { value: 'server', label: ASSET_TYPE_LABELS.server },
  { value: 'ssl', label: ASSET_TYPE_LABELS.ssl },
  { value: 'lainnya', label: ASSET_TYPE_LABELS.lainnya },
];

export function Assets({
  assets,
  projectsById,
  resyncingId,
  onAddAsset,
  onEditAsset,
  onDeleteAsset,
  onRenewAsset,
  onResyncAsset,
  onOpenProject,
}: AssetsProps) {
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [urgencyFilter, setUrgencyFilter] = useState<UrgencyFilter>('all');

  const syncErrorCount = useMemo(
    () => assets.filter((a) => a.syncStatus === 'error').length,
    [assets]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...assets]
      .filter((a) => {
        if (typeFilter !== 'all' && a.type !== typeFilter) return false;
        if (urgencyFilter === 'sync-error' && a.syncStatus !== 'error') return false;
        if (
          urgencyFilter !== 'all' &&
          urgencyFilter !== 'sync-error' &&
          getExpiryUrgency(a.expiryDate) !== urgencyFilter
        ) {
          return false;
        }
        if (!q) return true;
        const projName = a.projectId ? projectsById.get(a.projectId)?.name ?? '' : '';
        return (
          a.name.toLowerCase().includes(q) ||
          a.provider.toLowerCase().includes(q) ||
          projName.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => getDaysRemaining(a.expiryDate) - getDaysRemaining(b.expiryDate));
  }, [assets, projectsById, query, typeFilter, urgencyFilter]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#0F172A] dark:text-slate-100 sm:text-2xl">
            Aset & Perpanjangan
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Kelola domain, server, SSL, dan jadwal pengingat otomatis Google Calendar.
          </p>
        </div>

        <button
          type="button"
          onClick={onAddAsset}
          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#4F46E5] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#4338CA] sm:min-h-[40px]"
        >
          <Plus className="h-4 w-4" />
          Tambah Aset
        </button>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari aset, provider, atau proyek..."
              className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm text-[#0F172A] outline-none transition-colors focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400 sm:h-10"
            />
          </div>

          <select
            aria-label="Filter status masa aktif"
            value={urgencyFilter}
            onChange={(e) => setUrgencyFilter(e.target.value as UrgencyFilter)}
            className="h-11 rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-[#0F172A] outline-none transition-colors focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-indigo-400 sm:h-10"
          >
            <option value="all">Semua Status Masa Aktif</option>
            <option value="overdue">Sudah Lewat</option>
            <option value="critical">≤ 7 hari</option>
            <option value="warning">≤ 30 hari</option>
            <option value="safe">Aman (&gt; 30 hari)</option>
            {syncErrorCount > 0 && (
              <option value="sync-error">Gagal Sinkron Kalender ({syncErrorCount})</option>
            )}
          </select>
        </div>

        <div className="flex gap-1 overflow-x-auto rounded-xl bg-slate-100 p-1 dark:bg-slate-800/80">
          {TYPE_TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setTypeFilter(tab.value)}
              className={`min-h-[36px] shrink-0 whitespace-nowrap rounded-lg px-3 text-xs font-medium transition-colors ${
                typeFilter === tab.value
                  ? 'bg-white text-[#0F172A] shadow-sm dark:bg-slate-700 dark:text-slate-100'
                  : 'text-slate-600 hover:text-[#0F172A] dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {assets.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-white px-6 py-14 text-center dark:border-slate-700 dark:bg-slate-900">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
            <Globe className="h-5 w-5" />
          </div>
          <h3 className="text-sm font-semibold text-[#0F172A] dark:text-slate-100">Belum ada aset</h3>
          <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">
            Tambahkan domain, server, SSL, atau layanan lain. Setiap aset otomatis disinkronkan ke Google Calendar.
          </p>
          <button
            type="button"
            onClick={onAddAsset}
            className="mt-4 inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#4F46E5] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#4338CA] sm:min-h-[40px]"
          >
            <Plus className="h-4 w-4" />
            Tambah Aset Pertama
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-white px-6 py-12 text-center dark:border-slate-700 dark:bg-slate-900">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Tidak ada aset yang cocok dengan filter saat ini.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setTypeFilter('all');
              setUrgencyFilter('all');
            }}
            className="mt-3 text-sm font-semibold text-[#4F46E5] hover:underline dark:text-indigo-400"
          >
            Reset filter
          </button>
        </div>
      ) : (
        <AssetTable
          assets={filtered}
          projectsById={projectsById}
          resyncingId={resyncingId}
          onEdit={onEditAsset}
          onDelete={onDeleteAsset}
          onRenew={onRenewAsset}
          onResync={onResyncAsset}
          onOpenProject={onOpenProject}
        />
      )}
    </div>
  );
}
