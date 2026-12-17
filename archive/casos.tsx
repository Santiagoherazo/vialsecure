import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Body, Button, Row, Screen, Section, SignBadge, Title } from '../../components/ui';
import { SIGN_FOR_CASE } from '../../content/situations';
import { supabase } from '../../lib/supabase';
import { CASE_LABEL, CaseRow, STATUS_LABEL } from '../../lib/types';

export default function Casos() {
  const router = useRouter();
  const [cases, setCases] = useState<CaseRow[]>([]);
  const [loaded, setLoaded] = useState(false);

  useFocusEffect(useCallback(() => {
    supabase
      .from('cases')
      .select('id, case_type, status, severity, description, created_at')
      .order('created_at', { ascending: false })
      .then(({ data }) => { setCases((data as CaseRow[]) ?? []); setLoaded(true); });
  }, []));

  return (
    <Screen headerless>
      <Title>Tus casos</Title>

      {loaded && cases.length === 0 ? (
        <Section>
          <Body muted>Cuando reportes un caso, lo verás aquí con su estado al día.</Body>
          <Button title="Reportar un caso" onPress={() => router.push('/caso/nuevo')} />
        </Section>
      ) : (
        <Section>
          {cases.map((c) => (
            <Row key={c.id} title={CASE_LABEL[c.case_type]}
              subtitle={`${STATUS_LABEL[c.status]}, ${new Date(c.created_at).toLocaleDateString('es-CO')}`}
              leading={<SignBadge kind={SIGN_FOR_CASE[c.case_type]} size={34} />}
              onPress={() => router.push(`/caso/${c.id}`)} />
          ))}
          {cases.length > 0 && (
            <Button title="Reportar otro caso" variant="secondary" onPress={() => router.push('/caso/nuevo')} style={{ marginTop: 20 }} />
          )}
        </Section>
      )}
    </Screen>
  );
}
