import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  angleDiff, bearingDeg, deriveMotion, describe, describeNotification, distanceMeters, evaluate, PRESETS,
  type Camera, type CameraStates, type Fix, type MotionSample,
} from '../src/features/alerts/engine.ts';

const M = 1 / 111320; // grados de latitud por metro
const CAM: Camera = { id: 'c1', lat: 6.2442, lng: -75.5812, label: 'Punto de prueba', kind: 'velocidad', speedLimit: 50, bearing: null };
const cfg = PRESETS.normal;

const fix = (southMeters: number, over: Partial<Fix> = {}): Fix => ({
  lat: CAM.lat - southMeters * M, lng: CAM.lng, speed: 14, heading: 0, accuracy: 8, ...over,
});

// Recorre una ruta y devuelve las alertas disparadas, en orden.
function drive(fixes: Fix[], cams: Camera[] = [CAM], start: CameraStates = {}) {
  let state = start;
  const fired: { stage: number; d: number }[] = [];
  for (const f of fixes) {
    const r = evaluate(f, cams, state, cfg);
    state = r.state;
    r.alerts.forEach((a) => fired.push({ stage: a.stage, d: Math.round(a.distance) }));
  }
  return { fired, state };
}

// Conductor yendo al norte a 14 m/s (~50 km/h), un fix por segundo, desde 500 m al sur
const northbound = (from = 500, to = -200, speed = 14) => {
  const out: Fix[] = [];
  for (let s = from; s >= to; s -= speed) out.push(fix(s, { speed }));
  return out;
};

test('distancia: 0.001° de latitud ≈ 111 m', () => {
  const d = distanceMeters({ lat: 6, lng: -75 }, { lat: 6.001, lng: -75 });
  assert.ok(Math.abs(d - 111.2) < 1.5, `d=${d}`);
});

test('rumbo y diferencia angular', () => {
  assert.ok(Math.abs(bearingDeg({ lat: 6, lng: -75 }, { lat: 6.01, lng: -75 }) - 0) < 0.5);
  assert.ok(Math.abs(bearingDeg({ lat: 6, lng: -75 }, { lat: 6, lng: -74.99 }) - 90) < 0.5);
  assert.equal(angleDiff(350, 10), 20);
  assert.equal(angleDiff(0, 180), 180);
});

test('pasada normal: exactamente 2 avisos (temprano y cercano), en orden y sin repetir', () => {
  const { fired } = drive(northbound());
  assert.equal(fired.length, 2, JSON.stringify(fired));
  assert.deepEqual(fired.map((f) => f.stage), [0, 1]);
  assert.ok(fired[0].d <= 200 && fired[0].d > 150, `1er aviso a ${fired[0].d} m`);
  assert.ok(fired[1].d <= 80 && fired[1].d > 50, `2º aviso a ${fired[1].d} m`);
});

test('a mayor velocidad el aviso llega más lejos (por tiempo, no por metros fijos)', () => {
  const slow = drive(northbound(600, -200, 10)).fired[0].d;
  const fast = drive(northbound(600, -200, 25)).fired[0].d;
  assert.ok(fast > slow, `lento ${slow} m, rápido ${fast} m`);
});

test('el aviso lejano se adelanta 5 m para que la voz suene a los 300 m', () => {
  const early = evaluate(fix(304, { speed: 8.33 }), [CAM], {}, PRESETS.temprano);
  assert.equal(early.alerts[0]?.stage, 0);
  assert.match(early.alerts[0]?.text ?? '', /300 metros/);
  const later = evaluate(fix(306, { speed: 8.33 }), [CAM], {}, PRESETS.temprano);
  assert.equal(later.alerts.length, 0);
});

test('el margen de voz crece con la latencia medida: a 60 km/h dispara antes', () => {
  const fast = fix(312, { speed: 16.67 });
  assert.equal(evaluate(fast, [CAM], {}, PRESETS.temprano).alerts.length, 0);
  const withLatency = evaluate(fast, [CAM], {}, PRESETS.temprano, 15);
  assert.equal(withLatency.alerts[0]?.stage, 0);
  assert.match(withLatency.alerts[0]?.text ?? '', /300 metros/);
});

