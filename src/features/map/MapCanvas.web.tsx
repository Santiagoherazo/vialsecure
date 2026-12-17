import {
  AttributionControl,
  GeoJSONSource,
  Map as MapLibreMap,
  Marker,
} from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { forwardRef, useEffect, useImperativeHandle, useRef, type ComponentRef } from 'react';
import { StyleSheet, View, type ImageRequireSource } from 'react-native';
import { MAP_STYLE_URL } from '../../lib/mapStyle';
import { MEDELLIN, type MapCanvasHandle, type MapCanvasProps, type MapEaseTo } from './mapTypes';

const SOURCE_ID = 'puntos';
const HALO_ID = 'puntos-halo';
const ICONS_ID = 'puntos-iconos';

// MapLibre interpreta cualquier propiedad presente aunque sea undefined
// (p. ej. bearing: undefined produce NaN); solo enviamos las definidas.
function toEaseOptions(opts: MapEaseTo) {
  const out: { center: [number, number]; zoom?: number; bearing?: number; duration: number } = {
    center: opts.center,
    duration: opts.duration ?? 0,
  };
  if (opts.zoom !== undefined) out.zoom = opts.zoom;
  if (opts.bearing !== undefined) out.bearing = opts.bearing;
  return out;
}

// Mapa web con MapLibre GL JS: mismo estilo, íconos y selección que el mapa
// nativo, para que la build de Vercel funcione sin módulos nativos.
const MapCanvas = forwardRef<MapCanvasHandle, MapCanvasProps>(function MapCanvas({
  data, selectedId, iconImages, accentColor, attributionBottom = 8, onSelect, onDismiss,
}, ref) {
  const containerRef = useRef<ComponentRef<typeof View>>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const readyRef = useRef(false);
  const pendingEaseRef = useRef<MapEaseTo | null>(null);
  const latest = useRef({ data, selectedId, iconImages, accentColor, attributionBottom, onSelect, onDismiss });
  latest.current = { data, selectedId, iconImages, accentColor, attributionBottom, onSelect, onDismiss };

  useImperativeHandle(ref, () => ({
    easeTo: (opts) => {
      const map = mapRef.current;
      if (!map || !readyRef.current) {
        pendingEaseRef.current = opts;
        return;
      }
      map.easeTo(toEaseOptions(opts));
    },
  }), []);

  useEffect(() => {
    const container = containerRef.current as unknown as HTMLElement | null;
    if (!container) return;

    const map = new MapLibreMap({
      container,
      style: MAP_STYLE_URL,
      center: [MEDELLIN.lng, MEDELLIN.lat],
      zoom: 12,
      attributionControl: false,
    });
    mapRef.current = map;
    map.addControl(new AttributionControl({ compact: true }), 'bottom-left');

    let cancelled = false;

    const syncAttribution = () => {
      const el = map.getContainer().querySelector('.maplibregl-ctrl-bottom-left') as HTMLElement | null;
      if (el) el.style.bottom = `${latest.current.attributionBottom}px`;
    };
    syncAttribution();

    map.on('load', async () => {
      const entries = Object.entries(latest.current.iconImages) as [string, ImageRequireSource][];
      await Promise.all(entries.map(async ([name, source]) => {
        try {
          // En web, Metro exporta el require de una imagen como { uri, width, height }.
          const asset = source as unknown as { uri?: unknown };
          const uri = typeof asset?.uri === 'string' ? asset.uri : null;
          if (!uri) return;
          const res = await map.loadImage(uri);
          if (!map.hasImage(name)) map.addImage(name, res.data);
        } catch { /* si un ícono falla, el mapa sigue sin ese ícono */ }
      }));
      if (cancelled) return;

      const cur = latest.current;
      map.addSource(SOURCE_ID, { type: 'geojson', data: cur.data });
      map.addLayer({
        id: HALO_ID,
        type: 'circle',
        source: SOURCE_ID,
        filter: ['==', ['get', 'id'], cur.selectedId ?? ''],
        paint: { 'circle-radius': 26, 'circle-color': cur.accentColor, 'circle-opacity': 0.22 },
      });
      map.addLayer({
        id: ICONS_ID,
        type: 'symbol',
        source: SOURCE_ID,
        layout: {
          'icon-image': ['get', 'icon'],
          'icon-size': ['case', ['==', ['get', 'id'], cur.selectedId ?? ''], 1.25, 1],
          'icon-allow-overlap': true,
          'icon-ignore-placement': true,
        },
      });

      map.on('click', (e) => {
        const feats = map.queryRenderedFeatures(e.point, { layers: [ICONS_ID] });
        const id = feats[0]?.properties?.id;
        if (id !== undefined && id !== null) latest.current.onSelect(String(id));
        else latest.current.onDismiss();
      });
      map.on('mouseenter', ICONS_ID, () => { map.getCanvas().style.cursor = 'pointer'; });
      map.on('mouseleave', ICONS_ID, () => { map.getCanvas().style.cursor = ''; });
      map.resize();
      readyRef.current = true;
      const pending = pendingEaseRef.current;
      if (pending) {
        pendingEaseRef.current = null;
        map.easeTo(toEaseOptions(pending));
      }
    });

    let marker: Marker | null = null;
    let geoWatch: number | null = null;
    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      geoWatch = navigator.geolocation.watchPosition((pos) => {
        if (!marker) marker = new Marker({ color: latest.current.accentColor });
        marker.setLngLat([pos.coords.longitude, pos.coords.latitude]).addTo(map);
      }, () => {}, { enableHighAccuracy: true, maximumAge: 10000 });
    }

    return () => {
      cancelled = true;
      readyRef.current = false;
      if (geoWatch !== null && typeof navigator !== 'undefined') navigator.geolocation.clearWatch(geoWatch);
      marker?.remove();
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current) return;
    const source = map.getSource(SOURCE_ID) as GeoJSONSource | undefined;
    source?.setData(data);
  }, [data]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current) return;
    if (map.getLayer(HALO_ID)) map.setFilter(HALO_ID, ['==', ['get', 'id'], selectedId ?? '']);
    if (map.getLayer(ICONS_ID)) {
      map.setLayoutProperty(ICONS_ID, 'icon-size', ['case', ['==', ['get', 'id'], selectedId ?? ''], 1.25, 1]);
    }
  }, [selectedId]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current) return;
    if (map.getLayer(HALO_ID)) map.setPaintProperty(HALO_ID, 'circle-color', accentColor);
    const el = map.getContainer().querySelector('.maplibregl-ctrl-bottom-left') as HTMLElement | null;
    if (el) el.style.bottom = `${attributionBottom}px`;
  }, [accentColor, attributionBottom]);

  return (
    <View style={StyleSheet.absoluteFill}>
      <View ref={containerRef} style={{ flex: 1 }} />
    </View>
  );
});

export default MapCanvas;
