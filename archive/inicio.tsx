import { useRouter } from 'expo-router';
import { Button, Display, Row, Screen, Section, SignBadge, Small, UrgentBar } from '../../components/ui';
import { SITUATIONS } from '../../content/situations';
import { useSession } from '../../lib/session';
import { supabase } from '../../lib/supabase';

const DRIVER_LABEL = {
  particular: 'Conductor particular',
  plataforma: 'Conductor de plataforma',
  taxista: 'Taxista',
} as const;

export default function Inicio() {
  const router = useRouter();
  const { profile } = useSession();

  return (
    <Screen headerless footer={<UrgentBar onPress={() => router.push('/caso/urgente')} />}>
      <Small>{profile?.driver_type ? DRIVER_LABEL[profile.driver_type] : 'Medellín'}</Small>
      <Display style={{ marginTop: 2 }}>¿Qué necesitas?</Display>

      <Section>
        {SITUATIONS.map((s) => (
          <Row key={s.label} title={s.label} subtitle={s.hint} leading={<SignBadge kind={s.sign} />}
            onPress={() => router.push(s.href)} />
        ))}
      </Section>

      <Section title="Antes de que pase">
        <Row title="Cámaras en tu ruta" subtitle="Dónde están y qué avisos hay cerca de ti."
          onPress={() => router.push('/mapa')} />
        <Row title="Tus derechos al volante" subtitle="Lecturas cortas para tu tipo de conductor."
          onPress={() => router.push('/aprende')} />
      </Section>

      <Button title="Cerrar sesión" variant="quiet" onPress={() => supabase.auth.signOut()} style={{ marginTop: 24 }} />
    </Screen>
  );
}
