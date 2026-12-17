import type { ImageRequireSource } from 'react-native';
import type { IconKey, toGeoJSON } from './cameraInfo';

export const MEDELLIN = { lat: 6.2442, lng: -75.5812 };

export type MapPointData = ReturnType<typeof toGeoJSON>;
export type MapIconImages = Record<IconKey, ImageRequireSource>;

export type MapEaseTo = {
  center: [number, number];
  zoom?: number;
  bearing?: number;
  duration?: number;
};

export type MapCanvasHandle = {
  easeTo: (opts: MapEaseTo) => void;
};

export type MapCanvasProps = {
  data: MapPointData;
  selectedId: string | null;
  iconImages: MapIconImages;
  accentColor: string;
  attributionBottom?: number;
  onSelect: (id: string) => void;
  onDismiss: () => void;
};
