export type ProjectStatus = 'prospek' | 'dikerjakan' | 'live' | 'maintenance' | 'selesai';
export type AssetType = 'domain' | 'server' | 'ssl' | 'lainnya';
export type BillingCycle = 'bulanan' | 'tahunan';
export type SyncStatus = 'synced' | 'pending' | 'error';
export type EntityName = 'projects' | 'assets' | 'notes';
export type ExpiryUrgency = 'overdue' | 'critical' | 'warning' | 'safe';

export interface Project {
  id: string;
  name: string;
  clientName: string;
  clientContact: string;
  status: ProjectStatus;
  url: string;
  repoUrl: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectInput {
  id?: string;
  name: string;
  clientName: string;
  clientContact: string;
  status: ProjectStatus;
  url: string;
  repoUrl: string;
}

export interface Asset {
  id: string;
  projectId: string;
  type: AssetType;
  name: string;
  provider: string;
  expiryDate: string; // YYYY-MM-DD
  renewalCost: number;
  billingCycle: BillingCycle;
  autoRenew: boolean;
  calendarEventId: string;
  syncStatus: SyncStatus;
  updatedAt: string;
}

export interface AssetInput {
  id?: string;
  projectId: string;
  type: AssetType;
  name: string;
  provider: string;
  expiryDate: string;
  renewalCost: number;
  billingCycle: BillingCycle;
  autoRenew: boolean;
}

export interface Note {
  id: string;
  projectId: string;
  title: string;
  content: string;
  pinned: boolean;
  updatedAt: string;
}

export interface NoteInput {
  id?: string;
  projectId: string;
  title: string;
  content: string;
  pinned: boolean;
}

export interface AppData {
  projects: Project[];
  assets: Asset[];
  notes: Note[];
}

export interface ServerStatus {
  pinRequired: boolean;
  authenticated: boolean;
  configured: boolean;
  configMessage: string | null;
  rateLimited: boolean;
  retryAfterSeconds: number;
}

export type PageRoute =
  | { page: 'dashboard' }
  | { page: 'projects' }
  | { page: 'project-detail'; projectId: string }
  | { page: 'assets' }
  | { page: 'notes' };

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  prospek: 'Prospek',
  dikerjakan: 'Dikerjakan',
  live: 'Live',
  maintenance: 'Maintenance',
  selesai: 'Selesai',
};

export const ASSET_TYPE_LABELS: Record<AssetType, string> = {
  domain: 'Domain',
  server: 'Server',
  ssl: 'SSL',
  lainnya: 'Lainnya',
};

export const BILLING_CYCLE_LABELS: Record<BillingCycle, string> = {
  bulanan: 'Bulanan',
  tahunan: 'Tahunan',
};
