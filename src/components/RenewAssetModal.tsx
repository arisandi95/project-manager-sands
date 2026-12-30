import { useEffect, useState, type FormEvent } from 'react';
import { CalendarCheck2 } from 'lucide-react';
import type { Asset } from '../types';
import { BILLING_CYCLE_LABELS } from '../types';
import { Modal } from './Modal';
import { LoadingSpinner } from './StatusBadge';
import { advanceExpiryDate, formatDateId } from '../utils/date';

interface RenewAssetModalProps {
  asset: Asset | null;
  onClose: () => void;
  onConfirm: (asset: Asset, newExpiryDate: string) => Promise<void>;
  saving: boolean;
}

export function RenewAssetModal({ asset, onClose, onConfirm, saving }: RenewAssetModalProps) {
  const [newDate, setNewDate] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!asset) return;
    setNewDate(advanceExpiryDate(asset.expiryDate, asset.billingCycle));
    setError('');
  }, [asset]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!asset || saving) return;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(newDate)) {
      setError('Tanggal perpanjangan baru tidak valid.');
      return;
    }
    setError('');
    try {
      await onConfirm(asset, newDate);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memperbarui tanggal perpanjangan.');
    }
  }

  return (
    <Modal
      open={Boolean(asset)}
      onClose={onClose}
      title="Konfirmasi Sudah Diperpanjang"
      subtitle={asset ? `${asset.name} (${BILLING_CYCLE_LABELS[asset.billingCycle]})` : undefined}
      size="sm"
      preventClose={saving}
    >
      {asset && (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex items-start gap-3 rounded-xl bg-[#4F46E5]/6 p-3.5 text-sm text-slate-700 dark:bg-indigo-500/15 dark:text-slate-200">
            <CalendarCheck2 className="mt-0.5 h-5 w-5 shrink-0 text-[#4F46E5] dark:text-indigo-400" />
            <div>
              <p>
                Tanggal habis sebelumnya:{' '}
                <strong className="font-semibold text-[#0F172A] tabular-nums dark:text-slate-100">
                  {formatDateId(asset.expiryDate)}
                </strong>
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Sistem memajukan tanggal otomatis sesuai siklus tagihan. Anda tetap bisa mengubahnya sebelum menyimpan.
              </p>
            </div>
          </div>

          <div>
            <label htmlFor="renew-new-date" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Tanggal Habis Baru
            </label>
            <input
              id="renew-new-date"
              type="date"
              required
              value={newDate}
              onChange={(e) => setNewDate(e.target.value)}
              disabled={saving}
              className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-[#0F172A] tabular-nums outline-none transition-colors focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-indigo-400 dark:disabled:bg-slate-800/50"
            />
            {newDate && (
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                Akan ditampilkan sebagai:{' '}
                <span className="font-medium text-slate-700 dark:text-slate-200">{formatDateId(newDate)}</span>
              </p>
            )}
          </div>

          {error && (
            <div role="alert" className="rounded-xl bg-[#DC2626]/8 px-3.5 py-2.5 text-xs font-medium text-[#B91C1C] dark:bg-red-500/15 dark:text-red-300">
              {error}
            </div>
          )}

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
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
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#16A34A] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#15803D] disabled:cursor-not-allowed disabled:opacity-60 sm:min-h-[40px]"
            >
              {saving && <LoadingSpinner className="h-4 w-4" />}
              {saving ? 'Menyimpan...' : 'Simpan & Perbarui Kalender'}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