test('con lookahead programa la voz para que suene en el hito, no después', () => {
  const fast = fix(327, { speed: 18.1 });
  assert.equal(evaluate(fast, [CAM], {}, PRESETS.temprano, 14.4).alerts.length, 0);
  const r = evaluate(fast, [CAM], {}, PRESETS.temprano, 14.4, 22);
  const a = r.alerts[0];
  assert.equal(a?.stage, 0);
  assert.ok((a?.delayMs ?? 0) > 600 && (a?.delayMs ?? 0) < 800, `delay=${a?.delayMs}`);
  assert.match(a?.text ?? '', /300 metros/);
});

test('el texto anuncia la distancia a la que sonará la voz, no la del fix', () => {
  const state = { c1: { fired: 0, passed: false } };
  const r = evaluate(fix(140, { speed: 18.1 }), [CAM], state, PRESETS.temprano, 14.4);
  assert.equal(r.alerts[0]?.stage, 1);
  assert.match(r.alerts[0]?.text ?? '', /130 metros/);
});

test('no avisa si la persona camina o está detenida', () => {
  assert.equal(drive(northbound(300, -50, 1.3).map((f) => ({ ...f, speed: 1.3 }))).fired.length, 0);
  assert.equal(drive([fix(100, { speed: 0 })]).fired.length, 0);
});

test('no avisa si el punto quedó atrás', () => {
  assert.equal(drive([fix(-100, { heading: 0 }), fix(-150, { heading: 0 })]).fired.length, 0);
});

test('no avisa de la calzada contraria (sentido vigilado distinto)', () => {
  const eastOnly: Camera = { ...CAM, bearing: 90 };
  assert.equal(drive(northbound(), [eastOnly]).fired.length, 0);
});

test('sí avisa cuando el sentido coincide', () => {
  const northOnly: Camera = { ...CAM, bearing: 5 };
  assert.equal(drive(northbound(), [northOnly]).fired.length, 2);
});

test('si el GPS salta cerca del punto, avisa una sola vez con la etapa más cercana', () => {
  const { fired } = drive([fix(400), fix(60)]);
  assert.equal(fired.length, 1);
  assert.equal(fired[0].stage, 1);
});

test('un fix detenido con rumbo 0 no marca la cámara como pasada ni cancela el aviso cercano', () => {
  const { fired, state } = drive([fix(210), fix(190), fix(190, { speed: 0, heading: 0 })]);
  assert.deepEqual(fired.map((f) => f.stage), [0]);
  assert.notEqual(state.c1?.passed, true);
  const close = drive([fix(120), fix(60)], [CAM], state);
  assert.deepEqual(close.fired.map((f) => f.stage), [1]);
});

test('con mala precisión de GPS no dispara nada', () => {
  assert.equal(drive(northbound().map((f) => ({ ...f, accuracy: 120 }))).fired.length, 0);
});

test('sin rumbo válido no dispara (evita falsos avisos por calles paralelas)', () => {
  assert.equal(drive(northbound().map((f) => ({ ...f, heading: null }))).fired.length, 0);
});

test('se rearma: al volver a pasar por el mismo punto avisa de nuevo', () => {
  const first = drive(northbound(500, -1000));
  assert.equal(first.fired.length, 2);
  // Se aleja >800 m al norte y vuelve en sentido sur→norte desde lejos
  const away = fix(-1200);
  const second = drive([away, ...northbound()], [CAM], first.state);
  assert.equal(second.fired.length, 2);
});

test('el estado no se limpia mientras sigue cerca (sin avisos duplicados)', () => {
  const first = drive(northbound(500, 20));
  const again = drive([fix(15), fix(5)], [CAM], first.state);
  assert.equal(again.fired.length, 0);
});

test('con dos puntos cercanos avisa de cada uno', () => {
  const far: Camera = { ...CAM, id: 'c2', lat: CAM.lat + 300 * M };
  const { fired } = drive(northbound(500, -500), [CAM, far]);
  assert.equal(fired.length, 4);
});

test('devuelve el punto más cercano por delante para la interfaz', () => {
  const r = evaluate(fix(300), [CAM], {}, cfg);
  assert.equal(r.nearestAhead?.camera.id, 'c1');
  assert.ok(Math.abs((r.nearestAhead?.distance ?? 0) - 300) < 2);
});

test('las cámaras pendientes o rechazadas NO generan avisos; las validadas sí', () => {
  assert.equal(drive(northbound(), [{ ...CAM, validation: 'pendiente' }]).fired.length, 0);
  assert.equal(drive(northbound(), [{ ...CAM, validation: 'rechazada' }]).fired.length, 0);
  assert.equal(drive(northbound(), [{ ...CAM, validation: 'validada' }]).fired.length, 2);
});

