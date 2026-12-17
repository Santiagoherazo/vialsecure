import { supabase } from '../../lib/supabase';

export type Vote = 'existe' | 'no_vista';

export interface ReportOutcome {
  result?: 'creada' | 'ya_existia';
  cameraId: string;
  validation: 'pendiente' | 'validada' | 'rechazada';
  confirmations: number;
  notSeen: number;
}

// Mensajes que ve la persona para cada error que devuelve la base de datos.
const ERRORS: Record<string, string> = {
  muy_lejos: 'Acércate a menos de 150 metros del punto para poder reportarlo.',
  limite_diario: 'Llegaste al límite de reportes de hoy. Vuelve mañana.',
  no_autenticado: 'Inicia sesión para reportar.',
  camara_no_existe: 'Ese punto ya no está disponible.',
  ubicacion_invalida: 'No pudimos leer tu ubicación. Inténtalo de nuevo.',
  voto_invalido: 'No pudimos registrar tu reporte.',
};

function friendly(message: string): string {
  const key = Object.keys(ERRORS).find((k) => message.includes(k));
  return key ? ERRORS[key] : 'No pudimos enviar tu reporte. Revisa tu conexión e inténtalo de nuevo.';
}

const parse = (d: any): ReportOutcome => ({
  result: d.result, cameraId: d.camera_id, validation: d.validation,
  confirmations: d.confirmations, notSeen: d.not_seen,
});

export async function voteCamera(cameraId: string, vote: Vote, pos: { lat: number; lng: number }): Promise<ReportOutcome> {
  const { data, error } = await supabase.rpc('report_camera_vote', {
    p_camera_id: cameraId, p_vote: vote, p_lat: pos.lat, p_lng: pos.lng,
  });
  if (error) throw new Error(friendly(error.message));
  return parse(data);
}

export async function reportNewCamera(pos: { lat: number; lng: number }, heading: number | null): Promise<ReportOutcome> {
  const { data, error } = await supabase.rpc('report_new_camera', {
    p_lat: pos.lat, p_lng: pos.lng, p_heading: heading === null ? null : Math.round(heading),
  });
  if (error) throw new Error(friendly(error.message));
  return parse(data);
}
