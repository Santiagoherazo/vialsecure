// Edge Function "asistente": responde preguntas sobre el Código de Tránsito.
//
// Flujo: autentica → valida la conversación → busca artículos relevantes en la base
// de datos → (si hay) llama a Claude con SOLO esos artículos → valida la respuesta.
// La API key vive aquí como secreto; el teléfono nunca la ve.
//
// Secretos (supabase secrets set ...):
//   ANTHROPIC_API_KEY       obligatorio
//   ANTHROPIC_MODEL         opcional (por defecto claude-sonnet-5-5; los nombres de modelo
//                           cambian: confírmalo en la documentación de Anthropic)
//   ASSISTANT_DAILY_LIMIT   opcional, consultas por persona al día (por defecto 30)
import { createClient } from 'npm:@supabase/supabase-js@2';
import {
  anthropicBody, Article, buildSystemPrompt, CANNED, extractAnswer, Meta, retrievalQuery,
  sanitizeMessages, validateAnswer,
} from './lib.ts';

const MODEL = Deno.env.get('ANTHROPIC_MODEL') ?? 'claude-sonnet-5-5';
const DAILY_LIMIT = Number(Deno.env.get('ASSISTANT_DAILY_LIMIT') ?? '30');
const ANTHROPIC_URL = 'https://api.anthropic.com/v1/messages';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const reply = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

// Respuesta sin contenido del modelo (errores, límites, sin datos)
const plain = (codigo: string, respuesta: string, status = 200) =>
  reply({ ok: false, codigo, respuesta, pasos: [], articulos: [], necesita_abogado: false, seguimientos: [] }, status);

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return plain('metodo', 'Método no permitido.', 405);

  const apiKey = Deno.env.get('ANTHROPIC_API_KEY');
  if (!apiKey) {
    console.error('Falta el secreto ANTHROPIC_API_KEY');
    return plain('config', CANNED.error, 500);
  }

  // 1) Quién pregunta (con su propio JWT)
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '').trim();
  if (!token) return plain('no_autenticado', 'Inicia sesión para usar el asistente.', 401);
  const userClient = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!);
  const { data: userData, error: userError } = await userClient.auth.getUser(token);
  if (userError || !userData.user) return plain('no_autenticado', 'Inicia sesión para usar el asistente.', 401);
  const userId = userData.user.id;

  // 2) La conversación
  let body: { messages?: unknown };
  try { body = await req.json(); } catch { return plain('json', 'Solicitud inválida.', 400); }
  const messages = sanitizeMessages(body.messages);
  if (!messages) return plain('mensajes', 'Escribe tu pregunta para empezar.', 400);

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

  // 3) ¿Hay Código real cargado? Con datos de prueba no se responde.
  const { data: meta } = await admin.from('codigo_meta').select('ley, fuente, actualizado, sample').maybeSingle();
  if (!meta || (meta as Meta).sample) return plain('sin_datos', CANNED.sinDatos);

  // 4) Artículos relevantes. Si no hay, no se llama al modelo (ni se gasta ni se arriesga a inventar).
  const { data: found, error: searchError } = await admin.rpc('buscar_articulos', { q: retrievalQuery(messages), n: 6 });
  if (searchError) { console.error('buscar_articulos:', searchError.message); return plain('busqueda', CANNED.error, 500); }
  const articles = (found ?? []) as Article[];
  if (!articles.length) return plain('sin_articulos', CANNED.sinArticulos);

  // 5) Límite diario (solo cuenta las consultas que llegan al modelo)
  const { data: remaining, error: usageError } = await admin.rpc('assistant_take', { p_user: userId, p_limit: DAILY_LIMIT });
  if (usageError) {
    if (usageError.message.includes('limite_diario')) return plain('limite_diario', CANNED.limite, 429);
    console.error('assistant_take:', usageError.message);
    return plain('uso', CANNED.error, 500);
  }

  // 6) Claude
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 45_000);
  let apiResponse: Response;
  try {
    apiResponse = await fetch(ANTHROPIC_URL, {
      method: 'POST',
      headers: { 'x-api-key': apiKey, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify(anthropicBody(MODEL, buildSystemPrompt(meta as Meta, articles), messages)),
      signal: controller.signal,
    });
  } catch (e) {
    console.error('Anthropic (red/tiempo):', e instanceof Error ? e.name : 'error');
    return plain('ocupado', CANNED.ocupado, 503);
  } finally {
    clearTimeout(timer);
  }

  if (!apiResponse.ok) {
    // No se registra el cuerpo de la solicitud (contiene la conversación de la persona).
    console.error('Anthropic respondió', apiResponse.status);
    return apiResponse.status === 429 || apiResponse.status === 529
      ? plain('ocupado', CANNED.ocupado, 503)
      : plain('modelo', CANNED.error, 502);
  }

  const raw = extractAnswer(await apiResponse.json());
  if (!raw) return plain('vacia', CANNED.error, 502);

  return reply({
    ok: true,
    ...validateAnswer(raw, articles),
    fuente: { ley: (meta as Meta).ley, actualizado: (meta as Meta).actualizado },
    restantes: remaining,
  });
});
