import AsyncStorage from '@react-native-async-storage/async-storage';
import { Camera, CameraStates, PresetKey } from './engine';

export interface AlertSettings {
  voice: boolean;
  vibration: boolean;
  preset: PresetKey;
}

export const DEFAULT_SETTINGS: AlertSettings = { voice: true, vibration: true, preset: 'normal' };

const SETTINGS_KEY = 'alert-settings-v1';
const STATE_KEY = 'alert-state-v1';
const CAMERAS_KEY = 'cameras-cache-v1';

export async function loadSettings(): Promise<AlertSettings> {
  try {
    const raw = await AsyncStorage.getItem(SETTINGS_KEY);
    return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : DEFAULT_SETTINGS;
  } catch { return DEFAULT_SETTINGS; }
}
export const saveSettings = (s: AlertSettings) => AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(s));

// El estado por punto (qué etapa ya se avisó) se comparte entre la app abierta
// y la tarea en segundo plano para no repetir avisos al cambiar de una a otra.
export async function loadState(): Promise<CameraStates> {
  try {
    const raw = await AsyncStorage.getItem(STATE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch { return {}; }
}
export const saveState = (s: CameraStates) => AsyncStorage.setItem(STATE_KEY, JSON.stringify(s));
export const clearState = () => AsyncStorage.removeItem(STATE_KEY);

export interface CameraCache { savedAt: number; center: { lat: number; lng: number }; cameras: Camera[]; }

export async function loadCameraCache(): Promise<CameraCache | null> {
  try {
    const raw = await AsyncStorage.getItem(CAMERAS_KEY);
    return raw ? (JSON.parse(raw) as CameraCache) : null;
  } catch { return null; }
}
export const saveCameraCache = (c: CameraCache) => AsyncStorage.setItem(CAMERAS_KEY, JSON.stringify(c));
