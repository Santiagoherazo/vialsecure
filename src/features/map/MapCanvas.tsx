import {
  Camera as MapCamera, GeoJSONSource, Images, Layer, Map as MapView, UserLocation, type CameraRef,
} from '@maplibre/maplibre-react-native';
import { forwardRef, useImperativeHandle, useRef } from 'react';
import { StyleSheet } from 'react-native';
import { MAP_STYLE_URL } from '../../lib/mapStyle';
import { MEDELLIN, type MapCanvasHandle, type MapCanvasProps } from './mapTypes';

// Mapa nativo (Android/iOS) con MapLibre Native. La versión web vive en
// MapCanvas.web.tsx y usa MapLibre GL JS sobre el mismo estilo y datos.
const MapCanvas = forwardRef<MapCanvasHandle, MapCanvasProps>(function MapCanvas({
  data, selectedId, iconImages, accentColor, attributionBottom = 8, onSelect, onDismiss,
}, ref) {
  const camera = useRef<CameraRef>(null);

  useImperativeHandle(ref, () => ({
    easeTo: (opts) => camera.current?.easeTo(opts),
  }), []);

  return (
    <MapView style={StyleSheet.absoluteFill} mapStyle={MAP_STYLE_URL} logo={false} compass={false} attribution
      attributionPosition={{ bottom: attributionBottom, left: 8 }} onPress={onDismiss}>
      <MapCamera ref={camera} initialViewState={{ center: [MEDELLIN.lng, MEDELLIN.lat], zoom: 12 }} />
      <Images images={iconImages} />
      <UserLocation animated heading />
      <GeoJSONSource id="puntos" data={data}
        onPress={(e) => {
          const id = e.nativeEvent.features[0]?.properties?.id;
          if (id !== undefined && id !== null) {
            e.stopPropagation();
            onSelect(String(id));
          }
        }}>
        <Layer id="puntos-halo" type="circle" filter={['==', ['get', 'id'], selectedId ?? '']}
          paint={{ 'circle-radius': 26, 'circle-color': accentColor, 'circle-opacity': 0.22 }} />
        <Layer id="puntos-iconos" type="symbol"
          layout={{
            'icon-image': ['get', 'icon'],
            'icon-size': ['case', ['==', ['get', 'id'], selectedId ?? ''], 1.25, 1],
            'icon-allow-overlap': true, 'icon-ignore-placement': true,
          }} />
      </GeoJSONSource>
    </MapView>
  );
});

export default MapCanvas;
