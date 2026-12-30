import { useState } from 'react';
import { Download, Share, Smartphone } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { Modal } from './Modal';

interface PWAInstallButtonProps {
  variant?: 'sidebar' | 'icon';
}

export function PWAInstallButton({ variant = 'sidebar' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  // Sembunyikan jika sudah terinstal dan berjalan di mode standalone
  if (isInstalled || (!isInstallable && !isIOS)) {
    return null;
  }

  const handleClick = () => {
    if (isInstallable) {
      void install();
    } else if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  return (
    <>
      {variant === 'sidebar' ? (
        <button
          type="button"
          onClick={handleClick}
          className="flex h-10 w-full items-center gap-3 rounded-xl bg-[#4F46E5]/10 px-3.5 text-sm font-semibold text-[#4F46E5] transition-colors hover:bg-[#4F46E5]/15 dark:bg-indigo-500/20 dark:text-indigo-300 dark:hover:bg-indigo-500/30"
        >
          <Smartphone className="h-4 w-4 shrink-0" />
          <span className="truncate">{isInstallable ? 'Instal Aplikasi' : 'Instal di iPhone'}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          aria-label={isInstallable ? 'Instal aplikasi' : 'Panduan instal di iPhone'}
          title={isInstallable ? 'Instal aplikasi' : 'Instal di iPhone'}
          className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-[#4F46E5] transition-colors hover:bg-[#4F46E5]/10 dark:text-indigo-400 dark:hover:bg-indigo-500/20"
        >
          <Download className="h-4 w-4" />
        </button>
      )}

      <Modal
        open={showIOSGuide}
        onClose={() => setShowIOSGuide(false)}
        title="Instal di iPhone / iPad"
        subtitle="Tambahkan Project Manager Sands ke layar utama agar mudah dibuka seperti aplikasi."
        size="sm"
      >
        <ol className="space-y-3 text-sm text-slate-700 dark:text-slate-300">
          <li className="flex items-start gap-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#4F46E5]/10 font-mono text-xs font-semibold text-[#4F46E5] dark:bg-indigo-500/20 dark:text-indigo-300">
              1
            </span>
            <span>
              Ketuk ikon <strong className="inline-flex items-center gap-1 font-semibold text-[#0F172A] dark:text-slate-100"><Share className="inline h-3.5 w-3.5" /> Bagikan</strong> di bilah bawah Safari.
            </span>
          </li>
          <li className="flex items-start gap-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#4F46E5]/10 font-mono text-xs font-semibold text-[#4F46E5] dark:bg-indigo-500/20 dark:text-indigo-300">
              2
            </span>
            <span>
              Gulir ke bawah lalu pilih <strong className="font-semibold text-[#0F172A] dark:text-slate-100">Tambahkan ke Layar Utama</strong> (<em>Add to Home Screen</em>).
            </span>
          </li>
          <li className="flex items-start gap-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#4F46E5]/10 font-mono text-xs font-semibold text-[#4F46E5] dark:bg-indigo-500/20 dark:text-indigo-300">
              3
            </span>
            <span>
              Ketuk <strong className="font-semibold text-[#0F172A] dark:text-slate-100">Tambah</strong> di pojok kanan atas untuk menyelesaikan instalasi.
            </span>
          </li>
        </ol>

        <button
          type="button"
          onClick={() => setShowIOSGuide(false)}
          className="mt-6 inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-[#4F46E5] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#4338CA] sm:min-h-[40px]"
        >
          Mengerti
        </button>
      </Modal>
    </>
  );
}
