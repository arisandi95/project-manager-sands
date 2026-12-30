import { AlertCircle, CheckCircle2, Clock, RefreshCw } from 'lucide-react';
import type { ExpiryUrgency, ProjectStatus, SyncStatus } from '../types';
import { PROJECT_STATUS_LABELS } from '../types';

const URGENCY_CONFIG: Record<ExpiryUrgency, { label: string; className: string }> = {
  overdue: {
    label: 'Lewat',
    className: 'bg-[#DC2626]/10 text-[#B91C1C] dark:bg-red-500/20 dark:text-red-300',
  },
  critical: {
    label: '≤ 7 hari',
    className: 'bg-[#DC2626]/10 text-[#B91C1C] dark:bg-red-500/20 dark:text-red-300',
  },
  warning: {
    label: '≤ 30 hari',
    className: 'bg-[#D97706]/12 text-[#B45309] dark:bg-amber-500/20 dark:text-amber-300',
  },
  safe: {
    label: 'Aman',
    className: 'bg-[#16A34A]/10 text-[#15803D] dark:bg-emerald-500/20 dark:text-emerald-300',
  },
};

export function ExpiryBadge({ urgency }: { urgency: ExpiryUrgency }) {
  const cfg = URGENCY_CONFIG[urgency];
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-semibold tabular-nums ${cfg.className}`}
    >
      {cfg.label}
    </span>
  );
}

const PROJECT_STATUS_CLASS: Record<ProjectStatus, string> = {
  prospek: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  dikerjakan: 'bg-[#4F46E5]/10 text-[#4338CA] dark:bg-indigo-500/20 dark:text-indigo-300',
  live: 'bg-[#16A34A]/10 text-[#15803D] dark:bg-emerald-500/20 dark:text-emerald-300',
  maintenance: 'bg-[#D97706]/12 text-[#B45309] dark:bg-amber-500/20 dark:text-amber-300',
  selesai: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
};

export function ProjectStatusBadge({ status }: { status: ProjectStatus }) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium ${PROJECT_STATUS_CLASS[status]}`}
    >
      {PROJECT_STATUS_LABELS[status]}
    </span>
  );
}

export function SyncBadge({ status }: { status: SyncStatus }) {
  if (status === 'synced') {
    return (
      <span className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-medium text-[#15803D] dark:text-emerald-400">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
        Tersinkron
      </span>
    );
  }
  if (status === 'error') {
    return (
      <span className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-semibold text-[#DC2626] dark:text-red-400">
        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
        Gagal sinkron
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-medium text-[#D97706] dark:text-amber-400">
      <Clock className="h-3.5 w-3.5 shrink-0" />
      Menunggu
    </span>
  );
}

export function LoadingSpinner({ className = 'h-4 w-4' }: { className?: string }) {
  return <RefreshCw className={`animate-spin ${className}`} aria-hidden="true" />;
}
