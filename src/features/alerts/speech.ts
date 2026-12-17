import * as Speech from 'expo-speech';

// En Android el motor TTS arranca en frío la primera vez y puede tardar varios
// segundos en sonar. Listar las voces inicializa el motor, pero la síntesis y
// la salida de audio solo se calientan hablando. Una palabra corta a volumen 0
// deja el motor listo sin que el usuario oiga nada.
const WARM_TEXT = 'a';
const MIN_INTERVAL_MS = 30_000;

// Latencia observada entre pedir la locución y el primer audio. Se usa para
// adelantar el disparo: a 60 km/h, 1 s de arranque son ~17 m de diferencia.
const DEFAULT_LATENCY_MS = 800;
let lastLatencyMs = DEFAULT_LATENCY_MS;
let latencySamples = 0;
let lastWarmAt = 0;

export function getSpeechLatencyMs(): number {
  return lastLatencyMs;
}

// Guarda la latencia real de una locución. La primera del motor en frío puede
// tardar segundos y no representa el arranque normal, así que solo se usa si
// fue rápida; después se toman todas.
export function noteSpeechLatency(ms: number): void {
  latencySamples += 1;
  if (latencySamples === 1 && ms > 1500) return;
  lastLatencyMs = Math.max(150, Math.min(2000, ms));
}

export function warmUpSpeech(force = false): void {
  const now = Date.now();
  if (!force && now - lastWarmAt < MIN_INTERVAL_MS) return;
  lastWarmAt = now;

  // Inicializa el motor y la lista de voces en paralelo.
  Speech.getAvailableVoicesAsync().catch(() => {});

  // No pisar un aviso que ya esté sonando.
  Speech.isSpeakingAsync()
    .then((speaking) => {
      if (speaking) return;
      const t0 = Date.now();
      Speech.speak(WARM_TEXT, {
        language: 'es-CO',
        volume: 0,
        rate: 1.5,
        onStart: () => noteSpeechLatency(Date.now() - t0),
      });
    })
    .catch(() => {
      // Si el módulo no responde, el aviso real igual intentará hablar.
    });
}
