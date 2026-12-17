import { Text, View } from 'react-native';
import { Button, Caption, Label, Notice, ProgressBar, SheetHandle, SpeedLimitSign, Title } from '../../components/ui';
import { space, type, useTheme } from '../../lib/theme';
import type { Nearest } from '../alerts/useDriveMode';
import { formatDistance } from './cameraInfo';

const APPROACH_METERS = 500; // la barra se llena al acercarte desde esta distancia

export function DrivePanel({
  nearest, speedKmh, accent, messages, onStop,
}: {
  nearest: Nearest | null; speedKmh: number | null; accent: string;
  messages: { tone: 'info' | 'warn'; text: string }[]; onStop: () => void;
}) {
  const t = useTheme();
  const limit = nearest?.camera.speedLimit ?? null;
  const over = limit !== null && speedKmh !== null && speedKmh > limit;

  return (
    <View>
      <SheetHandle />
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <View style={{ flex: 1 }}>
          <Label>{nearest?.ahead ? 'Próximo punto' : 'Punto más cercano'}</Label>
          {nearest ? (
            <Text style={[type.metric, { color: accent }]}>{formatDistance(nearest.distance)}</Text>
          ) : (
            <Title style={{ marginTop: space.xs }}>Sin puntos cerca</Title>
          )}
        </View>
        {limit ? <SpeedLimitSign value={limit} size={56} /> : null}
      </View>

      {nearest && (
        <View style={{ marginTop: space.md }}>
          <ProgressBar value={1 - nearest.distance / APPROACH_METERS} color={accent} />
          <Caption muted style={{ marginTop: space.xs }}>{nearest.camera.label ?? 'Punto de fotodetección'}</Caption>
        </View>
      )}

      <View style={{
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: space.lg,
        backgroundColor: over ? t.dangerSoft : t.bg, borderRadius: 12, padding: space.md,
      }}>
        <Label style={over ? { color: t.onDangerSoft } : undefined}>{over ? 'Superas el límite' : 'Tu velocidad'}</Label>
        <Text style={[type.metricSmall, { color: over ? t.onDangerSoft : t.ink }]}>
          {speedKmh ?? '—'}<Text style={[type.label, { color: over ? t.onDangerSoft : t.inkMuted }]}> km/h</Text>
        </Text>
      </View>

      {messages.map((m, i) => <Notice key={i} tone={m.tone}>{m.text}</Notice>)}
      <Button title="Detener conducción" variant="secondary" icon="stop-circle-outline" onPress={onStop} style={{ marginTop: space.lg }} />
    </View>
  );
}
