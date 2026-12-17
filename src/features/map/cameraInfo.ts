import type { Camera } from '../alerts/engine';

export type IconKey = 'cam-official' | 'cam-community' | 'cam-pending';
export type MapFilter = 'todos' | 'oficiales' | 'confirmados' | 'pendientes';

// Qué ícono lleva cada punto en el mapa
export function iconKey(c: Camera): IconKey {
  if (c.validation === 'pendiente') return 'cam-pending';
  return c.origin === 'comunidad' ? 'cam-community' : 'cam-official';
}

export function filterCameras(cameras: Camera[], filter: MapFilter): Camera[] {
  if (filter === 'todos') return cameras;
  return cameras.filter((c) => {
    const key = iconKey(c);
    return filter === 'oficiales' ? key === 'cam-official'
      : filter === 'confirmados' ? key === 'cam-community'
      : key === 'cam-pending';
  });
}

export function countByKind(cameras: Camera[]) {
  const out = { oficiales: 0, confirmados: 0, pendientes: 0 };
  for (const c of cameras) {
    const k = iconKey(c);
    if (k === 'cam-official') out.oficiales++;
    else if (k === 'cam-community') out.confirmados++;
    else out.pendientes++;
  }
  return out;
}

const POINTS = ['Norte', 'Noreste', 'Este', 'Sureste', 'Sur', 'Suroeste', 'Oeste', 'Noroeste'];
export function compass(bearing: number | null): string {
  if (bearing === null || !Number.isFinite(bearing)) return 'Sin registrar';
  return POINTS[Math.round((((bearing % 360) + 360) % 360) / 45) % 8];
}

export function kindLabel(kind: string | null): string {
  switch (kind) {
    case 'velocidad': return 'Velocidad';
    case 'semaforo': return 'Semáforo';
    case 'fotodeteccion': case null: return 'Fotodetección';
    default: return kind.charAt(0).toUpperCase() + kind.slice(1);
  }
}

export function statusPill(c: Camera): { label: string; tone: 'ok' | 'info' | 'warn' } {
  if (c.validation === 'pendiente') return { label: 'Pendiente', tone: 'warn' };
  return c.origin === 'comunidad' ? { label: 'Confirmado', tone: 'info' } : { label: 'Oficial', tone: 'ok' };
}

export const REQUIRED_CONFIRMATIONS = 3;

export function formatDistance(m: number): string {
  return m >= 1000 ? `${(m / 1000).toFixed(1).replace('.', ',')} km` : `${Math.max(10, Math.round(m / 10) * 10)} m`;
}

export const triState = (v: boolean | null | undefined) => (v === null || v === undefined ? 'Sin verificar' : v ? 'Sí' : 'No');

// Datos de la ficha para el mapa en formato GeoJSON (una sola capa, rápida)
export function toGeoJSON(cameras: Camera[]) {
  return {
    type: 'FeatureCollection' as const,
    features: cameras.map((c) => ({
      type: 'Feature' as const,
      geometry: { type: 'Point' as const, coordinates: [c.lng, c.lat] },
      properties: { id: c.id, icon: iconKey(c) },
    })),
  };
}
