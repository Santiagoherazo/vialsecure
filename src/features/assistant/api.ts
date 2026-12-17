import { responder } from '../../lib/asistente';
import { META } from '../../lib/codigo';

export interface Citation { numero: string; titulo: string | null; }

export interface AssistantReply {
  ok: boolean;
  codigo?: string;           // se conserva por compatibilidad con la versión servidor
  respuesta: string;
  pasos: string[];
  articulos: Citation[];
  necesita_abogado: boolean;
  seguimientos: string[];
  fuente?: { ley: string; actualizado: string | null };
  restantes?: number;
  pregunta?: string | null;  // para no repetir la última pregunta
}

export interface ApiMessage { role: 'user' | 'assistant'; content: string; }

// El asistente es local: busca en el JSON del Código que viene con la app.
// Funciona sin conexión y no envía la conversación a ningún servidor.
export async function askAssistant(
  messages: ApiMessage[],
  preguntaPrevia?: string | null,
): Promise<AssistantReply> {
  const users = messages.filter((m) => m.role === 'user');
  const lastUser = users.at(-1);
  const prevUser = users.at(-2);
  const r = responder(lastUser?.content ?? '', preguntaPrevia, prevUser?.content ?? '');

  return {
    ok: true,
    respuesta: r.texto,
    pasos: [],
    articulos: r.articulos.map((a) => ({ numero: a.numero, titulo: a.titulo })),
    necesita_abogado: false,
    seguimientos: r.sugerencias,
    fuente: { ley: META.ley, actualizado: META.actualizado },
    pregunta: r.pregunta,
  };
}
