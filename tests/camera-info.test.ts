import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compass, countByKind, filterCameras, formatDistance, iconKey, kindLabel, statusPill, toGeoJSON, triState } from '../src/features/map/cameraInfo.ts';

const base = { lat: 6.25, lng: -75.57, label: null, kind: null, speedLimit: null, bearing: null };
const oficial = { ...base, id: 'o', origin: 'oficial' as const, validation: 'validada' as const };
const comunidad = { ...base, id: 'c', origin: 'comunidad' as const, validation: 'validada' as const };
const pendiente = { ...base, id: 'p', origin: 'comunidad' as const, validation: 'pendiente' as const };
const todas = [oficial, comunidad, pendiente];

test('el ícono depende del origen y la validación', () => {
  assert.equal(iconKey(oficial), 'cam-official');
  assert.equal(iconKey(comunidad), 'cam-community');
  assert.equal(iconKey(pendiente), 'cam-pending');
  assert.equal(iconKey({ ...base, id: 'x' }), 'cam-official', 'sin datos de validación se asume oficial');
});

test('los filtros separan cada tipo', () => {
  assert.deepEqual(filterCameras(todas, 'todos').length, 3);
  assert.deepEqual(filterCameras(todas, 'oficiales').map((c) => c.id), ['o']);
  assert.deepEqual(filterCameras(todas, 'confirmados').map((c) => c.id), ['c']);
  assert.deepEqual(filterCameras(todas, 'pendientes').map((c) => c.id), ['p']);
  assert.deepEqual(countByKind(todas), { oficiales: 1, confirmados: 1, pendientes: 1 });
});

test('puntos cardinales en español, con vuelta completa', () => {
  assert.equal(compass(0), 'Norte');
  assert.equal(compass(90), 'Este');
  assert.equal(compass(225), 'Suroeste');
  assert.equal(compass(359), 'Norte');
  assert.equal(compass(-90), 'Oeste');
  assert.equal(compass(null), 'Sin registrar');
});

test('textos de la ficha', () => {
  assert.equal(kindLabel('velocidad'), 'Velocidad');
  assert.equal(kindLabel(null), 'Fotodetección');
  assert.equal(kindLabel('otro tipo'), 'Otro tipo');
  assert.equal(statusPill(pendiente).label, 'Pendiente');
  assert.equal(statusPill(comunidad).label, 'Confirmado');
  assert.equal(statusPill(oficial).label, 'Oficial');
  assert.equal(triState(null), 'Sin verificar');
  assert.equal(triState(true), 'Sí');
  assert.equal(triState(false), 'No');
});

test('distancias legibles', () => {
  assert.equal(formatDistance(3), '10 m');
  assert.equal(formatDistance(347), '350 m');
  assert.equal(formatDistance(1520), '1,5 km');
});

test('GeoJSON: longitud primero y el ícono correcto', () => {
  const g = toGeoJSON([oficial, pendiente]);
  assert.deepEqual(g.features[0].geometry.coordinates, [-75.57, 6.25]);
  assert.deepEqual(g.features.map((f) => f.properties.icon), ['cam-official', 'cam-pending']);
});
