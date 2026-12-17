import * as Location from 'expo-location';
import { supabase } from './supabase';
import { CaseStatus, CaseType } from './types';

export interface CreateCaseInput {
  caseType: CaseType;
  description: string;
  forceUrgent?: boolean;
  cameraId?: string;
  evidencePaths?: string[];
  lat?: number;
  lng?: number;
}

export interface CreateCaseResult { id: string; severity: string; status: CaseStatus; }

// El cliente NO decide severidad ni estado: eso lo hace la Edge Function.
export async function createCase(input: CreateCaseInput): Promise<CreateCaseResult> {
  const { data, error } = await supabase.functions.invoke('create-case', { body: input });
  if (error) throw new Error(error.message);
  return data as CreateCaseResult;
}

// Sube una foto al bucket privado, dentro de la carpeta del propio usuario
// (las políticas de Storage solo dejan escribir ahí).
export async function uploadEvidence(uri: string, userId: string): Promise<string> {
  const response = await fetch(uri);
  const bytes = await response.arrayBuffer();
  const ext = (uri.split('.').pop() ?? 'jpg').toLowerCase().split('?')[0];
  const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage
    .from('evidencia')
    .upload(path, bytes, { contentType: ext === 'png' ? 'image/png' : 'image/jpeg' });
  if (error) throw new Error(error.message);
  return path;
}

// Ubicación sin molestar: solo si el permiso ya fue concedido.
export async function quietLocation(): Promise<{ lat: number; lng: number } | null> {
  try {
    const perm = await Location.getForegroundPermissionsAsync();
    if (!perm.granted) return null;
    const pos = (await Location.getLastKnownPositionAsync()) ?? (await Location.getCurrentPositionAsync({}));
    return { lat: pos.coords.latitude, lng: pos.coords.longitude };
  } catch {
    return null;
  }
}
