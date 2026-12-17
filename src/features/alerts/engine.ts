// Motor de alertas de proximidad. Es lógica PURA (sin React, sin GPS, sin
// notificaciones) para poder probarla con simulaciones de conducción.
//
// Decisiones de diseño:
// - Los avisos son por TIEMPO de anticipación (no por metros fijos): a 80 km/h
//   avisar a 20 m es medio segundo; a 30 km/h es suficiente. La distancia se
//   calcula como velocidad × segundos, con un mínimo y un máximo.
// - Hay dos etapas: un aviso temprano y uno cercano.
// - Solo se avisa de puntos que están ADELANTE y en el sentido de marcha
//   (la calzada contraria no debe disparar alertas).
// - Cada etapa se dispara una sola vez por pasada; el punto se "rearma" al
//   alejarse lo suficiente.

export interface Camera {
  id: string;
  lat: number;
  lng: number;
  label: string | null;
  kind: string | null;
  speedLimit: number | null; // km/h, si se conoce
  bearing: number | null;    // sentido que vigila (grados 0-359), si se conoce
  // Validación comunitaria. Solo los puntos 'validada' generan avisos; los
  // 'pendiente' se ven en el mapa pero no avisan. Si falta, se asume validada.
  validation?: 'pendiente' | 'validada' | 'rechazada';
  origin?: 'oficial' | 'comunidad';
  confirmations?: number;
  notSeen?: number;
  myVote?: 'nueva' | 'existe' | 'no_vista' | null;
  // Datos de la ficha (los 3 últimos solo llegan con el plan Plus; null = sin verificar)
  signage?: boolean | null;
  certification?: boolean | null;
  operatorLicensed?: boolean | null;
  planRequired?: boolean;
}

export interface Fix {
  lat: number;
  lng: number;
  speed: number | null;    // m/s, null si no es válida
  heading: number | null;  // grados, null si no es válido
  accuracy: number | null; // metros
}

export interface StageConfig { leadSeconds: number; minMeters: number; maxMeters: number; }

export interface EngineConfig {
  stages: StageConfig[];       // de la más lejana (0) a la más cercana (n-1)
  minSpeed: number;            // m/s por debajo de la cual no se avisa (caminando, detenido)
  aheadHalfAngle: number;      // grados: el punto debe estar dentro de este cono al frente
  directionHalfAngle: number;  // grados: tolerancia respecto al sentido vigilado
  rearmMeters: number;         // al alejarse más que esto, el punto se rearma
  maxAccuracy: number;         // metros: con peor precisión no se dispara nada
}

export interface CamState { fired: number; passed: boolean; }
export type CameraStates = Record<string, CamState>;

export interface Alert {
  camera: Camera;
  stage: number;
  distance: number;
  // Espera recomendada antes de hablar para que la voz suene en el hito
  // (p. ej. 300 m) aunque el fix haya llegado antes. 0 = inmediato.
  delayMs: number;
  text: string;
}

export interface EvaluateResult {
  alerts: Alert[];
  state: CameraStates;
  nearestAhead: { camera: Camera; distance: number } | null;
  nearestAny: { camera: Camera; distance: number } | null;
}

export type PresetKey = 'temprano' | 'normal' | 'tarde';

const BASE = { minSpeed: 4, aheadHalfAngle: 60, directionHalfAngle: 60, rearmMeters: 800, maxAccuracy: 60 };

// "normal" imita la señalización que Medellín pone a 200 y 100 m de cada punto.
export const PRESETS: Record<PresetKey, EngineConfig> = {
  temprano: { ...BASE, stages: [{ leadSeconds: 16, minMeters: 300, maxMeters: 600 }, { leadSeconds: 7, minMeters: 120, maxMeters: 220 }] },
  normal: { ...BASE, stages: [{ leadSeconds: 12, minMeters: 200, maxMeters: 400 }, { leadSeconds: 5, minMeters: 80, maxMeters: 150 }] },
  tarde: { ...BASE, stages: [{ leadSeconds: 9, minMeters: 150, maxMeters: 300 }, { leadSeconds: 3.5, minMeters: 50, maxMeters: 100 }] },
};

// ---------- Geometría ----------

const R = 6371000;
const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;

