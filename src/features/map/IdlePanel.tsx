import { Image, Text, View } from 'react-native';
import { Button, Callout, Caption, Notice, SheetHandle, Title } from '../../components/ui';
import { space, type, useTheme } from '../../lib/theme';

const ICONS = {
  oficiales: require('../../../assets/map/cam-official.png'),
  confirmados: require('../../../assets/map/cam-community.png'),
  pendientes: require('../../../assets/map/cam-pending.png'),
};

// Panel de reposo: qué significa cada ícono y el botón para empezar a conducir.
export function IdlePanel({
  counts, total, messages, onStart,
}: {
  counts: { oficiales: number; confirmados: number; pendientes: number }; total: number;
  messages: { tone: 'info' | 'warn'; text: string }[]; onStart: () => void;
}) {
  const t = useTheme();
  const items: { key: keyof typeof ICONS; label: string; hint: string }[] = [
    { key: 'oficiales', label: 'Oficiales', hint: 'Lista de la autoridad' },
    { key: 'confirmados', label: 'Confirmados', hint: 'Validados por conductores' },
    { key: 'pendientes', label: 'Pendientes', hint: 'Aún sin confirmar, no avisan' },
  ];
  return (
    <View>
      <SheetHandle />
      <Title>Alertas de fotodetección</Title>
      <Callout muted style={{ marginTop: space.xs }}>
        Te avisamos por voz y vibración antes de cada punto en tu ruta. Toca un ícono para ver sus datos.
      </Callout>

      <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.lg }}>
        {items.map((it) => (
          <View key={it.key} style={{ flex: 1, backgroundColor: t.bg, borderRadius: 12, padding: space.md, alignItems: 'center' }}>
            <Image source={ICONS[it.key]} style={{ width: 36, height: 36 }} />
            <Text style={[type.metricSmall, { color: t.ink, marginTop: 2 }]}>{counts[it.key]}</Text>
            <Caption muted style={{ textAlign: 'center' }}>{it.label}</Caption>
          </View>
        ))}
      </View>

      {total === 0 && <Notice>Aún no hay puntos cargados en esta zona.</Notice>}
      {messages.map((m, i) => <Notice key={i} tone={m.tone}>{m.text}</Notice>)}
      <Button title="Iniciar conducción" icon="navigate" onPress={onStart} disabled={total === 0} style={{ marginTop: space.lg }} />
    </View>
  );
}