test('una cámara pendiente tampoco aparece como "próximo punto" en el modo conducción', () => {
  const r = evaluate(fix(300), [{ ...CAM, validation: 'pendiente' }], {}, cfg);
  assert.equal(r.nearestAhead, null);
});

test('la voz avisa "fotomulta adelante" con distancia redondeada y velocidad máxima', () => {
  assert.equal(
    describe(CAM, 0, 187),
    'Cuidado, fotomulta adelante a 200 metros. Velocidad máxima 50 kilómetros por hora.',
  );
  assert.equal(
    describe(CAM, 1, 76),
    'Cuidado, fotomulta adelante a 80 metros. Velocidad máxima 50 kilómetros por hora.',
  );
});

test('si no se conoce el límite, la voz no inventa una velocidad', () => {
  assert.equal(
    describe({ ...CAM, speedLimit: null }, 0, 94),
    'Cuidado, fotomulta adelante a 90 metros.',
  );
});

test('la notificación lleva distancia y límite en formato corto', () => {
  assert.equal(describeNotification(CAM, 187), 'A 200 m · Velocidad máxima 50 km/h');
  assert.equal(describeNotification({ ...CAM, speedLimit: null }, 94), 'A 90 m');
});

const sample = (lat: number, lng: number, t: number): MotionSample => ({ lat, lng, t, accuracy: 5 });
const M_LNG = 1 / (111320 * Math.cos((6.25 * Math.PI) / 180));

test('deriva velocidad y rumbo del desplazamiento si el GPS no los entrega', () => {
  const prev = sample(6.25, -75.58, 1000);
  const north = sample(6.25 + 28 * M, -75.58, 3000);
  const r = deriveMotion(prev, north, { speed: null, heading: null });
  assert.ok(Math.abs((r.speed ?? 0) - 14) < 0.2, `speed=${r.speed}`);
  assert.ok(Math.abs((r.heading ?? -1) - 0) < 1, `heading=${r.heading}`);

  const east = sample(6.25, -75.58 + 30 * M_LNG, 2500);
  const e = deriveMotion(prev, east, { speed: null, heading: null });
  assert.ok(Math.abs((e.speed ?? 0) - 20) < 0.2, `speed=${e.speed}`);
  assert.ok(Math.abs((e.heading ?? -1) - 90) < 1, `heading=${e.heading}`);
});

test('respeta velocidad y rumbo del GPS cuando son válidos', () => {
  const prev = sample(6.25, -75.58, 1000);
  const cur = sample(6.25 + 28 * M, -75.58, 3000);
  const r = deriveMotion(prev, cur, { speed: 10, heading: 180 });
  assert.equal(r.speed, 10);
  assert.equal(r.heading, 180);
});

test('reemplaza un 0 por defecto cuando hay movimiento claro (proveedores simulados)', () => {
  const prev = sample(6.25, -75.58, 1000);
  const cur = sample(6.25, -75.58 + 30 * M_LNG, 2500);
  const r = deriveMotion(prev, cur, { speed: 0, heading: 0 });
  assert.ok((r.speed ?? 0) > 19, `speed=${r.speed}`);
  assert.ok(Math.abs((r.heading ?? -1) - 90) < 1, `heading=${r.heading}`);
});

test('ignora ruido, saltos improbables y tiempos inválidos', () => {
  const prev = sample(6.25, -75.58, 1000);
  const jitter = sample(6.25, -75.58 + 3 * M_LNG, 2000);
  assert.deepEqual(deriveMotion(prev, jitter, { speed: 0, heading: 0 }), { speed: 0, heading: 0 });

  const jump = sample(6.25 + 500 * M, -75.58, 2000);
  assert.deepEqual(deriveMotion(prev, jump, { speed: null, heading: null }), { speed: null, heading: null });

  const tooFast = sample(6.25, -75.58 + 30 * M_LNG, 1100);
  assert.equal(deriveMotion(prev, tooFast, { speed: null, heading: null }).speed, null);
  const tooSlow = sample(6.25, -75.58 + 30 * M_LNG, 1000 + 16000);
  assert.equal(deriveMotion(prev, tooSlow, { speed: null, heading: null }).speed, null);
  assert.deepEqual(deriveMotion(null, jitter, { speed: 5, heading: 90 }), { speed: 5, heading: 90 });
});
