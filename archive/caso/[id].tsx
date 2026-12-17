import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Linking, Text } from 'react-native';
import { Body, Button, Notice, Row, Screen, Section, Small, Stepper, Title } from '../../components/ui';
import { supabase } from '../../lib/supabase';
import { font, useTheme } from '../../lib/theme';
import { CASE_LABEL, CaseRow, CaseStatus } from '../../lib/types';

interface Triage { criteria: { criterio: string; cumple: boolean | null }[]; merit_summary: string | null; }

const CRITERIA_LABEL: Record<string, string> = {
  senalizacion_previa: 'Señalización previa',
  certificacion_vigente: 'Certificación vigente del equipo',
  facultad_del_operador: 'Facultad legal del operador',
};

// Dónde está el caso en la secuencia y qué decirle al usuario en ese paso.
function progress(status: CaseStatus): { current: number; reviewLabel: string; note: string } {
  switch (status) {
    case 'reportado':
    case 'en_triage':
      return { current: 1, reviewLabel: 'En revisión', note: 'Estamos clasificando tu caso.' };
    case 'en_revision_abogado':
      return { current: 1, reviewLabel: 'En revisión', note: 'Un abogado revisa tu caso.' };
    case 'buscando_abogado':
    case 'escalado_urgente':
      return { current: 1, reviewLabel: 'Buscando abogado', note: 'Buscamos un abogado disponible. Esta pantalla se actualiza sola.' };
    case 'asignado':
      return { current: 2, reviewLabel: 'En revisión', note: 'Un abogado ya tiene tu caso y te contactará.' };
    case 'resuelto':
      return { current: 4, reviewLabel: 'En revisión', note: '' };
  }
}

export default function CasoDetalle() {
  const t = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [row, setRow] = useState<CaseRow | null>(null);
  const [triage, setTriage] = useState<Triage | null>(null);

  const load = useCallback(async () => {
    const [{ data: c }, { data: tr }] = await Promise.all([
      supabase.from('cases').select('id, case_type, status, severity, description, created_at').eq('id', id).maybeSingle(),
      supabase.from('case_triage_results').select('criteria, merit_summary').eq('case_id', id)
        .order('created_at', { ascending: false }).limit(1).maybeSingle(),
    ]);
    setRow(c as CaseRow | null);
    setTriage(tr as Triage | null);
  }, [id]);

  useEffect(() => { load(); }, [load]);

  // Mientras el caso se mueve, mostramos el estado real (nunca silencio).
  const live = row ? row.status !== 'resuelto' : false;
  useEffect(() => {
    if (!live) return;
    const timer = setInterval(load, 15000);
    return () => clearInterval(timer);
  }, [live, load]);

  if (!row) return <Screen><Body muted>Cargando tu caso…</Body></Screen>;

  const p = progress(row.status);
  const searching = row.status === 'buscando_abogado' || row.status === 'escalado_urgente';

  return (
    <Screen>
      <Title>{CASE_LABEL[row.case_type]}</Title>
      <Small>Reportado el {new Date(row.created_at).toLocaleString('es-CO')}</Small>

      <Section>
        <Stepper current={p.current} steps={[
          { label: 'Caso reportado' },
          { label: p.reviewLabel, note: p.note },
          { label: 'Abogado asignado', note: p.note },
          { label: 'Resuelto' },
        ]} />
      </Section>

      {searching && (
        <Notice tone="danger" title="¿Hay heridos o peligro?"
          action={<Button title="Llamar al 123" variant="danger" onPress={() => Linking.openURL('tel:123')} />}>
          Llama a emergencias mientras buscamos a tu abogado.
        </Notice>
      )}

      {triage && (
        <Section title="Lo que encontramos">
          <Small>Es una orientación, no asesoría legal.</Small>
          {triage.criteria.map((c) => (
            <Row key={c.criterio} title={CRITERIA_LABEL[c.criterio] ?? c.criterio}
              subtitle={c.cumple === null ? 'Sin verificar' : c.cumple ? 'Sin observaciones' : 'En duda'}
              leading={<Text style={{
                fontFamily: font.display, fontSize: 24,
                color: c.cumple === true ? t.ok : c.cumple === false ? t.danger : t.inkMuted,
              }}>{c.cumple === true ? '✓' : c.cumple === false ? '✗' : '?'}</Text>} />
          ))}
          {triage.merit_summary ? <Body style={{ marginTop: 14 }}>{triage.merit_summary}</Body> : null}
        </Section>
      )}

      {row.description ? (
        <Section title="Lo que reportaste">
          <Body muted>{row.description}</Body>
        </Section>
      ) : null}
    </Screen>
  );
}
