import {
  Camera as MapCamera, GeoJSONSource, Images, Layer, Map as MapView, UserLocation, type CameraRef,
} from '@maplibre/maplibre-react-native';
import * as Location from 'expo-location';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Callout, Chip, FloatingButton, Icon, Notice, SheetHandle, Title } from '../../components/ui';
import { getCameras } from '../../features/alerts/cameras';
import { Camera, distanceMeters } from '../../features/alerts/engine';
import { reportNewCamera, ReportOutcome, Vote, voteCamera } from '../../features/alerts/reports';
import { useDriveMode } from '../../features/alerts/useDriveMode';
import { CameraSheet } from '../../features/map/CameraSheet';
import { countByKind, filterCameras, MapFilter, toGeoJSON } from '../../features/map/cameraInfo';
import { DrivePanel } from '../../features/map/DrivePanel';
import { IdlePanel } from '../../features/map/IdlePanel';
import { MAP_STYLE_URL } from '../../lib/mapStyle';
import { elevation, radius, space, type, useTheme } from '../../lib/theme';

const MEDELLIN = { lat: 6.2442, lng: -75.5812 };
const VOTE_RADIUS_M = 150;

const FILTERS: { value: MapFilter; label: string }[] = [
  { value: 'todos', label: 'Todos' },
  { value: 'oficiales', label: 'Oficiales' },
  { value: 'confirmados', label: 'Confirmados' },
  { value: 'pendientes', label: 'Pendientes' },
];

// Las imágenes se cargan una sola vez; cada punto elige la suya por su propiedad "icon".
const ICON_IMAGES = {
  'cam-official': require('../../../assets/map/cam-official.png'),
  'cam-community': require('../../../assets/map/cam-community.png'),
  'cam-pending': require('../../../assets/map/cam-pending.png'),
};

type NoticeMsg = { tone: 'info' | 'warn'; text: string };