export function distanceMeters(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// Rumbo inicial de a hacia b, en grados [0, 360)
export function bearingDeg(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const dLng = rad(b.lng - a.lng);
  const y = Math.sin(dLng) * Math.cos(rad(b.lat));
  const x = Math.cos(rad(a.lat)) * Math.sin(rad(b.lat)) - Math.sin(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.cos(dLng);
  return (deg(Math.atan2(y, x)) + 360) % 360;
}

// Diferencia angular absoluta, en [0, 180]
export function angleDiff(a: number, b: number): number {
  return Math.abs(((a - b + 540) % 360) - 180);
}

export interface MotionSample {
  lat: number; lng: number; t: number; accuracy?: number | null;
}

// Algunos GPS (y los proveedores de ubicación simulada) no entregan velocidad
// ni rumbo. Si hay dos posiciones válidas, se derivan del desplazamiento.
// Se es conservador con saltos y ruido para no disparar avisos falsos.
export function deriveMotion(
  prev: MotionSample | null,
  cur: MotionSample,
  given: { speed: number | null; heading: number | null },
): { speed: number | null; heading: number | null } {
  const out = { speed: given.speed, heading: given.heading };
  if (!prev) return out;
  const dt = (cur.t - prev.t) / 1000;
  if (!(dt >= 0.2 && dt <= 15)) return out;
  const d = distanceMeters(prev, cur);
  const minMove = Math.max(5, Math.min(cur.accuracy ?? 0, 15));
  if (d < minMove) return out;
  const v = d / dt;
  if (v > 70) return out; // >252 km/h: salto improbable

  const strongMove = d >= Math.max(10, (cur.accuracy ?? 0) * 2) && v >= 4;
  if (out.speed === null || (out.speed === 0 && strongMove)) out.speed = v;

  const derivedHeading = bearingDeg(prev, cur);
  const missingHeading = out.heading === null || out.heading < 0;
  const zeroHeadingWrong = out.heading === 0 && strongMove && angleDiff(derivedHeading, out.heading) > 30;
  if (missingHeading || zeroHeadingWrong) out.heading = derivedHeading;
  return out;
}

export const triggerDistance = (stage: StageConfig, speed: number) =>
  Math.min(stage.maxMeters, Math.max(stage.minMeters, speed * stage.leadSeconds));

// La voz tarda unos milisegundos en arrancar y el GPS entrega un fix por
// segundo. Este margen hace que el aviso suene en el hito redondo (300 m,
// 120 m...) o hasta 5 m antes, no después.
const VOICE_LEAD_METERS = 5;

// "Aviso a 200 m" suena mejor que "a 187 m"
export function roundDistance(m: number): number {
  return m >= 150 ? Math.round(m / 50) * 50 : Math.max(10, Math.round(m / 10) * 10);
}

// Texto para la voz y el banner. Se escribe como se habla: "60 kilómetros por
// hora" suena bien en TTS, mientras que "60 km/h" se lee mal.
export function describe(camera: Camera, stage: number, distance: number): string {
  const limit = camera.speedLimit
    ? ` Velocidad máxima ${camera.speedLimit} kilómetros por hora.`
    : '';
  return `Cuidado, fotomulta adelante a ${roundDistance(distance)} metros.${limit}`;
}

// Texto corto para la notificación del sistema (sin repetir el título).
export function describeNotification(camera: Camera, distance: number): string {
  const limit = camera.speedLimit ? ` · Velocidad máxima ${camera.speedLimit} km/h` : '';
  return `A ${roundDistance(distance)} m${limit}`;
}

// ---------- Evaluación ----------

function isAhead(fix: Fix, cam: Camera, cfg: EngineConfig): boolean {
  if (fix.heading === null) return false;
  const toCam = bearingDeg(fix, cam);
  if (angleDiff(fix.heading, toCam) > cfg.aheadHalfAngle) return false;
  if (cam.bearing !== null && angleDiff(fix.heading, cam.bearing) > cfg.directionHalfAngle) return false;
  return true;
}

export function evaluate(fix: Fix, cameras: Camera[], prev: CameraStates, cfg: EngineConfig, leadMeters = VOICE_LEAD_METERS, lookaheadMeters = 0): EvaluateResult {
  const alerts: Alert[] = [];
  const state: CameraStates = {};
  const speed = fix.speed ?? 0;
  const moving = fix.speed !== null && fix.speed >= cfg.minSpeed;
  const goodFix = fix.accuracy === null || fix.accuracy <= cfg.maxAccuracy;

  let nearestAhead: EvaluateResult['nearestAhead'] = null;
  let nearestAny: EvaluateResult['nearestAny'] = null;

  for (const cam of cameras) {
    if (cam.validation && cam.validation !== 'validada') continue; // pendientes y rechazadas no avisan
    const d = distanceMeters(fix, cam);
    if (!nearestAny || d < nearestAny.distance) nearestAny = { camera: cam, distance: d };

    let st: CamState = prev[cam.id] ?? { fired: -1, passed: false };
    if (d > cfg.rearmMeters) st = { fired: -1, passed: false };

    const ahead = isAhead(fix, cam, cfg);
    // Muy cerca el rumbo hacia el punto es inestable por el ruido del GPS:
    // no se marca "pasado" ahí para no perder el estado. Tampoco se marca
    // "pasado" con el vehículo detenido: un fix sin rumbo (0) o con rebote
    // del GPS marcaría la cámara como pasada y cancelaría el aviso cercano.
    if (!ahead && moving && d >= 25 && st.fired >= 0) st = { ...st, passed: true };

    if (ahead && !st.passed) {
      if (!nearestAhead || d < nearestAhead.distance) nearestAhead = { camera: cam, distance: d };

      if (moving && goodFix) {
        let fire = -1;
        for (let i = cfg.stages.length - 1; i > st.fired; i--) {
          const reach = triggerDistance(cfg.stages[i], speed) + leadMeters + lookaheadMeters;
          if (d <= reach) { fire = i; break; }
        }
        if (fire >= 0) {
          const trigger = triggerDistance(cfg.stages[fire], speed);
          const callPoint = trigger + leadMeters;
          const delayMs = d > callPoint && speed > 0 ? ((d - callPoint) / speed) * 1000 : 0;
          // Texto con la distancia a la que sonará la voz, no con la del fix:
          // si se programó con retraso sonará en el hito; si ya está dentro,
          // se descuenta lo que avanza durante el arranque del TTS.
          const latencyMeters = Math.max(0, leadMeters - VOICE_LEAD_METERS);
          const announced = delayMs > 0 ? trigger + VOICE_LEAD_METERS : Math.max(0, d - latencyMeters);
          alerts.push({ camera: cam, stage: fire, distance: d, delayMs, text: describe(cam, fire, announced) });
          st = { ...st, fired: fire };
        }
      }
    }

    if (st.fired >= 0 || st.passed) state[cam.id] = st;
  }

  // Si dos puntos disparan a la vez, el más cercano primero.
  alerts.sort((a, b) => a.distance - b.distance);
  return { alerts, state, nearestAhead, nearestAny };
}
