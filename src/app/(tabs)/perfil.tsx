import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Platform, View } from 'react-native';
import { Avatar, Callout, Caption, Card, Group, Label, ListItem, Screen, Segmented, SwitchItem, Title } from '../../components/ui';
import { PRESETS, PresetKey, triggerDistance } from '../../features/alerts/engine';
import { AlertSettings, DEFAULT_SETTINGS, loadSettings, saveSettings } from '../../features/alerts/storage';
import { useUpdate } from '../../features/update/UpdateProvider';
import { useSession } from '../../lib/session';
import { supabase } from '../../lib/supabase';
import { space, useTheme } from '../../lib/theme';

const OPTIONS: { value: PresetKey; label: string }[] = [
  { value: 'temprano', label: 'Más temprano' },
  { value: 'normal', label: 'Normal' },
  { value: 'tarde', label: 'Más tarde' },
];

// Cuántos metros significa cada opción a una velocidad de referencia
function describePreset(key: PresetKey, kmh: number) {
  const v = kmh / 3.6;
  const [far, near] = PRESETS[key].stages.map((s) => Math.round(triggerDistance(s, v) / 10) * 10);
  return `A ${kmh} km/h avisamos a unos ${far} m y de nuevo a unos ${near} m.`;
}

export default function Perfil() {
  const { session } = useSession();
  const appUpdate = useUpdate();
  const t = useTheme();
  const [settings, setSettings] = useState<AlertSettings>(DEFAULT_SETTINGS);
  const email = session?.user.email ?? 'Conductor';

  useFocusEffect(useCallback(() => { loadSettings().then(setSettings); }, []));

  function update(patch: Partial<AlertSettings>) {
    const next = { ...settings, ...patch };
    setSettings(next);
    saveSettings(next);
  }

  return (
    <Screen headerless>
      <Card style={{ padding: space.xl, flexDirection: 'row', alignItems: 'center', gap: space.lg }}>
        <Avatar text={email} />
        <View style={{ flex: 1 }}>
          <Title numberOfLines={1}>{email.split('@')[0]}</Title>
          <Callout muted numberOfLines={1}>{email}</Callout>
          <Caption muted>Conductor en Medellín</Caption>
        </View>
      </Card>

      <Group title="Avisos">
        <SwitchItem icon="volume-high" title="Aviso por voz" subtitle="Dice la distancia en voz alta"
          value={settings.voice} onChange={(voice) => update({ voice })} />
        <SwitchItem icon="phone-portrait" title="Vibración" value={settings.vibration}
          onChange={(vibration) => update({ vibration })} last />
      </Group>

      <Group title="Anticipación del aviso">
        <View style={{ padding: space.lg, gap: space.md }}>
          <Segmented options={OPTIONS} value={settings.preset} onChange={(preset) => update({ preset })} />
          <Caption muted>{describePreset(settings.preset, 50)}</Caption>
          <Caption muted>{describePreset(settings.preset, 80)}</Caption>
        </View>
      </Group>

      <Group title="Permisos">
        <ListItem icon="location" title="Ubicación y notificaciones"
          subtitle="Para avisarte con la app cerrada, permite la ubicación “siempre”"
          onPress={() => Linking.openSettings()} last />
      </Group>

      <Group title="Sobre la app">
        {Platform.OS === 'android' ? (
          <ListItem icon="cloud-download-outline" title="Buscar actualización"
            subtitle={`Versión ${appUpdate.currentVersionName} (build ${appUpdate.currentBuild})`}
            trailing={appUpdate.checking ? <ActivityIndicator size="small" color={t.brand} /> : undefined}
            onPress={() => { void appUpdate.checkForUpdate(true); }} />
        ) : null}
        <ListItem icon="information-circle" title="Sobre los datos"
          subtitle="Son puntos autorizados; algunos equipos rotan o son móviles, y puede no haber una cámara activa siempre."
          last={false} />
        <ListItem icon="map" title="Mapa" subtitle="© contribuyentes de OpenStreetMap, OpenFreeMap y OpenMapTiles" last />
      </Group>

      <Group title="Cuenta">
        <ListItem icon="log-out-outline" title="Cerrar sesión" last
          onPress={() => Alert.alert('¿Cerrar sesión?', undefined, [
            { text: 'Cancelar', style: 'cancel' },
            { text: 'Cerrar sesión', style: 'destructive', onPress: () => supabase.auth.signOut() },
          ])} />
      </Group>

      <View style={{ marginTop: space.xxl }}>
        <Label>Importante</Label>
        <Caption muted style={{ marginTop: space.xs }}>
          Esta app es informativa. Respeta siempre los límites de velocidad y las señales de tránsito.
        </Caption>
      </View>
    </Screen>
  );
}
