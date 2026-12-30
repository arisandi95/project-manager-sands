import { useState, type FormEvent } from 'react';
import { Lock, ArrowRight, Moon, Sun } from 'lucide-react';
import { ApiError, verifyPin } from '../services/api';
import { LoadingSpinner } from './StatusBadge';

interface PinGateProps {
  onUnlocked: () => void;
  initialRateLimited?: boolean;
  initialRetryAfterSeconds?: number;
  isDark: boolean;
  onToggleTheme: () => void;
}

export function PinGate({
  onUnlocked,
  initialRateLimited = false,
  initialRetryAfterSeconds = 0,
  isDark,
  onToggleTheme,
}: PinGateProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState(
    initialRateLimited
      ? `Terlalu banyak percobaan gagal. Silakan tunggu sekitar ${Math.max(1, Math.ceil(initialRetryAfterSeconds / 60))} menit.`
      : ''
  );
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!pin.trim() || submitting) return;
    setError('');
    setSubmitting(true);
    try {
      await verifyPin(pin.trim());
      setPin('');
      onUnlocked();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Gagal memverifikasi PIN. Silakan coba lagi.');
      }
      setPin('');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="relative flex min-h-dvh items-center justify-center bg-[#F8FAFC] px-4 py-10 dark:bg-[#0B1120]">
      <button
        type="button"
        onClick={onToggleTheme}
        aria-label={isDark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
        title={isDark ? 'Mode terang' : 'Mode gelap'}
        className="absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
      >
        {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      </button>

      <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 sm:p-8">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#4F46E5]/10 text-[#4F46E5] dark:bg-indigo-500/20 dark:text-indigo-400">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-[#0F172A] dark:text-slate-100">
            Project Manager Sands
          </h1>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            Masukkan PIN akses untuk membuka data proyek dan aset.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="app-pin-input"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              PIN Akses
            </label>
            <input
              id="app-pin-input"
              type="password"
              inputMode="numeric"
              autoFocus
              autoComplete="off"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              disabled={submitting}
              placeholder="Masukkan PIN"
              className="h-11 w-full rounded-xl border border-slate-200 bg-white px-4 text-center font-mono text-base tracking-[0.25em] text-[#0F172A] outline-none transition-colors focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400 dark:disabled:bg-slate-800/50"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl bg-[#DC2626]/8 px-3.5 py-2.5 text-xs font-medium text-[#B91C1C] dark:bg-red-500/15 dark:text-red-300"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || !pin.trim()}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#4F46E5] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#4338CA] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? (
              <>
                <LoadingSpinner className="h-4 w-4" />
                Memeriksa...
              </>
            ) : (
              <>
                Buka Aplikasi
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
