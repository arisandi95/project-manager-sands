import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export function OfflineBanner() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-4 bottom-20 z-40 mx-auto flex max-w-sm items-center gap-2.5 rounded-xl border border-[#D97706]/30 bg-white px-4 py-2.5 text-xs font-medium text-[#92400E] shadow-lg dark:border-amber-500/40 dark:bg-slate-900 dark:text-amber-300 lg:bottom-6 lg:left-[264px] lg:right-auto lg:mx-0"
    >
      <WifiOff className="h-4 w-4 shrink-0 text-[#D97706] dark:text-amber-400" />
      <span>Anda sedang offline. Perubahan akan memerlukan koneksi internet.</span>
    </div>
  );
}
