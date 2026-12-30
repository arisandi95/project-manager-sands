import { CalendarCheck2, Pencil, RefreshCw, Trash2 } from 'lucide-react';
import type { Asset, Project } from '../types';
import { ASSET_TYPE_LABELS, BILLING_CYCLE_LABELS } from '../types';
import { ExpiryBadge, LoadingSpinner, SyncBadge } from './StatusBadge';
import { formatDateId, formatRemainingLabel, getExpiryUrgency } from '../utils/date';
import { formatIDR } from '../utils/currency';

interface AssetTableProps {
  assets: Asset[];
  projectsById: Map<string, Project>;
  hideProjectColumn?: boolean;
  resyncingId?: string | null;
  onEdit?: (asset: Asset) => void;
  onDelete?: (asset: Asset) => void;
  onRenew?: (asset: Asset) => void;
  onResync?: (asset: Asset) => void;
  onOpenProject?: (projectId: string) => void;
  emptyMessage?: string;
}

export function AssetTable({
  assets,
  projectsById,
  hideProjectColumn = false,
  resyncingId = null,
  onEdit,
  onDelete,
  onRenew,
  onResync,
  onOpenProject,
  emptyMessage = 'Belum ada aset yang tercatat.',
}: AssetTableProps) {
  if (assets.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-200 bg-white px-6 py-10 text-center dark:border-slate-700 dark:bg-slate-900">
        <p className="text-sm text-slate-500 dark:text-slate-400">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <>
      {/* Tampilan kartu mobile (nyaman di 360px+) */}
      <div className="space-y-3 md:hidden">
        {assets.map((asset) => {
          const project = asset.projectId ? projectsById.get(asset.projectId) : undefined;
          const urgency = getExpiryUrgency(asset.expiryDate);
          const isResyncing = resyncingId === asset.id;

          return (
            <div
              key={asset.id}
              className="rounded-xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-start justify-between gap-2.5">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold text-[#0F172A] dark:text-slate-100">
                    {asset.name}
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs text-slate-500 dark:text-slate-400">
                    <span>{ASSET_TYPE_LABELS[asset.type]}</span>
                    {asset.provider && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{asset.provider}</span>
                      </>
                    )}
                    {!hideProjectColumn && project && (
                      <>
                        <span aria-hidden="true">·</span>
                        {onOpenProject ? (
                          <button
                            type="button"
                            onClick={() => onOpenProject(project.id)}
                            className="font-medium text-[#4F46E5] hover:underline dark:text-indigo-400"
                          >
                            {project.name}
                          </button>
                        ) : (
                          <span>{project.name}</span>
                        )}
                      </>
                    )}
                  </div>
                </div>
                <ExpiryBadge urgency={urgency} />
              </div>

              <div className="mt-3 grid grid-cols-2 gap-3 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
                <div>
                  <div className="text-slate-400 dark:text-slate-500">Tanggal Habis</div>
                  <div className="mt-0.5 font-medium text-[#0F172A] tabular-nums dark:text-slate-100">
                    {formatDateId(asset.expiryDate)}
                  </div>
                  <div className="text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                    {formatRemainingLabel(asset.expiryDate)}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-slate-400 dark:text-slate-500">
                    Biaya ({BILLING_CYCLE_LABELS[asset.billingCycle]})
                  </div>
                  <div className="mt-0.5 font-mono font-medium text-[#0F172A] tabular-nums dark:text-slate-100">
                    {asset.renewalCost > 0 ? formatIDR(asset.renewalCost) : '-'}
                  </div>
                  <div className="mt-0.5 inline-flex justify-end">
                    <SyncBadge status={asset.syncStatus} />
                  </div>
                </div>
              </div>

              {(onRenew || onResync || onEdit || onDelete) && (
                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                  {asset.syncStatus === 'error' && onResync && (
                    <button
                      type="button"
                      disabled={isResyncing}
                      onClick={() => onResync(asset)}
                      className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#DC2626]/30 bg-[#DC2626]/5 px-3 text-xs font-semibold text-[#B91C1C] transition-colors hover:bg-[#DC2626]/10 disabled:opacity-60 dark:border-red-500/40 dark:bg-red-500/15 dark:text-red-300"
                    >
                      {isResyncing ? (
                        <LoadingSpinner className="h-3.5 w-3.5" />
                      ) : (
                        <RefreshCw className="h-3.5 w-3.5" />
                      )}
                      {isResyncing ? 'Menyinkronkan...' : 'Sinkron Ulang'}
                    </button>
                  )}
                  {onRenew && (
                    <button
                      type="button"
                      onClick={() => onRenew(asset)}
                      className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-[#0F172A] transition-colors hover:border-[#16A34A]/40 hover:bg-[#16A34A]/5 hover:text-[#15803D] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-emerald-500/40 dark:hover:bg-emerald-500/10 dark:hover:text-emerald-300"
                    >
                      <CalendarCheck2 className="h-3.5 w-3.5" />
                      Diperpanjang
                    </button>
                  )}
                  {onEdit && (
                    <button
                      type="button"
                      onClick={() => onEdit(asset)}
                      aria-label={`Ubah ${asset.name}`}
                      className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                  )}
                  {onDelete && (
                    <button
                      type="button"
                      onClick={() => onDelete(asset)}
                      aria-label={`Hapus ${asset.name}`}
                      className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-[#DC2626] hover:bg-[#DC2626]/5 dark:border-slate-700 dark:bg-slate-800 dark:text-red-400 dark:hover:bg-red-500/15"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Tampilan tabel desktop */}
      <div className="hidden overflow-hidden rounded-xl border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900 md:block">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-300">
                <th className="px-4 py-3">Aset</th>
                {!hideProjectColumn && <th className="px-4 py-3">Proyek</th>}
                <th className="px-4 py-3">Tanggal Habis</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Biaya</th>
                <th className="px-4 py-3">Kalender</th>
                {(onRenew || onResync || onEdit || onDelete) && (
                  <th className="px-4 py-3 text-right">Aksi</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {assets.map((asset) => {
                const project = asset.projectId ? projectsById.get(asset.projectId) : undefined;
                const urgency = getExpiryUrgency(asset.expiryDate);
                const isResyncing = resyncingId === asset.id;

                return (
                  <tr key={asset.id} className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-[#0F172A] dark:text-slate-100">{asset.name}</div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs text-slate-500 dark:text-slate-400">
                        <span>{ASSET_TYPE_LABELS[asset.type]}</span>
                        {asset.provider && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{asset.provider}</span>
                          </>
                        )}
                        {asset.autoRenew && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>Auto-renew</span>
                          </>
                        )}
                      </div>
                    </td>

                    {!hideProjectColumn && (
                      <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-400">
                        {project ? (
                          onOpenProject ? (
                            <button
                              type="button"
                              onClick={() => onOpenProject(project.id)}
                              className="font-medium text-[#4F46E5] hover:underline dark:text-indigo-400"
                            >
                              {project.name}
                            </button>
                          ) : (
                            project.name
                          )
                        ) : (
                          <span className="text-slate-400 dark:text-slate-500">Umum</span>
                        )}
                      </td>
                    )}

                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="text-sm font-medium text-[#0F172A] tabular-nums dark:text-slate-100">
                        {formatDateId(asset.expiryDate)}
                      </div>
                      <div className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                        {formatRemainingLabel(asset.expiryDate)}
                      </div>
                    </td>

                    <td className="px-4 py-3 whitespace-nowrap">
                      <ExpiryBadge urgency={urgency} />
                    </td>

                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="font-mono text-sm font-medium text-[#0F172A] tabular-nums dark:text-slate-100">
                        {asset.renewalCost > 0 ? formatIDR(asset.renewalCost) : '-'}
                      </div>
                      <div className="text-xs text-slate-400 dark:text-slate-500">
                        {BILLING_CYCLE_LABELS[asset.billingCycle]}
                      </div>
                    </td>

                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex flex-col items-start gap-1">
                        <SyncBadge status={asset.syncStatus} />
                        {asset.syncStatus === 'error' && onResync && (
                          <button
                            type="button"
                            disabled={isResyncing}
                            onClick={() => onResync(asset)}
                            className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-semibold text-[#DC2626] hover:underline disabled:opacity-60 dark:text-red-400"
                          >
                            {isResyncing ? (
                              <LoadingSpinner className="h-3 w-3" />
                            ) : (
                              <RefreshCw className="h-3 w-3" />
                            )}
                            {isResyncing ? 'Menyinkronkan...' : 'Sinkron Ulang'}
                          </button>
                        )}
                      </div>
                    </td>

                    {(onRenew || onResync || onEdit || onDelete) && (
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          {onRenew && (
                            <button
                              type="button"
                              onClick={() => onRenew(asset)}
                              className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition-colors hover:border-[#16A34A]/40 hover:bg-[#16A34A]/5 hover:text-[#15803D] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-emerald-500/40 dark:hover:bg-emerald-500/10 dark:hover:text-emerald-300"
                            >
                              <CalendarCheck2 className="h-3.5 w-3.5" />
                              Sudah Diperpanjang
                            </button>
                          )}
                          {onEdit && (
                            <button
                              type="button"
                              onClick={() => onEdit(asset)}
                              title="Ubah aset"
                              aria-label={`Ubah ${asset.name}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-[#0F172A] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                          )}
                          {onDelete && (
                            <button
                              type="button"
                              onClick={() => onDelete(asset)}
                              title="Hapus aset"
                              aria-label={`Hapus ${asset.name}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-[#DC2626]/10 hover:text-[#DC2626] dark:text-slate-400 dark:hover:bg-red-500/15 dark:hover:text-red-400"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
