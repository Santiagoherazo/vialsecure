import { useRouter } from 'expo-router';
import { ScrollView, Text, useWindowDimensions, View } from 'react-native';
import {
  Button, Caption, DetailRow, Headline, IconBadge, Label, Notice, Pill, ProgressBar,
  SheetHandle, SpeedLimitSign, StatTile, Title,
} from '../../components/ui';
import { space, type, useTheme } from '../../lib/theme';
import { Camera } from '../alerts/engine';
import type { Vote } from '../alerts/reports';
import {
  compass, formatDistance, iconKey, kindLabel, REQUIRED_CONFIRMATIONS, statusPill, triState,
} from './cameraInfo';

// Ficha de un punto de fotodetección: aparece al tocar su ícono en el mapa.
export function CameraSheet({
  camera, distance, busy, notice, onVote, onClose,
}: {
  camera: Camera; distance: number | null; busy: boolean;
  notice: { tone: 'info' | 'warn'; text: string } | null;
  onVote: (v: Vote) => void; onClose: () => void;
}) {
  const t = useTheme();
  const router = useRouter();
  const { height } = useWindowDimensions();
  const pill = statusPill(camera);
  const pending = camera.validation === 'pendiente';
  const key = iconKey(camera);
  const tint = key === 'cam-pending' ? t.inkMuted : key === 'cam-community' ? t.brand : t.warn;
  const tintBg = key === 'cam-pending' ? t.bg : key === 'cam-community' ? t.brandSoft : t.warnSoft;
  const confirmations = camera.confirmations ?? 0;
  const mine = camera.myVote;

  return (
    <View>
      <SheetHandle />
      <ScrollView style={{ maxHeight: height * 0.58 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {/* Encabezado */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <IconBadge name="camera" color={tint} background={tintBg} size={48} />
          <View style={{ flex: 1 }}>
            <Label>{kindLabel(camera.kind)}</Label>
            <Title numberOfLines={2}>{camera.label ?? 'Sin dirección registrada'}</Title>
          </View>
          <Pill label={pill.label} tone={pill.tone} />
        </View>

        {/* Datos principales */}
        <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.lg }}>
          <StatTile label="Límite">
            {camera.speedLimit ? <SpeedLimitSign value={camera.speedLimit} size={36} />
              : <Text style={[type.metricSmall, { color: t.inkMuted }]}>—</Text>}
          </StatTile>
          <StatTile label="Distancia">
            <Text style={[type.metricSmall, { color: t.ink }]}>{distance === null ? '—' : formatDistance(distance)}</Text>
          </StatTile>
          <StatTile label="Confirmaron">
            <Text style={[type.metricSmall, { color: t.ink }]}>{confirmations}</Text>
          </StatTile>
        </View>

        {pending && (
          <View style={{ marginTop: space.lg }}>
            <ProgressBar value={confirmations / REQUIRED_CONFIRMATIONS} color={t.warn} />
            <Caption muted style={{ marginTop: space.xs }}>
              {confirmations} de {REQUIRED_CONFIRMATIONS} confirmaciones. Empieza a avisar cuando llegue a {REQUIRED_CONFIRMATIONS}.
            </Caption>
          </View>
        )}

        {/* Detalle */}
        <View style={{ marginTop: space.md }}>
          <DetailRow icon="compass" label="Sentido vigilado" value={compass(camera.bearing)} />
          <DetailRow icon="people" label="Origen" value={camera.origin === 'comunidad' ? 'Reportado por conductores' : 'Lista oficial'} />
          <DetailRow icon="chatbubbles" label="Reportes" value={`${confirmations} la vieron, ${camera.notSeen ?? 0} no`} />
          {camera.planRequired ? (
            <DetailRow icon="shield-checkmark" label="Señalización y certificación" value="Plan Plus" locked />
          ) : (
            <>
              <DetailRow icon="alert-circle" label="Señalización previa" value={triState(camera.signage)} />
              <DetailRow icon="ribbon" label="Equipo certificado" value={triState(camera.certification)} />
              <DetailRow icon="business" label="Operador autorizado" value={triState(camera.operatorLicensed)} />
            </>
          )}
        </View>

        {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}

        {/* Validación */}
        <Headline style={{ marginTop: space.xl }}>¿Sigue ahí?</Headline>
        <Caption muted style={{ marginTop: 2 }}>Tu respuesta ayuda a mantener el mapa confiable. Debes estar a menos de 150 m.</Caption>
        <View style={{ flexDirection: 'row', gap: space.md, marginTop: space.md }}>
          <Button title="Sí está" icon="checkmark" variant={mine === 'existe' || mine === 'nueva' ? 'primary' : 'secondary'}
            onPress={() => onVote('existe')} disabled={busy} style={{ flex: 1 }} />
          <Button title="No la vi" icon="close" variant={mine === 'no_vista' ? 'primary' : 'secondary'}
            onPress={() => onVote('no_vista')} disabled={busy} style={{ flex: 1 }} />
        </View>

        <Button title="Preguntar al asistente" variant="quiet" icon="chatbubble-ellipses"
          onPress={() => router.push({ pathname: '/asistente', params: { q: '¿Qué dice la norma sobre las cámaras de fotodetección y las fotomultas?' } })}
          style={{ marginTop: space.sm }} />
      </ScrollView>
      <Button title="Cerrar" variant="secondary" onPress={onClose} style={{ marginTop: space.sm }} />
    </View>
  );
}
