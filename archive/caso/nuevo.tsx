import { useRouter } from 'expo-router';
import { Body, Row, Screen, SignBadge, Title } from '../../components/ui';
import { SITUATIONS } from '../../content/situations';

export default function Nuevo() {
  const router = useRouter();
  return (
    <Screen>
      <Title>¿Qué te pasó?</Title>
      <Body muted style={{ marginTop: 4, marginBottom: 12 }}>Elige la situación y armamos tu caso.</Body>
      {SITUATIONS.map((s) => (
        <Row key={s.label} title={s.label} subtitle={s.hint} leading={<SignBadge kind={s.sign} />}
          onPress={() => router.push(s.href)} />
      ))}
    </Screen>
  );
}
