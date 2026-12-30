import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Download,
  FileText,
  FolderKanban,
  Globe,
  LayoutDashboard,
  Lock,
  Moon,
  RefreshCw,
  Settings2,
  Sun,
} from 'lucide-react';
import type {
  AppData,
  Asset,
  AssetInput,
  Note,
  NoteInput,
  PageRoute,
  Project,
  ProjectInput,
  ServerStatus,
} from './types';
import {
  ApiError,
  clearSessionToken,
  deleteEntity,
  fetchAllData,
  getServerStatus,
  resyncAsset,
  saveAsset,
  saveNote,
  saveProject,
} from './services/api';
import { getTodayJakarta } from './utils/date';
import { useTheme } from './hooks/useTheme';
import { PinGate } from './components/PinGate';
import { ProjectForm } from './components/ProjectForm';
import { AssetForm } from './components/AssetForm';
import { RenewAssetModal } from './components/RenewAssetModal';
import { NoteEditor } from './components/NoteEditor';
import { ConfirmDialog } from './components/ConfirmDialog';
import { ToastContainer, type ToastMessage } from './components/Toast';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineBanner } from './components/OfflineBanner';
import { Dashboard } from './pages/Dashboard';
import { Projects } from './pages/Projects';
import { ProjectDetail } from './pages/ProjectDetail';
import { Assets } from './pages/Assets';
import { Notes } from './pages/Notes';

const NAV_ITEMS: { id: 'dashboard' | 'projects' | 'assets' | 'notes'; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'projects', label: 'Proyek', icon: FolderKanban },
  { id: 'assets', label: 'Aset', icon: Globe },
  { id: 'notes', label: 'Catatan', icon: FileText },
];

type DeleteTarget =
  | { entity: 'projects'; item: Project }
  | { entity: 'assets'; item: Asset }
  | { entity: 'notes'; item: Note };

function PageSkeleton() {
  return (
    <div className="space-y-6 animate-pulse" aria-busy="true" aria-label="Memuat data">
      <div className="space-y-2">
        <div className="h-7 w-40 rounded-lg bg-slate-200 dark:bg-slate-800" />
        <div className="h-4 w-72 max-w-full rounded-lg bg-slate-100 dark:bg-slate-800/60" />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {[1, 2, 3, 4].map((n) => (
          <div
            key={n}
            className="h-28 rounded-xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="h-3.5 w-20 rounded bg-slate-100 dark:bg-slate-800" />
            <div className="mt-4 h-7 w-16 rounded bg-slate-200 dark:bg-slate-700" />
            <div className="mt-2 h-3 w-24 rounded bg-slate-100 dark:bg-slate-800" />
          </div>
        ))}
      </div>
      <div className="space-y-3">
        <div className="h-5 w-48 rounded bg-slate-200 dark:bg-slate-800" />
        <div className="h-64 rounded-xl border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900" />
      </div>
    </div>
  );
}

