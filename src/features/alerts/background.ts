import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { AppState } from 'react-native';
import { deriveMotion, describeNotification, evaluate, Fix, MotionSample, PRESETS } from './engine';
import { sendAlertNotification } from './notify';
import { loadCameraCache, loadSettings, loadState, saveState } from './storage';

export const TASK_NAME = 'alertas-camaras-segundo-plano';

export function toFix(c: Location.LocationObjectCoords): Fix {
  return {
    lat: c.latitude, lng: c.longitude,
    speed: c.speed !== null && c.speed >= 0 ? c.speed : null,
    heading: c.heading !== null && c.heading >= 0 ? c.heading : null,
    accuracy: c.accuracy,
  };
}

// Debe definirse al cargar la app (nivel de módulo) para que el sistema pueda
// despertarla en segundo plano.
TaskManager.defineTask(TASK_NAME, async ({ data, error }) => {
  if (error || !data) return;
  // Con la app abierta se encarga la pantalla de conducción (voz y banner).
  if (AppState.currentState === 'active') return;

  const { locations } = data as { locations: Location.LocationObject[] };
  const [cache, settings] = await Promise.all([loadCameraCache(), loadSettings()]);
  if (!cache?.cameras.length) return;

  let state = await loadState();
  let prev: MotionSample | null = null;
  for (const loc of locations) {
    const base = toFix(loc.coords);
    const sample: MotionSample = {
      lat: loc.coords.latitude, lng: loc.coords.longitude, t: loc.timestamp, accuracy: loc.coords.accuracy,
    };
    const motion = deriveMotion(prev, sample, { speed: base.speed, heading: base.heading });
    prev = sample;
    const fix = { ...base, ...motion };
    const result = evaluate(fix, cache.cameras, state, PRESETS[settings.preset]);
    state = result.state;
    for (const alert of result.alerts) {
      await sendAlertNotification('Fotomulta adelante', describeNotification(alert.camera, alert.distance));
    }
  }
  await saveState(state);
});

export async function startBackground(): Promise<boolean> {
  try {
    if (await Location.hasStartedLocationUpdatesAsync(TASK_NAME)) return true;
    await Location.startLocationUpdatesAsync(TASK_NAME, {
      accuracy: Location.Accuracy.BestForNavigation,
      activityType: Location.ActivityType.AutomotiveNavigation,
      timeInterval: 500,
      distanceInterval: 5,
      pausesUpdatesAutomatically: false,
      showsBackgroundLocationIndicator: true,
      foregroundService: {
        notificationTitle: 'Alertas de cámaras activas',
        notificationBody: 'Te avisamos antes de cada punto de fotodetección.',
      },
    });
    return true;
  } catch {
    // Expo Go y algunos dispositivos no permiten ubicación en segundo plano.
    return false;
  }
}

export async function stopBackground() {
  try {
    if (await Location.hasStartedLocationUpdatesAsync(TASK_NAME)) {
      await Location.stopLocationUpdatesAsync(TASK_NAME);
    }
  } catch { /* nada que detener */ }
}