export default function Mapa() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const camera = useRef<CameraRef>(null);
  const [center, setCenter] = useState(MEDELLIN);
  const [cameras, setCameras] = useState<Camera[]>([]);
  const [filter, setFilter] = useState<MapFilter>('todos');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [reporting, setReporting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<NoticeMsg | null>(null);
  const [sheetHeight, setSheetHeight] = useState(240);
  const drive = useDriveMode(cameras);

  const selected = cameras.find((c) => c.id === selectedId) ?? null;
  const speedKmh = drive.fix?.speed != null ? Math.round(drive.fix.speed * 3.6) : null;
  const visible = useMemo(() => filterCameras(cameras, filter), [cameras, filter]);
  const geojson = useMemo(() => toGeoJSON(visible), [visible]);
  const counts = useMemo(() => countByKind(cameras), [cameras]);
  const here = drive.fix ?? center;

  // Ubicación inicial y puntos cercanos (con caché local para uso sin señal)
  useEffect(() => {
    (async () => {
      let start = MEDELLIN;
      try {
        const perm = await Location.requestForegroundPermissionsAsync();
        if (perm.granted) {
          const pos = await Location.getCurrentPositionAsync({});
          start = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        }
      } catch { /* se usa el centro de Medellín */ }
      setCenter(start);
      camera.current?.easeTo({ center: [start.lng, start.lat], zoom: 14, duration: 600 });
      setCameras(await getCameras(start));
    })();
  }, []);

  const { reloadSettings } = drive;
  useFocusEffect(useCallback(() => { reloadSettings(); }, [reloadSettings]));

  // En conducción, el mapa sigue al vehículo
  useEffect(() => {
    if (!drive.active || !drive.fix) return;
    camera.current?.easeTo({
      center: [drive.fix.lng, drive.fix.lat], bearing: drive.fix.heading ?? 0, zoom: 16.5, duration: 700,
    });
  }, [drive.active, drive.fix]);

  async function currentPosition() {
    const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
    const h = pos.coords.heading;
    return { lat: pos.coords.latitude, lng: pos.coords.longitude, heading: h !== null && h >= 0 ? h : null };
  }

  // Aplica el resultado de un voto y refresca la lista guardada (para que avisen los recién validados).
  function applyOutcome(out: ReportOutcome, vote?: Vote) {
    setCameras((prev) => prev.map((c) => c.id === out.cameraId
      ? { ...c, validation: out.validation, confirmations: out.confirmations, notSeen: out.notSeen, myVote: vote ?? c.myVote }
      : c));
    getCameras(center, true).then((fresh) => { if (fresh.length) setCameras(fresh); }).catch(() => {});
  }

  async function vote(v: Vote) {
    if (!selected) return;
    setBusy(true);
    setNotice(null);
    try {
      const pos = await currentPosition();
      if (distanceMeters(pos, selected) > VOTE_RADIUS_M) {
        setNotice({ tone: 'warn', text: `Acércate a menos de ${VOTE_RADIUS_M} metros del punto para reportarlo.` });
        return;
      }
      applyOutcome(await voteCamera(selected.id, v, pos), v);
      setNotice({ tone: 'info', text: v === 'existe' ? 'Gracias por confirmar el punto.' : 'Gracias. Registramos que no la viste.' });
    } catch (e) {
      setNotice({ tone: 'warn', text: e instanceof Error ? e.message : 'No pudimos enviar tu reporte.' });
    } finally {
      setBusy(false);
    }
  }

  function openReport() {
    // Por seguridad no se llenan reportes en movimiento.
    if (drive.active && speedKmh !== null && speedKmh >= 5) {
      Alert.alert('Reporta cuando estés detenido', 'Por tu seguridad, el reporte se habilita al detener el vehículo.');
      return;
    }
    setSelectedId(null);
    setNotice(null);
    setReporting(true);
  }

  async function sendNewReport() {
    setBusy(true);
    setNotice(null);
    try {
      const pos = await currentPosition();
      const out = await reportNewCamera(pos, pos.heading);
      setReporting(false);
      if (out.result === 'creada') {
        setCameras((prev) => [...prev, {
          id: out.cameraId, lat: pos.lat, lng: pos.lng, label: null, kind: 'fotodeteccion', speedLimit: null,
          bearing: pos.heading === null ? null : Math.round(pos.heading), origin: 'comunidad',
          validation: out.validation, confirmations: out.confirmations, notSeen: out.notSeen, myVote: 'nueva',
        }]);
        setNotice({ tone: 'info', text: 'Gracias. Queda pendiente y empezará a avisar cuando 3 conductores la confirmen.' });
      } else {
        applyOutcome(out, 'existe');
        setNotice({ tone: 'info', text: 'Ese punto ya estaba en el mapa. Sumamos tu confirmación.' });
      }
    } catch (e) {
      setNotice({ tone: 'warn', text: e instanceof Error ? e.message : 'No pudimos enviar tu reporte.' });
    } finally {
      setBusy(false);
    }
  }

  function recenter() {
    camera.current?.easeTo({ center: [here.lng, here.lat], zoom: 15, duration: 400 });
  }

  const stage = drive.banner?.stage;
  const accent = stage === 1 ? t.danger : stage === 0 ? t.warn : t.brand;
  const messages: NoticeMsg[] = [
    ...(drive.message ? [{ tone: 'warn' as const, text: drive.message }] : []),
    ...(notice ? [notice] : []),
  ];

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <MapView style={StyleSheet.absoluteFill} mapStyle={MAP_STYLE_URL} logo={false} compass={false} attribution
        attributionPosition={{ bottom: sheetHeight + 8, left: 8 }} onPress={() => setSelectedId(null)}>
        <MapCamera ref={camera} initialViewState={{ center: [MEDELLIN.lng, MEDELLIN.lat], zoom: 12 }} />
        <Images images={ICON_IMAGES} />
        <UserLocation animated heading />
        <GeoJSONSource id="puntos" data={geojson}
          onPress={(e) => {
            const id = e.nativeEvent.features[0]?.properties?.id;
            if (id && !drive.active) { e.stopPropagation(); setSelectedId(String(id)); setReporting(false); setNotice(null); }
          }}>
          <Layer id="puntos-halo" type="circle" filter={['==', ['get', 'id'], selectedId ?? '']}
            paint={{ 'circle-radius': 26, 'circle-color': t.brand, 'circle-opacity': 0.22 }} />
          <Layer id="puntos-iconos" type="symbol"
            layout={{
              'icon-image': ['get', 'icon'],
              'icon-size': ['case', ['==', ['get', 'id'], selectedId ?? ''], 1.25, 1],
              'icon-allow-overlap': true, 'icon-ignore-placement': true,
            }} />
        </GeoJSONSource>
      </MapView>

      {/* Parte superior: estado, filtros y botones flotantes */}
      <View pointerEvents="box-none" style={{
        position: 'absolute', top: insets.top + space.md, left: space.lg, right: space.lg,
        flexDirection: 'row', alignItems: 'flex-start', gap: space.md,
      }}>
        <View pointerEvents="box-none" style={{ flex: 1 }}>
          <View style={[{
            flexDirection: 'row', alignItems: 'center', gap: space.sm, backgroundColor: t.card,
            borderRadius: 24, paddingHorizontal: space.lg, minHeight: 44, alignSelf: 'flex-start',
          }, elevation(t)]}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: drive.active ? t.ok : t.inkMuted }} />
            <Text style={[type.label, { color: t.ink }]}>
              {drive.active ? (drive.background ? 'Conduciendo, en segundo plano' : 'Conduciendo') : 'Conducción detenida'}
            </Text>
          </View>

          {!drive.active && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: space.md, overflow: 'visible' }}
              contentContainerStyle={{ gap: space.sm, paddingRight: space.lg, paddingBottom: 6 }}>
              {FILTERS.map((f) => (
                <Chip key={f.value} label={f.label} selected={filter === f.value} onPress={() => setFilter(f.value)} />
              ))}
            </ScrollView>
          )}

          {drive.banner && (
            <View accessibilityLiveRegion="assertive" style={[{
              flexDirection: 'row', alignItems: 'center', gap: space.md, marginTop: space.md,
              backgroundColor: stage === 1 ? t.dangerSoft : t.warnSoft, borderRadius: radius.card,
              padding: space.lg, borderWidth: 2, borderColor: accent,
            }, elevation(t, 2)]}>
              <Icon name="camera" size={28} color={accent} />
              <Text style={[type.title, { color: stage === 1 ? t.onDangerSoft : t.onWarnSoft, flex: 1 }]}>{drive.banner.text}</Text>
            </View>
          )}
        </View>

        <View style={{ gap: space.sm }}>
          <FloatingButton icon="locate" label="Centrar en mi ubicación" onPress={recenter} />
          <FloatingButton icon="flag" label="Reportar una cámara" onPress={openReport} />
        </View>
      </View>

      {/* Panel inferior */}
      <View onLayout={(e) => setSheetHeight(e.nativeEvent.layout.height)} style={[{
        position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: t.card,
        borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet,
        paddingHorizontal: space.xl, paddingTop: space.md, paddingBottom: space.xl,
      }, elevation(t, 2)]}>
        {drive.active ? (
          <DrivePanel nearest={drive.nearest} speedKmh={speedKmh} accent={accent} messages={messages} onStop={drive.stop} />
        ) : reporting ? (
          <View>
            <SheetHandle />
            <Title>Reportar una cámara aquí</Title>
            <Callout muted style={{ marginTop: space.xs }}>
              Usamos tu ubicación actual. Queda pendiente y empieza a avisar cuando 3 conductores distintos la confirmen.
              Si ya hay un punto a menos de 30 m, sumamos tu confirmación en vez de duplicarlo.
            </Callout>
            {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}
            <Button title="Reportar en mi ubicación" icon="flag" onPress={sendNewReport} loading={busy} style={{ marginTop: space.lg }} />
            <Button title="Cancelar" variant="quiet" onPress={() => setReporting(false)} disabled={busy} style={{ marginTop: space.sm }} />
          </View>
        ) : selected ? (
          <CameraSheet camera={selected} distance={distanceMeters(here, selected)} busy={busy} notice={notice}
            onVote={vote} onClose={() => setSelectedId(null)} />
        ) : (
          <IdlePanel counts={counts} total={cameras.length} messages={messages} onStart={drive.start} />
        )}
      </View>
    </View>
  );
}
