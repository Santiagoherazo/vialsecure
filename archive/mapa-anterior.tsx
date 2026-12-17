import * as Location from 'expo-location';
import { useCallback, useEffect, useState } from 'react';
import { Alert, View } from 'react-native';
import MapView, { Marker, Region } from 'react-native-maps';
import { Body, Button, Heading, Notice, Row, Screen, Section, Small, StatusTag, Title } from '../../components/ui';
import { supabase } from '../../lib/supabase';
import { radius, useTheme } from '../../lib/theme';
import { NearbyCamera } from '../../lib/types';

const MEDELLIN = { latitude: 6.2442, longitude: -75.5812 };

const REPORTS = [
  { type: 'activa', label: 'Está activa' },
  { type: 'inactiva', label: 'No está activa' },
  { type: 'sin_senalizacion', label: 'Sin señalización' },
  { type: 'con_senalizacion', label: 'Con señalización' },
] as const;

const STATUS: Record<NearbyCamera['status'], { label: string; tone: 'ok' | 'caution' | 'neutral' }> = {
  activa: { label: 'Activa', tone: 'ok' },
  inactiva: { label: 'Inactiva', tone: 'neutral' },
  sin_confirmar: { label: 'Sin confirmar', tone: 'caution' },
};

const fmt = (v: boolean | null) => (v === null ? 'sin verificar' : v ? 'sí' : 'no');

export default function Mapa() {
  const t = useTheme();
  const [center, setCenter] = useState(MEDELLIN);
  const [usingFallback, setUsingFallback] = useState(false);
  const [cameras, setCameras] = useState<NearbyCamera[]>([]);
  const [selected, setSelected] = useState<NearbyCamera | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (lat: number, lng: number) => {
    setLoading(true);
    const { data, error } = await supabase.rpc('cameras_nearby', { lat, lng, radius_m: 3000 });
    setLoading(false);
    if (error) { Alert.alert('No pudimos cargar las cámaras', 'Revisa tu conexión e inténtalo de nuevo.'); return; }
    setCameras((data as NearbyCamera[]) ?? []);
  }, []);

  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setUsingFallback(true);
        load(MEDELLIN.latitude, MEDELLIN.longitude);
        return;
      }
      const pos = await Location.getCurrentPositionAsync({});
      const here = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
      setCenter(here);
      load(here.latitude, here.longitude);
    })();
  }, [load]);

  async function report(cam: NearbyCamera, type: string) {
    const { error } = await supabase.rpc('report_camera', {
      p_camera_id: cam.id, p_report_type: type, p_lat: center.latitude, p_lng: center.longitude,
    });
    if (error) Alert.alert('No pudimos enviar tu reporte', 'Inténtalo de nuevo en un momento.');
    else Alert.alert('Reporte enviado', 'Gracias: ayuda a mantener el mapa confiable.');
  }

  const region: Region = { ...center, latitudeDelta: 0.04, longitudeDelta: 0.04 };

  return (
    <Screen headerless>
      <Title>Cámaras en tu ruta</Title>
      {usingFallback && (
        <Notice tone="caution">Sin permiso de ubicación, mostramos el centro de Medellín. Puedes activarlo en los ajustes del teléfono.</Notice>
      )}

      <View style={{ height: 300, borderRadius: radius.control, overflow: 'hidden', marginTop: 14 }}>
        <MapView style={{ flex: 1 }} initialRegion={region} showsUserLocation={!usingFallback}>
          {cameras.map((c) => (
            <Marker key={c.id} coordinate={{ latitude: c.latitude, longitude: c.longitude }}
              title={c.address ?? 'Cámara'} pinColor={t.accent} onPress={() => setSelected(c)} />
          ))}
        </MapView>
      </View>

      {selected ? (
        <Section>
          <Heading>{selected.address ?? 'Cámara sin dirección'}</Heading>
          <Small>{selected.camera_type ?? 'Fotodetección'}</Small>
          {selected.plan_required ? (
            <Notice tone="caution" title="Disponible con el plan Plus">
              Señalización, certificación del equipo y licencia del operador.
            </Notice>
          ) : (
            <View style={{ marginTop: 10 }}>
              <Body>Señalización previa: {fmt(selected.signage_reported)}</Body>
              <Body>Certificación vigente: {fmt(selected.certification_verified)}</Body>
              <Body>Operador autorizado: {fmt(selected.operator_licensed)}</Body>
            </View>
          )}
          <Heading style={{ marginTop: 22 }}>¿Qué viste en este punto?</Heading>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {REPORTS.map((r) => (
              <Button key={r.type} title={r.label} variant="secondary" onPress={() => report(selected, r.type)}
                style={{ width: '48%', marginTop: 4 }} />
            ))}
          </View>
          <Button title="Ver todas las cámaras" variant="quiet" onPress={() => setSelected(null)} />
        </Section>
      ) : (
        <Section title="En la zona">
          {!loading && cameras.length === 0 && (
            <Notice>Todavía no hay cámaras registradas aquí. Cuando se agreguen o las reporten, las verás en este mapa.</Notice>
          )}
          {cameras.map((c) => (
            <Row key={c.id} title={c.address ?? 'Cámara sin dirección'} subtitle={c.camera_type ?? 'Fotodetección'}
              trailing={<StatusTag label={STATUS[c.status].label} tone={STATUS[c.status].tone} />}
              onPress={() => setSelected(c)} />
          ))}
        </Section>
      )}
    </Screen>
  );
}
