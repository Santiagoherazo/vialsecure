// Edge Function: crea un caso, hace el triage y arranca el escalamiento.
//
// REGLA DE DISEÑO NO NEGOCIABLE: el triage CLASIFICA y ORGANIZA.
// Nunca redacta un documento con peso legal ni decide por el usuario;
// todo caso con consecuencias legales pasa a un abogado humano.
import { createClient } from 'npm:@supabase/supabase-js@2';

type CaseType = 'fotomulta' | 'choque' | 'inmovilizacion' | 'seguro_en_escena';
type Severity = 'nivel_1_basico' | 'nivel_2_reactivo' | 'nivel_3_crisis';

interface Payload {
  caseType: CaseType;
  description: string;
  cameraId?: string;
  forceUrgent?: boolean;
  lat?: number;
  lng?: number;
  evidencePaths?: string[]; // rutas dentro del bucket "evidencia"
}

const URGENT = ['herido', 'heridos', 'inconsciente', 'ambulancia', 'sangre',
  'retienen', 'reteniendo', 'llaves', 'no me deja', 'no quiere dejarme'];
const MEDIUM = ['no quiere conciliar', 'no quiere pagar', 'me niega', 'amenaza'];

// Ante señales mixtas siempre se escala hacia arriba: sobre-escalar
// cuesta poco, sub-escalar puede costar mucho.
function classify(type: CaseType, description: string, forceUrgent: boolean): Severity {
  if (forceUrgent) return 'nivel_3_crisis';
  const text = description.toLowerCase();
  if (URGENT.some((k) => text.includes(k))) return 'nivel_3_crisis';
  if (MEDIUM.some((k) => text.includes(k))) return 'nivel_2_reactivo';
  if (type === 'inmovilizacion' || type === 'choque' || type === 'seguro_en_escena') {
    return 'nivel_2_reactivo';
  }
  return 'nivel_1_basico';
}

Deno.serve(async (req) => {
  const cors = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  };
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });

  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...cors, 'Content-Type': 'application/json' },
    });

  // 1) Identificar al usuario con su propio JWT
  const authHeader = req.headers.get('Authorization') ?? '';
  const userClient = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_ANON_KEY')!,
    { global: { headers: { Authorization: authHeader } } },
  );
  const { data: userData, error: userError } = await userClient.auth.getUser();
  if (userError || !userData.user) return json({ error: 'No autenticado' }, 401);
  const userId = userData.user.id;

  // 2) Validar el payload
  let payload: Payload;
  try {
    payload = await req.json();
  } catch {
    return json({ error: 'JSON inválido' }, 400);
  }
  const validTypes: CaseType[] = ['fotomulta', 'choque', 'inmovilizacion', 'seguro_en_escena'];
  if (!validTypes.includes(payload.caseType) || typeof payload.description !== 'string') {
    return json({ error: 'caseType o description inválidos' }, 400);
  }

  // 3) Cliente con service role: solo el backend escribe severidad/estado
  const admin = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  );

  const severity = classify(payload.caseType, payload.description, payload.forceUrgent ?? false);
  const isCrisis = severity === 'nivel_3_crisis';

  const { data: created, error: insertError } = await admin
    .from('cases')
    .insert({
      user_id: userId,
      camera_id: payload.cameraId ?? null,
      case_type: payload.caseType,
      description: payload.description,
      severity,
      status: isCrisis ? 'escalado_urgente' : 'en_triage',
      location:
        payload.lat != null && payload.lng != null
          ? `SRID=4326;POINT(${payload.lng} ${payload.lat})`
          : null,
    })
    .select()
    .single();
  if (insertError) return json({ error: insertError.message }, 500);

  // 4) Evidencia: solo se aceptan rutas dentro de la carpeta del propio usuario
  const safePaths = (payload.evidencePaths ?? []).filter((p) => p.startsWith(`${userId}/`));
  if (safePaths.length) {
    await admin.from('case_evidence').insert(
      safePaths.map((storage_path) => ({ case_id: created.id, storage_path })),
    );
  }

  // 5) Fotomulta: arma el checklist de criterios verificables (orientativo)
  if (payload.caseType === 'fotomulta' && payload.cameraId) {
    const { data: cam } = await admin
      .from('cameras')
      .select('signage_reported, certification_verified, operator_licensed')
      .eq('id', payload.cameraId)
      .maybeSingle();

    if (cam) {
      const criteria = [
        { criterio: 'senalizacion_previa', cumple: cam.signage_reported },
        { criterio: 'certificacion_vigente', cumple: cam.certification_verified },
        { criterio: 'facultad_del_operador', cumple: cam.operator_licensed },
      ];
      const dudosos = criteria.filter((c) => c.cumple !== true).length;
      await admin.from('case_triage_results').insert({
        case_id: created.id,
        criteria,
        suggested_severity: 'nivel_2_reactivo',
        merit_summary: dudosos > 0
          ? `${dudosos} de ${criteria.length} criterios en duda. Un abogado debe confirmar si hay mérito real; este resumen es orientativo, no asesoría legal.`
          : 'No se encontraron irregularidades evidentes en los criterios verificables. Un abogado puede revisar el caso si lo deseas.',
      });
      await admin.from('cases').update({ status: 'en_revision_abogado' }).eq('id', created.id);
      created.status = 'en_revision_abogado';
    }
  }

  // 6) Crisis: abogado de turno; si no hay, queda "buscando_abogado" (visible
  //    para el usuario, nunca en silencio). El reintento ampliado con ventanas
  //    de 90 s / 3 min lo hará un job programado (pg_cron) — pendiente.
  if (isCrisis) {
    const { data: lawyer } = await admin
      .from('lawyers')
      .select('id')
      .eq('is_on_call', true)
      .limit(1)
      .maybeSingle();

    if (lawyer) {
      await admin.from('cases')
        .update({ assigned_lawyer_id: lawyer.id, status: 'asignado' })
        .eq('id', created.id);
      created.status = 'asignado';
      // TODO: push al abogado vía FCM
    } else {
      await admin.from('cases').update({ status: 'buscando_abogado' }).eq('id', created.id);
      created.status = 'buscando_abogado';
    }
  }

  return json({ id: created.id, severity, status: created.status }, 201);
});
