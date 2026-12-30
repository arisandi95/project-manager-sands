import { ExternalLink, GitBranch, ChevronRight } from 'lucide-react';
import type { Asset, Project } from '../types';
import { ProjectStatusBadge, ExpiryBadge } from './StatusBadge';
import { formatDateId, getDaysRemaining, getExpiryUrgency } from '../utils/date';
import { isSafeHttpUrl } from '../utils/url';

interface ProjectCardProps {
  project: Project;
  assets: Asset[];
  noteCount: number;
  onOpen: (projectId: string) => void;
}

export function ProjectCard({ project, assets, noteCount, onOpen }: ProjectCardProps) {
  const nearestAsset = assets.length
    ? [...assets].sort((a, b) => getDaysRemaining(a.expiryDate) - getDaysRemaining(b.expiryDate))[0]
    : null;

  const hasValidUrl = isSafeHttpUrl(project.url);
  const hasValidRepo = isSafeHttpUrl(project.repoUrl);

  return (
    <article
      onClick={() => onOpen(project.id)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpen(project.id);
        }
      }}
      className="group flex cursor-pointer flex-col rounded-xl border border-slate-200/80 bg-white p-5 transition-colors hover:border-[#4F46E5]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5] dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-400/50"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-base font-semibold text-[#0F172A] group-hover:text-[#4F46E5] dark:text-slate-100 dark:group-hover:text-indigo-400">
            {project.name}
          </h3>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
            <span>{project.clientName || 'Tanpa klien'}</span>
            {project.clientContact && (
              <>
                <span aria-hidden="true">·</span>
                <span className="truncate">{project.clientContact}</span>
              </>
            )}
          </div>
        </div>
        <ProjectStatusBadge status={project.status} />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 tabular-nums dark:text-slate-400">
        <span>{assets.length} aset</span>
        <span aria-hidden="true">·</span>
        <span>{noteCount} catatan</span>
      </div>

      {nearestAsset && (
        <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
          <div className="min-w-0 truncate text-slate-600 dark:text-slate-400">
            <span className="font-medium text-[#0F172A] dark:text-slate-200">{nearestAsset.name}</span>
            <span className="mx-1.5 text-slate-300 dark:text-slate-600">·</span>
            <span className="tabular-nums">{formatDateId(nearestAsset.expiryDate)}</span>
          </div>
          <ExpiryBadge urgency={getExpiryUrgency(nearestAsset.expiryDate)} />
        </div>
      )}

      <div className="mt-auto flex items-center justify-between gap-2 pt-4">
        <div
          className="flex items-center gap-3 text-xs font-medium"
          onClick={(e) => e.stopPropagation()}
        >
          {hasValidUrl && (
            <a
              href={project.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[32px] items-center gap-1 text-[#4F46E5] hover:underline dark:text-indigo-400"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Situs
            </a>
          )}
          {hasValidRepo && (
            <a
              href={project.repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[32px] items-center gap-1 text-slate-600 hover:text-[#0F172A] hover:underline dark:text-slate-400 dark:hover:text-slate-100"
            >
              <GitBranch className="h-3.5 w-3.5" />
              Repo
            </a>
          )}
          {!hasValidUrl && !hasValidRepo && <span className="text-slate-400 dark:text-slate-500">Belum ada tautan</span>}
        </div>

        <span className="inline-flex items-center gap-0.5 text-xs font-medium text-slate-400 group-hover:text-[#4F46E5] dark:text-slate-500 dark:group-hover:text-indigo-400">
          Detail
          <ChevronRight className="h-3.5 w-3.5" />
        </span>
      </div>
    </article>
  );
}
