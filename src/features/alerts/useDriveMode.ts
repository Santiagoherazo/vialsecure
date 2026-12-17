import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import * as Location from 'expo-location';
import * as Speech from 'expo-speech';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Vibration } from 'react-native';
import { startBackground, stopBackground, toFix } from './background';
import { Alert, Camera, CameraStates, deriveMotion, evaluate, Fix, MotionSample, PRESETS } from './engine';
import { ensureNotificationPermission } from './notify';
import { AlertSettings, DEFAULT_SETTINGS, loadSettings, loadState, saveState } from './storage';
import { getSpeechLatencyMs, noteSpeechLatency, warmUpSpeech } from './speech';

export interface Banner { text: string; stage: number; }
export interface Nearest { camera: Camera; distance: number; ahead: boolean; }

// Modo conducción con la app abierta: GPS continuo + motor de alertas + voz,
// vibración y banner. Si hay permiso de segundo plano, una tarea aparte toma el
// relevo cuando la app no está en pantalla (ver background.ts).
export function useDriveMode(cameras: Camera[]) {
  const [active, setActive] = useState(false);
  const [fix, setFix] = useState<Fix | null>(null);
  const [nearest, setNearest] = useState<Nearest | null>(null);
  const [banner, setBanner] = useState<Banner | null>(null);
  const [background, setBackground] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const subscription = useRef<Location.LocationSubscription | null>(null);
  const prevSample = useRef<MotionSample | null>(null);
  const state = useRef<CameraStates>({});
  const camerasRef = useRef<Camera[]>(cameras);
  const settings = useRef<AlertSettings>(DEFAULT_SETTINGS);
  const bgRef = useRef(false);
  const pendingRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => { camerasRef.current = cameras; }, [cameras]);

  // Precalienta el motor TTS al abrir la pantalla del mapa, antes de que el
  // usuario inicie la conducción. Así el primer aviso no paga el arranque en frío.
  useEffect(() => {
    warmUpSpeech();
  }, []);

  const reloadSettings = useCallback(async () => { settings.current = await loadSettings(); }, []);

  const deliver = useCallback((alert: Alert) => {
    if (settings.current.voice) {
      const t0 = Date.now();
      // Expo encola con QUEUE_ADD: hay que vaciar la cola para que el aviso no
      // espere al anterior. No se espera la promesa: el stop nativo corre antes
      // del speak y esperar el viaje de vuelta retrasa la voz.
      Speech.stop().catch(() => {});
      Speech.speak(alert.text, {
        language: 'es-CO',
        onStart: () => noteSpeechLatency(Date.now() - t0),
      });
    }
    if (settings.current.vibration) {
      Vibration.vibrate(alert.stage === 0 ? [0, 250] : [0, 300, 120, 300]);
    }
    setBanner({ text: alert.text, stage: alert.stage });
  }, []);

  const onFix = useCallback((loc: Location.LocationObject) => {
    const base = toFix(loc.coords);
    const sample: MotionSample = {
      lat: loc.coords.latitude, lng: loc.coords.longitude, t: loc.timestamp, accuracy: loc.coords.accuracy,
    };
    const motion = deriveMotion(prevSample.current, sample, { speed: base.speed, heading: base.heading });
    prevSample.current = sample;
    const f: Fix = { ...base, ...motion };
    setFix(f);
    // Con la app fuera de pantalla y segundo plano activo, avisa la tarea.
    if (AppState.currentState !== 'active' && bgRef.current) return;

    // La voz tarda en arrancar: adelanta el disparo lo que el carro avanza en
    // ese tiempo, más 5 m de margen. Así suena a 300 m o 5 m antes.
    const latencySec = getSpeechLatencyMs() / 1000;
    const lead = Math.min(80, 5 + (f.speed ?? 0) * latencySec);
    // El GPS puede saltar hasta ~0,5 s entre fixes; se anticipa un poco más
    // para programar la voz en el hito y no después de pasarlo.
    const lookahead = Math.min(40, (f.speed ?? 0) * 1.2);

    const result = evaluate(f, camerasRef.current, state.current, PRESETS[settings.current.preset], lead, lookahead);
    state.current = result.state;
    const n = result.nearestAhead ?? result.nearestAny;
    setNearest(n ? { ...n, ahead: !!result.nearestAhead } : null);

    // Mantén el motor TTS caliente mientras te acercas, pero lejos del punto:
    // calentar a menos de 400 m puede pisar el aviso que está por sonar.
    if (result.nearestAhead && result.nearestAhead.distance > 400 && result.nearestAhead.distance < 700) {
      warmUpSpeech();
    }

    if (result.alerts.length > 0) {
      const alert = result.alerts[0]; // el más cercano
      saveState(state.current);
      if (pendingRef.current) clearTimeout(pendingRef.current);
      if (alert.delayMs > 0) {
        pendingRef.current = setTimeout(() => {
          pendingRef.current = null;
          deliver(alert);
        }, alert.delayMs);
      } else {
        deliver(alert);
      }
    }
  }, [deliver]);

  // El aviso se oculta solo
  useEffect(() => {
    if (!banner) return;
    const t = setTimeout(() => setBanner(null), 9000);
    return () => clearTimeout(t);
  }, [banner]);

  // Sincroniza el estado con la tarea en segundo plano al cambiar de una a otra
  useEffect(() => {
    if (!active) return;
    const sub = AppState.addEventListener('change', async (next) => {
      if (next === 'active') state.current = await loadState();
      else await saveState(state.current);
    });
    return () => sub.remove();
  }, [active]);

  const start = useCallback(async () => {
    setMessage(null);
    // Precalienta el motor TTS mientras se piden permisos: la primera frase
    // tarda ~2 s si el motor arranca en frío.
    warmUpSpeech(true);
    try {
      const fg = await Location.requestForegroundPermissionsAsync();
      if (!fg.granted) {
        setMessage('Necesitamos tu ubicación para avisarte. Actívala en los ajustes del teléfono.');
        return;
      }
      settings.current = await loadSettings();
      state.current = await loadState();
      await ensureNotificationPermission();

      let bgOk = false;
      try {
        const bg = await Location.requestBackgroundPermissionsAsync();
        if (bg.granted) bgOk = await startBackground();
      } catch { bgOk = false; }
      bgRef.current = bgOk;
      setBackground(bgOk);
      if (!bgOk) setMessage('Sin ubicación en segundo plano: los avisos funcionan solo con la app abierta.');

      prevSample.current = null;
      subscription.current = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.BestForNavigation, timeInterval: 500, distanceInterval: 5 },
        onFix,
      );
      activateKeepAwakeAsync('conduccion');
      setActive(true);
    } catch {
      setMessage('No pudimos iniciar la conducción. Inténtalo de nuevo.');
    }
  }, [onFix]);

  const stop = useCallback(async () => {
    subscription.current?.remove();
    subscription.current = null;
    prevSample.current = null;
    if (pendingRef.current) {
      clearTimeout(pendingRef.current);
      pendingRef.current = null;
    }
    await stopBackground();
    deactivateKeepAwake('conduccion');
    Speech.stop();
    await saveState(state.current);
    bgRef.current = false;
    setBackground(false);
    setActive(false);
    setBanner(null);
    setNearest(null);
    setFix(null);
  }, []);

  useEffect(() => () => {
    subscription.current?.remove();
    if (pendingRef.current) clearTimeout(pendingRef.current);
  }, []);

  return { active, fix, nearest, banner, background, message, start, stop, reloadSettings };
}
