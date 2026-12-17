import { supabase } from '../../lib/supabase';
import { Camera, distanceMeters } from './engine';
import { loadCameraCache, saveCameraCache } from './storage';

const MAX_AGE_MS = 12 * 60 * 60 * 1000; // 12 h
const MAX_DRIFT_M = 5000;

interface Row {
  id: string; latitude: number; longitude: number; address: string | null;
  camera_type: string | null; status: 'activa' | 'inactiva' | 'sin_confirmar';
  bearing_deg: number | null; speed_limit_kmh: number | null;
  origin: 'oficial' | 'comunidad'; validation: 'pendiente' | 'validada' | 'rechazada';
  confirmations: number; not_seen: number; my_vote: 'nueva' | 'existe' | 'no_vista' | null;
  signage_reported: boolean | null; certification_verified: boolean | null;
  operator_licensed: boolean | null; plan_required: boolean;
}

const toCamera = (r: Row): Camera => ({
  id: r.id, lat: r.latitude, lng: r.longitude, label: r.address, kind: r.camera_type,
  speedLimit: r.speed_limit_kmh, bearing: r.bearing_deg,
  origin: r.origin, validation: r.validation, confirmations: r.confirmations,
  notSeen: r.not_seen, myVote: r.my_vote,
  signage: r.signage_reported, certification: r.certification_verified,
  operatorLicensed: r.operator_licensed, planRequired: r.plan_required,
});

// Las alertas NUNCA dependen de la red: se avisa con los puntos guardados en el
// teléfono. La red solo sirve para refrescar la lista cuando hay conexión.
export async function getCameras(center: { lat: number; lng: number }, force = false): Promise<Camera[]> {
  const cache = await loadCameraCache();
  const fresh = cache && Date.now() - cache.savedAt < MAX_AGE_MS && distanceMeters(center, cache.center) < MAX_DRIFT_M;
  if (fresh && !force) return cache!.cameras;

  const { data, error } = await supabase.rpc('cameras_nearby', { lat: center.lat, lng: center.lng, radius_m: 10000 });
  if (error || !data) return cache?.cameras ?? [];

  // Un punto marcado como inactivo no genera avisos; los pendientes se guardan
  // para mostrarlos en el mapa, pero el motor los ignora.
  const cameras = (data as Row[]).filter((r) => r.status !== 'inactiva').map(toCamera);

  // Una respuesta vacía puede ser una sesión vencida (la función exige
  // auth.uid()) o una consulta sin red. No borres el caché que ya tenía puntos:
  // si el centro sigue cerca, es mejor seguir avisando con lo guardado.
  if (cameras.length === 0) {
    return cache && distanceMeters(center, cache.center) < MAX_DRIFT_M ? cache.cameras : [];
  }

  await saveCameraCache({ savedAt: Date.now(), center, cameras });
  return cameras;
}
