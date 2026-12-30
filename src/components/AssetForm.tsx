import { useState, useEffect, type FormEvent } from 'react';
import type { Asset, AssetInput, AssetType, BillingCycle, Project } from '../types';
import { ASSET_TYPE_LABELS, BILLING_CYCLE_LABELS } from '../types';
import { Modal } from './Modal';
import { LoadingSpinner } from './StatusBadge';
import { getTodayJakarta } from '../utils/date';

interface AssetFormProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: AssetInput) => Promise<void>;
  projects: Project[];
  initial?: Asset | null;
  defaultProjectId?: string;
  saving: boolean;
}

const TYPE_OPTIONS: AssetType[] = ['domain', 'server', 'ssl', 'lainnya'];
const CYCLE_OPTIONS: BillingCycle[] = ['tahunan', 'bulanan'];

export function AssetForm({
  open,
  onClose,
  onSubmit,
  projects,
  initial,
  defaultProjectId = '',
  saving,
}: AssetFormProps) {
  const [name, setName] = useState('');
  const [type, setType] = useState<AssetType>('domain');
  const [projectId, setProjectId] = useState('');
  const [provider, setProvider] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [renewalCost, setRenewalCost] = useState('');
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('tahunan');
  const [autoRenew, setAutoRenew] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setName(initial?.name ?? '');
    setType(initial?.type ?? 'domain');
    setProjectId(initial?.projectId ?? defaultProjectId);
    setProvider(initial?.provider ?? '');
    setExpiryDate(initial?.expiryDate ?? getTodayJakarta());
    setRenewalCost(initial?.renewalCost ? String(initial.renewalCost) : '');
    setBillingCycle(initial?.billingCycle ?? 'tahunan');
    setAutoRenew(initial?.autoRenew ?? false);
    setError('');
  }, [open, initial, defaultProjectId]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (saving) return;

    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Nama aset wajib diisi.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(expiryDate)) {
      setError('Tanggal habis wajib diisi dengan format yang valid.');
      return;
    }

    const numericCost = renewalCost.trim() ? Number(renewalCost.replace(/[^\d]/g, '')) : 0;
    if (!Number.isFinite(numericCost) || numericCost < 0) {
      setError('Biaya perpanjangan harus berupa angka positif.');
      return;
    }

    setError('');
    try {
      await onSubmit({
        ...(initial?.id ? { id: initial.id } : {}),
        projectId,
        type,
        name: trimmedName,
        provider: provider.trim(),
        expiryDate,
        renewalCost: numericCost,
        billingCycle,
        autoRenew,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan aset.');
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? 'Ubah Aset' : 'Tambah Aset Baru'}
      subtitle="Pengingat Google Calendar otomatis dibuat (H-28, H-14, H-7, H-1, dan hari H pukul 08.55 WIB)."
      preventClose={saving}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="asset-name" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Nama Aset <span className="text-[#DC2626] dark:text-red-400">*</span>
            </label>
            <input
              id="asset-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={saving}
              placeholder="Contoh: kopinusantara.id"
              className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-[#0F172A] outline-none transition-colors focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400 dark:disabled:bg-slate-800/50"
            />
          </div>

          <div>
            <label htmlFor="asset-type" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Tipe Aset <span className="text-[#DC2626] dark:text-red-400">*</span>
            </label>
            <select
              id="asset-type"
              value={type}
              onChange={(e) => setType(e.target.value as AssetType)}
              disabled={saving}
              className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-[#0F172A] outline-none transition-colors focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-indigo-400 dark:disabled:bg-slate-800/50"
            >
              {TYPE_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {ASSET_TYPE_LABELS[opt]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="asset-project" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Proyek Terkait
            </label>
            <select
              id="asset-project"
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

          <div>
            <label htmlFor="asset-provider" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Provider
            </label>
            <input
              id="asset-provider"
              type="text"
              value={provider}
              onChange={(e) => setProvider(e.target.value)}
              disabled={saving}
              placeholder="Contoh: Niagahoster, Cloudflare, VPS"
              className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-[#0F172A] outline-none transition-colors focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400 dark:disabled:bg-slate-800/50"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="asset-expiry" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Tanggal Habis <span className="text-[#DC2626] dark:text-red-400">*</span>
            </label>
            <input
              id="asset-expiry"
              type="date"
              required
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
              disabled={saving}
              className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-[#0F172A] tabular-nums outline-none transition-colors focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-indigo-400 dark:disabled:bg-slate-800/50"
            />
          </div>

          <div>
            <label htmlFor="asset-cost" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Biaya Perpanjangan (Rp)
            </label>
            <input
              id="asset-cost"
              type="number"
              min="0"
              step="1000"
              inputMode="numeric"
              value={renewalCost}
              onChange={(e) => setRenewalCost(e.target.value)}
              disabled={saving}
              placeholder="150000"
              className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-[#0F172A] tabular-nums outline-none transition-colors focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400 dark:disabled:bg-slate-800/50"
            />
          </div>

          <div>
            <label htmlFor="asset-cycle" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Siklus Tagihan
            </label>
            <select
              id="asset-cycle"
              value={billingCycle}
              onChange={(e) => setBillingCycle(e.target.value as BillingCycle)}
              disabled={saving}
              className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-[#0F172A] outline-none transition-colors focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-indigo-400 dark:disabled:bg-slate-800/50"
            >
              {CYCLE_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {BILLING_CYCLE_LABELS[opt]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <label className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300">
          <input
            type="checkbox"
            checked={autoRenew}
            onChange={(e) => setAutoRenew(e.target.checked)}
            disabled={saving}
            className="h-4 w-4 rounded border-slate-300 accent-[#4F46E5] dark:border-slate-600"
          />
          <span>Perpanjangan otomatis (auto-renew) aktif di provider</span>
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
            {saving ? 'Menyimpan & Sinkron...' : initial ? 'Simpan Perubahan' : 'Simpan Aset'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
