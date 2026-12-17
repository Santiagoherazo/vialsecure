import * as Application from 'expo-application';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { supabase } from '../../lib/supabase';
import { isNewerBuild, parseBuildVersion, type ApkRelease } from './version';

export type { ApkRelease };

const APK_BUCKET = 'apk';

export function isAndroid(): boolean {
  return Platform.OS === 'android';
}

export function currentVersionName(): string {
  return Application.nativeApplicationVersion
    ?? Constants.expoConfig?.version
    ?? '1.0.0';
}

export function currentBuildCode(): number {
  return parseBuildVersion(Application.nativeBuildVersion);
}

export function currentBuildLabel(): string {
  return Application.nativeBuildVersion
    ?? String(Constants.expoConfig?.android?.versionCode ?? '1');
}

/** Última versión activa publicada en Supabase, si es más nueva que la instalada. */
export async function findAvailableUpdate(): Promise<ApkRelease | null> {
  if (!isAndroid()) return null;
  const { data, error } = await supabase
    .from('apk_releases')
    .select('version_code, version_name, storage_path, size_bytes, sha256, notes, mandatory, published_at')
    .eq('active', true)
    .order('version_code', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  const release = data as ApkRelease | null;
  if (!release) return null;
  return isNewerBuild(currentBuildCode(), release.version_code) ? release : null;
}

export function apkPublicUrl(release: ApkRelease): string {
  return supabase.storage.from(APK_BUCKET).getPublicUrl(release.storage_path).data.publicUrl;
}

/**
 * Descarga el APK (verificando SHA-256) y abre el instalador de Android.
 * En web no se llama: el control de actualizaciones solo existe en Android.
 */
export async function downloadAndOpenInstaller(
  release: ApkRelease,
  onProgress?: (fraction: number | null) => void,
): Promise<void> {
  if (!isAndroid()) throw new Error('Las actualizaciones del APK solo aplican en Android.');

  const [{ File, Paths }, IntentLauncher] = await Promise.all([
    import('expo-file-system'),
    import('expo-intent-launcher'),
  ]);

  const fileName = `vialsecure-update-${release.version_code}.apk`;
  const destination = new File(Paths.cache, fileName);
  const expectedSha = release.sha256.toLowerCase();

  // Limpia APKs de versiones anteriores que hayan quedado en la caché.
  try {
    for (const entry of Paths.cache.list()) {
      if (entry instanceof File && entry.name.startsWith('vialsecure-update-') && entry.name !== fileName) {
        try { entry.delete(); } catch { /* archivo en uso o ya eliminado */ }
      }
    }
  } catch { /* si no se puede listar, seguimos con la descarga */ }

  let file: typeof destination | null = null;
  if (destination.exists) {
    try {
      const existingSha = (await destination.digest('SHA-256')).toLowerCase();
      if (existingSha === expectedSha) file = destination;
      else destination.delete();
    } catch {
      try { destination.delete(); } catch { /* nada */ }
    }
  }

  if (!file) {
    onProgress?.(0);
    const task = File.createDownloadTask(apkPublicUrl(release), destination, {
      headers: { Accept: 'application/vnd.android.package-archive' },
      onProgress: ({ bytesWritten, totalBytes }) => {
        const total = totalBytes > 0 ? totalBytes : release.size_bytes;
        onProgress?.(total > 0 ? Math.min(1, bytesWritten / total) : null);
      },
    });
    const downloaded = await task.downloadAsync();
    if (!downloaded) throw new Error('La descarga se canceló.');
    const actualSha = (await downloaded.digest('SHA-256')).toLowerCase();
    if (actualSha !== expectedSha) {
      try { downloaded.delete(); } catch { /* nada */ }
      throw new Error('El APK descargado no coincide con la huella SHA-256 publicada.');
    }
    file = downloaded;
    onProgress?.(1);
  }

  // FLAG_GRANT_READ_URI_PERMISSION = 1; el contentUri usa el FileProvider de Expo.
  await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
    data: file.contentUri,
    flags: 1,
    type: 'application/vnd.android.package-archive',
  });
}
