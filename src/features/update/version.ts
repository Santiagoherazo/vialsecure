export interface ApkRelease {
  version_code: number;
  version_name: string;
  storage_path: string;
  size_bytes: number;
  sha256: string;
  notes: string | null;
  mandatory: boolean;
  published_at: string;
}

export function parseBuildVersion(raw: string | number | null | undefined): number {
  if (typeof raw === 'number') return Number.isFinite(raw) ? Math.trunc(raw) : 0;
  if (!raw) return 0;
  const parsed = Number.parseInt(String(raw), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

export function isNewerBuild(current: number, remote: number): boolean {
  return Number.isFinite(current) && Number.isFinite(remote) && remote > current;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 MB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(1).replace('.', ',')} MB`;
}