export default function App() {
  const { isDark, toggleTheme } = useTheme();

  const [status, setStatus] = useState<ServerStatus | null>(null);
  const [statusLoading, setStatusLoading] = useState(true);
  const [statusError, setStatusError] = useState<string | null>(null);

  const [data, setData] = useState<AppData>({ projects: [], assets: [], notes: [] });
  const [dataLoading, setDataLoading] = useState(false);
  const [dataRefreshing, setDataRefreshing] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);

  const [route, setRoute] = useState<PageRoute>({ page: 'dashboard' });

  // Form modal states
  const [projectModal, setProjectModal] = useState<{ open: boolean; editing: Project | null }>({
    open: false,
    editing: null,
  });
  const [assetModal, setAssetModal] = useState<{
    open: boolean;
    editing: Asset | null;
    defaultProjectId: string;
  }>({ open: false, editing: null, defaultProjectId: '' });
  const [renewTarget, setRenewTarget] = useState<Asset | null>(null);
  const [noteModal, setNoteModal] = useState<{
    open: boolean;
    editing: Note | null;
    defaultProjectId: string;
  }>({ open: false, editing: null, defaultProjectId: '' });
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);

  // Loading flags to prevent double submit
  const [savingProject, setSavingProject] = useState(false);
  const [savingAsset, setSavingAsset] = useState(false);
  const [savingRenew, setSavingRenew] = useState(false);
  const [savingNote, setSavingNote] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [resyncingId, setResyncingId] = useState<string | null>(null);

  // Toasts
  const toastSeq = useRef(0);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback((type: 'success' | 'error', message: string) => {
    const id = ++toastSeq.current;
    setToasts((prev) => [...prev, { id, type, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const loadData = useCallback(async (isManualRefresh = false) => {
    if (isManualRefresh) {
      setDataRefreshing(true);
    } else {
      setDataLoading(true);
    }
    setDataError(null);

    try {
      const result = await fetchAllData();
      setData(result);
      setHasLoadedOnce(true);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        clearSessionToken();
        setStatus((prev) => (prev ? { ...prev, authenticated: false } : prev));
        return;
      }
      const message =
        err instanceof Error ? err.message : 'Gagal memuat data dari Google Sheets.';
      setDataError(message);
      if (isManualRefresh) {
        pushToast('error', message);
      }
    } finally {
      setDataLoading(false);
      setDataRefreshing(false);
    }
  }, [pushToast]);

  const checkStatus = useCallback(async () => {
    setStatusLoading(true);
    setStatusError(null);
    try {
      const serverStatus = await getServerStatus();
      setStatus(serverStatus);
      if (serverStatus.configured && (!serverStatus.pinRequired || serverStatus.authenticated)) {
        await loadData(false);
      }
    } catch (err) {
      setStatusError(
        err instanceof Error ? err.message : 'Tidak dapat menghubungi server aplikasi.'
      );
    } finally {
      setStatusLoading(false);
    }
  }, [loadData]);

  useEffect(() => {
    void checkStatus();
  }, [checkStatus]);

  const projectsById = useMemo(() => {
    const map = new Map<string, Project>();
    for (const p of data.projects) {
      map.set(p.id, p);
    }
    return map;
  }, [data.projects]);

  const activeNavId: 'dashboard' | 'projects' | 'assets' | 'notes' =
    route.page === 'project-detail' ? 'projects' : route.page;

  const activeProject =
    route.page === 'project-detail' ? projectsById.get(route.projectId) ?? null : null;

  // ---------- Handlers ----------

  function handleUnlocked() {
    setStatus((prev) => (prev ? { ...prev, authenticated: true } : prev));
    if (status?.configured) {
      void loadData(false);
    }
  }

  function handleLockPin() {
    clearSessionToken();
    setData({ projects: [], assets: [], notes: [] });
    setHasLoadedOnce(false);
    setStatus((prev) => (prev ? { ...prev, authenticated: false } : prev));
  }

  async function handleSaveProject(input: ProjectInput) {
    setSavingProject(true);
    const isRenameOrClientChange =
      Boolean(input.id) &&
      (() => {
        const existing = input.id ? projectsById.get(input.id) : undefined;
        return existing
          ? existing.name !== input.name || existing.clientName !== input.clientName
          : false;
      })();

    try {
      const saved = await saveProject(input);
      setData((prev) => {
        const exists = prev.projects.some((p) => p.id === saved.id);
        return {
          ...prev,
          projects: exists
            ? prev.projects.map((p) => (p.id === saved.id ? saved : p))
            : [saved, ...prev.projects],
        };
      });
      setProjectModal({ open: false, editing: null });
      pushToast('success', input.id ? 'Proyek berhasil diperbarui.' : 'Proyek baru berhasil ditambahkan.');
      if (isRenameOrClientChange) {
        void loadData(true);
      }
    } finally {
      setSavingProject(false);
    }
  }

  async function handleSaveAsset(input: AssetInput) {
    setSavingAsset(true);
    try {
      const saved = await saveAsset(input);
      setData((prev) => {
        const exists = prev.assets.some((a) => a.id === saved.id);
        return {
          ...prev,
          assets: exists
            ? prev.assets.map((a) => (a.id === saved.id ? saved : a))
            : [...prev.assets, saved],
        };
      });
      setAssetModal({ open: false, editing: null, defaultProjectId: '' });
      if (saved.syncStatus === 'error') {
        pushToast('error', 'Aset tersimpan, namun sinkronisasi Google Calendar gagal. Gunakan tombol Sinkron Ulang.');
      } else {
        pushToast(
          'success',
          input.id
            ? 'Aset diperbarui dan pengingat Google Calendar disinkronkan.'
            : 'Aset ditambahkan dan pengingat Google Calendar dibuat.'
        );
      }
    } finally {
      setSavingAsset(false);
    }
  }

  async function handleConfirmRenew(asset: Asset, newExpiryDate: string) {
    setSavingRenew(true);
    try {
      const saved = await saveAsset({
        id: asset.id,
        projectId: asset.projectId,
        type: asset.type,
        name: asset.name,
        provider: asset.provider,
        expiryDate: newExpiryDate,
        renewalCost: asset.renewalCost,
        billingCycle: asset.billingCycle,
        autoRenew: asset.autoRenew,
      });
      setData((prev) => ({
        ...prev,
        assets: prev.assets.map((a) => (a.id === saved.id ? saved : a)),
      }));
      setRenewTarget(null);
      if (saved.syncStatus === 'error') {
        pushToast('error', 'Tanggal diperbarui, namun sinkronisasi Calendar gagal. Klik Sinkron Ulang.');
      } else {
        pushToast('success', 'Perpanjangan dicatat dan pengingat kalender diperbarui.');
      }
    } finally {
      setSavingRenew(false);
    }
  }

  async function handleResyncAsset(asset: Asset) {
    if (resyncingId) return;
    setResyncingId(asset.id);
    try {
      const updated = await resyncAsset(asset.id);
      setData((prev) => ({
        ...prev,
        assets: prev.assets.map((a) => (a.id === updated.id ? updated : a)),
      }));
      if (updated.syncStatus === 'synced') {
        pushToast('success', `Pengingat Google Calendar untuk ${asset.name} berhasil disinkronkan.`);
      } else {
        pushToast('error', `Sinkronisasi kalender untuk ${asset.name} masih gagal.`);
      }
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Gagal menyinkronkan ulang aset.');
    } finally {
      setResyncingId(null);
    }
  }

  async function handleSaveNote(input: NoteInput) {
    setSavingNote(true);
    try {
      const saved = await saveNote(input);
      setData((prev) => {
        const exists = prev.notes.some((n) => n.id === saved.id);
        return {
          ...prev,
          notes: exists
            ? prev.notes.map((n) => (n.id === saved.id ? saved : n))
            : [saved, ...prev.notes],
        };
      });
      setNoteModal({ open: false, editing: null, defaultProjectId: '' });
      pushToast('success', input.id ? 'Catatan diperbarui.' : 'Catatan berhasil disimpan.');
    } finally {
      setSavingNote(false);
    }
  }

  async function handleTogglePinNote(note: Note) {
    try {
      const saved = await saveNote({
        id: note.id,
        projectId: note.projectId,
        title: note.title,
        content: note.content,
        pinned: !note.pinned,
      });
      setData((prev) => ({
        ...prev,
        notes: prev.notes.map((n) => (n.id === saved.id ? saved : n)),
      }));
      pushToast('success', saved.pinned ? 'Catatan disematkan.' : 'Sematan catatan dilepas.');
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Gagal memperbarui status pin.');
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await deleteEntity(deleteTarget.entity, deleteTarget.item.id);

      if (deleteTarget.entity === 'projects') {
        const projectId = deleteTarget.item.id;
        setData((prev) => ({
          projects: prev.projects.filter((p) => p.id !== projectId),
          assets: prev.assets.filter((a) => a.projectId !== projectId),
          notes: prev.notes.filter((n) => n.projectId !== projectId),
        }));
        if (route.page === 'project-detail' && route.projectId === projectId) {
          setRoute({ page: 'projects' });
        }
        pushToast('success', 'Proyek beserta aset, catatan, dan event kalender terkait telah dihapus.');
      } else if (deleteTarget.entity === 'assets') {
        const assetId = deleteTarget.item.id;
        setData((prev) => ({
          ...prev,
          assets: prev.assets.filter((a) => a.id !== assetId),
        }));
        pushToast('success', 'Aset dan pengingat Google Calendar terkait telah dihapus.');
      } else {
        const noteId = deleteTarget.item.id;
        setData((prev) => ({
          ...prev,
          notes: prev.notes.filter((n) => n.id !== noteId),
        }));
        pushToast('success', 'Catatan telah dihapus.');
      }
      setDeleteTarget(null);
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Gagal menghapus data.');
    } finally {
      setDeleting(false);
    }
  }

  function handleExportJson() {
    const payload = {
      app: 'Project Manager Sands',
      exportedAt: new Date().toISOString(),
      timezone: 'Asia/Jakarta',
      currency: 'IDR',
      projects: data.projects,
      assets: data.assets,
      notes: data.notes,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `project-manager-sands-${getTodayJakarta()}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    pushToast('success', 'Data berhasil diunduh sebagai file JSON.');
  }

  function navigateTo(page: 'dashboard' | 'projects' | 'assets' | 'notes') {
    setRoute({ page });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openProjectDetail(projectId: string) {
    setRoute({ page: 'project-detail', projectId });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // ---------- Early Gates ----------

  if (statusLoading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#F8FAFC] px-4 dark:bg-[#0B1120]">
        <div className="flex items-center gap-3 text-sm font-medium text-slate-500 dark:text-slate-400">
          <RefreshCw className="h-4 w-4 animate-spin text-[#4F46E5] dark:text-indigo-400" />
          Menghubungkan ke server...
        </div>
      </div>
    );
  }

  if (statusError) {
    return (
      <div className="relative flex min-h-dvh items-center justify-center bg-[#F8FAFC] px-4 dark:bg-[#0B1120]">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isDark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
          className="absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
        <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 text-center dark:border-slate-800 dark:bg-slate-900">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-[#DC2626]/10 text-[#DC2626] dark:bg-red-500/20 dark:text-red-400">
            <AlertCircle className="h-5 w-5" />
          </div>
          <h1 className="text-lg font-bold text-[#0F172A] dark:text-slate-100">Gagal Menghubungi Server</h1>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">{statusError}</p>
          <button
            type="button"
            onClick={() => void checkStatus()}
            className="mt-5 inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#4F46E5] px-4 text-sm font-semibold text-white hover:bg-[#4338CA]"
          >
            <RefreshCw className="h-4 w-4" />
            Coba Lagi
          </button>
        </div>
      </div>
    );
  }

  if (status?.pinRequired && !status.authenticated) {
    return (
      <PinGate
        onUnlocked={handleUnlocked}
        initialRateLimited={status.rateLimited}
        initialRetryAfterSeconds={status.retryAfterSeconds}
        isDark={isDark}
        onToggleTheme={toggleTheme}
      />
    );
  }

  if (status && !status.configured) {
    return (
      <div className="relative flex min-h-dvh items-center justify-center bg-[#F8FAFC] px-4 py-10 dark:bg-[#0B1120]">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isDark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
          className="absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
        <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 sm:p-8">
          <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-[#4F46E5]/10 text-[#4F46E5] dark:bg-indigo-500/20 dark:text-indigo-400">
            <Settings2 className="h-5 w-5" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-[#0F172A] dark:text-slate-100">
            Project Manager Sands
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            Aplikasi belum terhubung ke backend Google Apps Script. Tambahkan variabel berikut pada panel{' '}
            <strong>Secrets</strong> server (bukan di browser):
          </p>
          <ul className="mt-4 space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300">
            <li>
              <code className="font-mono font-semibold text-[#0F172A] dark:text-slate-100">APPS_SCRIPT_URL</code> — URL Web App Apps Script (berakhiran <code className="font-mono">/exec</code>)
            </li>
            <li>
              <code className="font-mono font-semibold text-[#0F172A] dark:text-slate-100">APPS_SCRIPT_TOKEN</code> — token dari hasil fungsi <code className="font-mono">setup()</code>
            </li>
            <li>
              <code className="font-mono font-semibold text-[#0F172A] dark:text-slate-100">APP_PIN</code> — opsional, jika diisi aplikasi akan meminta PIN saat dibuka
            </li>
          </ul>
          {status.configMessage && (
            <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">{status.configMessage}</p>
          )}
          <div className="mt-6 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void checkStatus()}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#4F46E5] px-4 text-sm font-semibold text-white hover:bg-[#4338CA]"
            >
              <RefreshCw className="h-4 w-4" />
              Periksa Koneksi Ulang
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ---------- Main Authenticated Layout ----------

  const deleteDialogContent = (() => {
    if (!deleteTarget) return null;
    if (deleteTarget.entity === 'projects') {
      const relatedAssets = data.assets.filter((a) => a.projectId === deleteTarget.item.id).length;
      const relatedNotes = data.notes.filter((n) => n.projectId === deleteTarget.item.id).length;
      return {
        title: 'Hapus Proyek?',
        description: `Proyek "${deleteTarget.item.name}" akan dihapus permanen. ${relatedAssets} aset terkait (beserta pengingat Google Calendar-nya) dan ${relatedNotes} catatan juga akan ikut terhapus.`,
      };
    }
    if (deleteTarget.entity === 'assets') {
      return {
        title: 'Hapus Aset?',
        description: `Aset "${deleteTarget.item.name}" beserta event pengingat di Google Calendar akan dihapus permanen.`,
      };
    }
    return {
      title: 'Hapus Catatan?',
      description: `Catatan "${deleteTarget.item.title}" akan dihapus permanen dari Google Sheets.`,
    };
  })();

  return (
    <div className="min-h-dvh bg-[#F8FAFC] text-[#0F172A] dark:bg-[#0B1120] dark:text-slate-100">
      {/* Sidebar Desktop */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[240px] flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 lg:flex">
        <div className="flex h-16 items-center px-6">
          <button
            type="button"
            onClick={() => navigateTo('dashboard')}
            className="whitespace-nowrap text-left text-base font-bold tracking-tight text-[#0F172A] dark:text-slate-100"
          >
            Project Manager Sands
          </button>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-2" aria-label="Navigasi utama">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeNavId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`flex h-10 w-full items-center gap-3 rounded-xl px-3.5 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[#4F46E5]/10 text-[#4F46E5] dark:bg-indigo-500/20 dark:text-indigo-300'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-[#0F172A] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="space-y-1 border-t border-slate-100 p-3 dark:border-slate-800">
          <PWAInstallButton variant="sidebar" />
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'}
            className="flex h-10 w-full items-center gap-3 rounded-xl px-3.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-[#0F172A] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            {isDark ? <Sun className="h-4 w-4 shrink-0" /> : <Moon className="h-4 w-4 shrink-0" />}
            <span>{isDark ? 'Mode Terang' : 'Mode Gelap'}</span>
          </button>
          <button
            type="button"
            onClick={() => void loadData(true)}
            disabled={dataRefreshing || dataLoading}
            className="flex h-10 w-full items-center gap-3 rounded-xl px-3.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-[#0F172A] disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <RefreshCw className={`h-4 w-4 shrink-0 ${dataRefreshing ? 'animate-spin' : ''}`} />
            <span>{dataRefreshing ? 'Memuat...' : 'Muat Ulang Data'}</span>
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            disabled={!hasLoadedOnce}
            className="flex h-10 w-full items-center gap-3 rounded-xl px-3.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-[#0F172A] disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <Download className="h-4 w-4 shrink-0" />
            <span>Ekspor JSON</span>
          </button>
          {status?.pinRequired && (
            <button
              type="button"
              onClick={handleLockPin}
              className="flex h-10 w-full items-center gap-3 rounded-xl px-3.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-[#DC2626] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-red-400"
            >
              <Lock className="h-4 w-4 shrink-0" />
              <span>Kunci PIN</span>
            </button>
          )}
        </div>
      </aside>

      {/* Mobile Top Header (compact, <= 52px) */}
      <header className="sticky top-0 z-30 flex h-[52px] items-center justify-between gap-2 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95 lg:hidden">
        <button
          type="button"
          onClick={() => navigateTo('dashboard')}
          className="truncate text-sm font-bold tracking-tight text-[#0F172A] dark:text-slate-100"
        >
          Project Manager Sands
        </button>

        <div className="flex shrink-0 items-center">
          <PWAInstallButton variant="icon" />
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'}
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => void loadData(true)}
            disabled={dataRefreshing || dataLoading}
            aria-label="Muat ulang data"
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <RefreshCw className={`h-4 w-4 ${dataRefreshing ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            disabled={!hasLoadedOnce}
            aria-label="Ekspor JSON"
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <Download className="h-4 w-4" />
          </button>
          {status?.pinRequired && (
            <button
              type="button"
              onClick={handleLockPin}
              aria-label="Kunci PIN"
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Lock className="h-4 w-4" />
            </button>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="lg:pl-[240px]">
        <div className="mx-auto max-w-6xl px-4 pb-24 pt-5 sm:px-6 sm:pt-7 lg:px-8 lg:pb-12">
          {dataError && (
            <div
              role="alert"
              className="mb-5 flex flex-col gap-3 rounded-xl border border-[#DC2626]/25 bg-white p-4 dark:border-red-500/35 dark:bg-slate-900 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-2.5 text-sm text-[#B91C1C] dark:text-red-300">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{dataError}</span>
              </div>
              <button
                type="button"
                onClick={() => void loadData(hasLoadedOnce)}
                disabled={dataRefreshing || dataLoading}
                className="inline-flex min-h-[36px] shrink-0 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${dataRefreshing ? 'animate-spin' : ''}`} />
                Coba Lagi
              </button>
            </div>
          )}

          {dataLoading && !hasLoadedOnce ? (
            <PageSkeleton />
          ) : (
            <>
              {route.page === 'dashboard' && (
                <Dashboard
                  projects={data.projects}
                  assets={data.assets}
                  projectsById={projectsById}
                  resyncingId={resyncingId}
                  onAddProject={() => setProjectModal({ open: true, editing: null })}
                  onAddAsset={() =>
                    setAssetModal({ open: true, editing: null, defaultProjectId: '' })
                  }
                  onEditAsset={(asset) =>
                    setAssetModal({ open: true, editing: asset, defaultProjectId: asset.projectId })
                  }
                  onDeleteAsset={(asset) => setDeleteTarget({ entity: 'assets', item: asset })}
                  onRenewAsset={(asset) => setRenewTarget(asset)}
                  onResyncAsset={(asset) => void handleResyncAsset(asset)}
                  onOpenProject={openProjectDetail}
                  onGoToAssets={() => navigateTo('assets')}
                />
              )}

              {route.page === 'projects' && (
                <Projects
                  projects={data.projects}
                  assets={data.assets}
                  notes={data.notes}
                  onAddProject={() => setProjectModal({ open: true, editing: null })}
                  onOpenProject={openProjectDetail}
                />
              )}

              {route.page === 'project-detail' && activeProject && (
                <ProjectDetail
                  project={activeProject}
                  assets={data.assets.filter((a) => a.projectId === activeProject.id)}
                  notes={data.notes.filter((n) => n.projectId === activeProject.id)}
                  projectsById={projectsById}
                  resyncingId={resyncingId}
                  onBack={() => navigateTo('projects')}
                  onEditProject={(project) => setProjectModal({ open: true, editing: project })}
                  onDeleteProject={(project) =>
                    setDeleteTarget({ entity: 'projects', item: project })
                  }
                  onAddAsset={(projectId) =>
                    setAssetModal({ open: true, editing: null, defaultProjectId: projectId })
                  }
                  onEditAsset={(asset) =>
                    setAssetModal({
                      open: true,
                      editing: asset,
                      defaultProjectId: asset.projectId,
                    })
                  }
                  onDeleteAsset={(asset) => setDeleteTarget({ entity: 'assets', item: asset })}
                  onRenewAsset={(asset) => setRenewTarget(asset)}
                  onResyncAsset={(asset) => void handleResyncAsset(asset)}
                  onAddNote={(projectId) =>
                    setNoteModal({ open: true, editing: null, defaultProjectId: projectId })
                  }
                  onEditNote={(note) =>
                    setNoteModal({ open: true, editing: note, defaultProjectId: note.projectId })
                  }
                  onDeleteNote={(note) => setDeleteTarget({ entity: 'notes', item: note })}
                  onTogglePinNote={(note) => void handleTogglePinNote(note)}
                />
              )}

              {route.page === 'project-detail' && !activeProject && (
                <div className="rounded-xl border border-dashed border-slate-200 bg-white px-6 py-12 text-center dark:border-slate-700 dark:bg-slate-900">
                  <p className="text-sm text-slate-500 dark:text-slate-400">Proyek tidak ditemukan.</p>
                  <button
                    type="button"
                    onClick={() => navigateTo('projects')}
                    className="mt-3 text-sm font-semibold text-[#4F46E5] hover:underline dark:text-indigo-400"
                  >
                    Kembali ke Daftar Proyek
                  </button>
                </div>
              )}

              {route.page === 'assets' && (
                <Assets
                  assets={data.assets}
                  projectsById={projectsById}
                  resyncingId={resyncingId}
                  onAddAsset={() =>
                    setAssetModal({ open: true, editing: null, defaultProjectId: '' })
                  }
                  onEditAsset={(asset) =>
                    setAssetModal({
                      open: true,
                      editing: asset,
                      defaultProjectId: asset.projectId,
                    })
                  }
                  onDeleteAsset={(asset) => setDeleteTarget({ entity: 'assets', item: asset })}
                  onRenewAsset={(asset) => setRenewTarget(asset)}
                  onResyncAsset={(asset) => void handleResyncAsset(asset)}
                  onOpenProject={openProjectDetail}
                />
              )}

              {route.page === 'notes' && (
                <Notes
                  notes={data.notes}
                  projects={data.projects}
                  projectsById={projectsById}
                  onAddNote={() =>
                    setNoteModal({ open: true, editing: null, defaultProjectId: '' })
                  }
                  onEditNote={(note) =>
                    setNoteModal({ open: true, editing: note, defaultProjectId: note.projectId })
                  }
                  onDeleteNote={(note) => setDeleteTarget({ entity: 'notes', item: note })}
                  onTogglePinNote={(note) => void handleTogglePinNote(note)}
                  onOpenProject={openProjectDetail}
                />
              )}
            </>
          )}
        </div>
      </main>

      {/* Bottom Navigation Mobile (64px) */}
      <nav
        aria-label="Navigasi bawah"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 pb-safe backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95 lg:hidden"
      >
        <div className="grid h-16 grid-cols-4 items-center">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeNavId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`flex h-full min-h-[44px] flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
                  active
                    ? 'text-[#4F46E5] dark:text-indigo-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modals */}
      <ProjectForm
        open={projectModal.open}
        onClose={() => setProjectModal({ open: false, editing: null })}
        onSubmit={handleSaveProject}
        initial={projectModal.editing}
        saving={savingProject}
      />

      <AssetForm
        open={assetModal.open}
        onClose={() => setAssetModal({ open: false, editing: null, defaultProjectId: '' })}
        onSubmit={handleSaveAsset}
        projects={data.projects}
        initial={assetModal.editing}
        defaultProjectId={assetModal.defaultProjectId}
        saving={savingAsset}
      />

      <RenewAssetModal
        asset={renewTarget}
        onClose={() => setRenewTarget(null)}
        onConfirm={handleConfirmRenew}
        saving={savingRenew}
      />

      <NoteEditor
        open={noteModal.open}
        onClose={() => setNoteModal({ open: false, editing: null, defaultProjectId: '' })}
        onSubmit={handleSaveNote}
        projects={data.projects}
        initial={noteModal.editing}
        defaultProjectId={noteModal.defaultProjectId}
        saving={savingNote}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
        title={deleteDialogContent?.title ?? 'Konfirmasi Hapus'}
        description={deleteDialogContent?.description ?? ''}
        loading={deleting}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      <OfflineBanner />
    </div>
  );
}
