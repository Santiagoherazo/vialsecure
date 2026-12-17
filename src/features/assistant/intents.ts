import type { IconName } from '../../components/ui';

// Puntos de partida del asistente: cada uno es una pregunta que se envía tal cual.
// El asistente responde SOLO con artículos del Código; estos textos no afirman nada.
export const INTENTS: { label: string; icon: IconName; prompt: string }[] = [
  { label: 'Me pusieron un comparendo', icon: 'document-text', prompt: 'Me pusieron un comparendo. ¿Qué debo hacer y qué dice el Código?' },
  { label: 'Me detuvo un agente', icon: 'shield', prompt: 'Un agente de tránsito me detuvo. ¿Qué me puede exigir y cuáles son mis derechos?' },
  { label: 'Cámaras y fotomultas', icon: 'camera', prompt: '¿Qué dice el Código sobre las cámaras de fotodetección y las fotomultas?' },
  { label: 'Tuve un choque', icon: 'car', prompt: 'Tuve un choque. ¿Qué debo hacer según el Código?' },
  { label: 'Documentos que debo portar', icon: 'card', prompt: '¿Qué documentos debo portar al conducir?' },
  { label: 'Límites de velocidad', icon: 'speedometer', prompt: '¿Cuáles son los límites de velocidad y qué pasa si los supero?' },
];
