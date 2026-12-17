import type { SignKind } from '../components/ui';
import type { CaseType } from '../lib/types';

// Las cuatro situaciones que el conductor puede reportar. Se usan en el
// inicio y en el selector de casos, para que siempre se llamen igual.
export const SITUATIONS: { label: string; hint: string; href: string; sign: SignKind }[] = [
  { label: 'Recibí una fotomulta', hint: 'Revisamos si el proceso fue válido.', href: '/caso/reporte?tipo=fotomulta', sign: 'regulation' },
  { label: 'Tuve un choque', hint: 'Una lista de pasos, aunque no tengas señal.', href: '/caso/choque', sign: 'warning' },
  { label: 'Me inmovilizaron el carro', hint: 'Documentamos el procedimiento.', href: '/caso/reporte?tipo=inmovilizacion', sign: 'no-parking' },
  { label: 'El seguro llegó a la escena', hint: 'Qué preguntar y qué no firmar.', href: '/caso/reporte?tipo=seguro_en_escena', sign: 'info' },
];

export const SIGN_FOR_CASE: Record<CaseType, SignKind> = {
  fotomulta: 'regulation',
  choque: 'warning',
  inmovilizacion: 'no-parking',
  seguro_en_escena: 'info',
};
