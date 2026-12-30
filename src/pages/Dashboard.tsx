import { Plus, FolderKanban, Clock, AlertCircle, Wallet } from 'lucide-react';
import type { Asset, Project } from '../types';
import { AssetTable } from '../components/AssetTable';
import { getDaysRemaining } from '../utils/date';
import { formatIDR } from '../utils/currency';

interface DashboardProps {
  projects: Project[];
  assets: Asset[];
  projectsById: Map<string, Project>;
  resyncingId: string | null;
  onAddProject: () => void;
  onAddAsset: () => void;
  onEditAsset: (asset: Asset) => void;
  onDeleteAsset: (asset: Asset) => void;
  onRenewAsset: (asset: Asset) => void;
  onResyncAsset: (asset: Asset) => void;
  onOpenProject: (projectId: string) => void;
  onGoToAssets: () => void;
}

export function Dashboard({
  projects,
  assets,
  projectsById,
  resyncingId,
  onAddProject,
  onAddAsset,
  onEditAsset,
  onDeleteAsset,
  onRenewAsset,
  onResyncAsset,
  onOpenProject,
  onGoToAssets,
}: DashboardProps) {
  const activeProjects = projects.filter((p) => p.status !== 'selesai').length;
  const dueIn30Days = assets.filter((a) => {
    const days = getDaysRemaining(a.expiryDate);
    return days >= 0 && days <= 30;
  });
  const overdueAssets = assets.filter((a) => getDaysRemaining(a.expiryDate) < 0);
  const renewalCost30Days = dueIn30Days.reduce((sum, a) => sum + (a.renewalCost || 0), 0);
  const syncErrorCount = assets.filter((a) => a.syncStatus === 'error').length;

  const sortedAssets = [...assets].sort(
    (a, b) => getDaysRemaining(a.expiryDate) - getDaysRemaining(b.expiryDate)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#0F172A] dark:text-slate-100 sm:text-2xl">
            Ringkasan
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Pantau proyek aktif dan jadwal perpanjangan domain, server, serta SSL.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onAddProject}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-[#0F172A] transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800 sm:min-h-[40px] sm:flex-none"
          >
            <Plus className="h-4 w-4" />
            Proyek
          </button>
          <button
            type="button"
            onClick={onAddAsset}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#4F46E5] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#4338CA] sm:min-h-[40px] sm:flex-none"
          >
            <Plus className="h-4 w-4" />
            Aset Baru
          </button>
        </div>
      </div>

      {/* 4 Kartu Ringkasan */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Proyek Aktif</span>
            <FolderKanban className="h-4 w-4 shrink-0 text-[#4F46E5] dark:text-indigo-400" />
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold text-[#0F172A] tabular-nums dark:text-slate-100 sm:text-3xl">
            {activeProjects}
          </div>
          <div className="mt-1 text-xs text-slate-400 tabular-nums dark:text-slate-500">
            dari {projects.length} total proyek
          </div>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Habis ≤ 30 Hari</span>
            <Clock className="h-4 w-4 shrink-0 text-[#D97706] dark:text-amber-400" />
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold text-[#0F172A] tabular-nums dark:text-slate-100 sm:text-3xl">
            {dueIn30Days.length}
          </div>
          <div className="mt-1 text-xs text-slate-400 tabular-nums dark:text-slate-500">
            {syncErrorCount > 0 ? `${syncErrorCount} gagal sinkron` : 'perlu diperhatikan'}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Sudah Lewat</span>
            <AlertCircle
              className={`h-4 w-4 shrink-0 ${
                overdueAssets.length > 0
                  ? 'text-[#DC2626] dark:text-red-400'
                  : 'text-slate-300 dark:text-slate-600'
              }`}
            />
          </div>
          <div
            className={`mt-2 font-mono text-2xl font-semibold tabular-nums sm:text-3xl ${
              overdueAssets.length > 0
                ? 'text-[#DC2626] dark:text-red-400'
                : 'text-[#0F172A] dark:text-slate-100'
            }`}
          >
            {overdueAssets.length}
          </div>
          <div className="mt-1 text-xs text-slate-400 dark:text-slate-500">
            {overdueAssets.length > 0 ? 'segera perpanjang' : 'semua tepat waktu'}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Biaya 30 Hari</span>
            <Wallet className="h-4 w-4 shrink-0 text-[#16A34A] dark:text-emerald-400" />
          </div>
          <div className="mt-2 truncate font-mono text-xl font-semibold text-[#0F172A] tabular-nums dark:text-slate-100 sm:text-2xl">
            {formatIDR(renewalCost30Days)}
          </div>
          <div className="mt-1 text-xs text-slate-400 tabular-nums dark:text-slate-500">
            estimasi {dueIn30Days.length} aset
          </div>
        </div>
      </div>

      {/* Daftar aset diurutkan dari paling dekat habis */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[#0F172A] dark:text-slate-100">
              Jadwal Perpanjangan Aset
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Diurutkan dari tanggal habis terdekat.
            </p>
          </div>
          {assets.length > 0 && (
            <button
              type="button"
              onClick={onGoToAssets}
              className="whitespace-nowrap text-xs font-semibold text-[#4F46E5] hover:underline dark:text-indigo-400"
            >
              Kelola semua
            </button>
          )}
        </div>

        {assets.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-white px-6 py-12 text-center dark:border-slate-700 dark:bg-slate-900">
            <h3 className="text-sm font-semibold text-[#0F172A] dark:text-slate-100">
              Belum ada aset yang dipantau
            </h3>
            <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">
              Tambahkan domain, server, atau sertifikat SSL untuk mulai melacak masa aktif dan pengingat Google Calendar.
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
        ) : (
          <AssetTable
            assets={sortedAssets}
            projectsById={projectsById}
            resyncingId={resyncingId}
            onEdit={onEditAsset}
            onDelete={onDeleteAsset}
            onRenew={onRenewAsset}
            onResync={onResyncAsset}
            onOpenProject={onOpenProject}
          />
        )}
      </section>
    </div>
  );
}
