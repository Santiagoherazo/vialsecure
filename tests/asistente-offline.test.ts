import assert from 'node:assert/strict';
import { test } from 'node:test';
import { responder } from '../src/lib/asistente.ts';
import { detectarTemas } from '../src/lib/asistente-temas.ts';
import { ARTICULOS } from '../src/lib/codigo.ts';
import { INTENTS } from '../src/features/assistant/intents.ts';

const ids = (mensaje: string) => detectarTemas(mensaje).map((x) => x.tema.id);
// La cifra se toma del texto cargado: si mañana se actualiza el Código, la prueba sigue.
const km = (numero: string) => ARTICULOS.find((a) => a.numero === numero)?.texto.match(/\((\d{2,3})\)/)?.[1];

test('entiende una narración de choque en pasado', () => {
  assert.equal(ids('me chocaron por atrás y el otro conductor se fue')[0], 'siniestro');
});

test('entiende choqué, choque y accidente', () => {
  assert.equal(ids('choqué contra un poste')[0], 'siniestro');
  assert.equal(ids('tuve un choque leve')[0], 'siniestro');
  assert.equal(ids('fue un accidente en la autopista')[0], 'siniestro');
});

test('reconoce una fotomulta y un comparendo', () => {
  assert.deepEqual(ids('me pusieron una fotomulta'), ['comparendo']);
  assert.equal(ids('¿cómo impugno un comparendo?')[0], 'comparendo');
});

test('reconoce el exceso de velocidad', () => {
  const r = ids('me multaron por exceso de velocidad');
  assert.ok(r.includes('comparendo'));
  assert.ok(r.includes('velocidad'));
  assert.equal(ids('me agarró el radar')[0], 'velocidad');
});

test('reconoce documentos del vehículo', () => {
  assert.equal(ids('¿qué documentos debo llevar?')[0], 'documentos');
  assert.equal(ids('se me venció el SOAT')[0], 'documentos');
});

test('reconoce alcoholemia', () => {
  assert.equal(ids('me tomaron la alcoholemia')[0], 'alcohol');
  assert.equal(ids('iba borracho')[0], 'alcohol');
});

test('reconoce moto e inmovilización en la misma frase', () => {
  const r = ids('se llevaron mi moto a los patios');
  assert.ok(r.includes('moto'));
  assert.ok(r.includes('inmovilizacion'));
});

test('reconoce un atropello como peatón y siniestro', () => {
  const r = ids('un peatón cruzó y lo atropellé');
  assert.ok(r.includes('peaton'));
  assert.ok(r.includes('siniestro'));
});

test('reconoce estacionamiento, celular, cinturón y semáforo', () => {
  assert.equal(ids('me parquearon mal')[0], 'estacionamiento');
  assert.equal(ids('iba con el celular en la mano')[0], 'distraccion');
  assert.equal(ids('no me puse el cinturón')[0], 'seguridad');
  assert.equal(ids('me pasé el semáforo en rojo')[0], 'semaforo');
});

test('reconoce pico y placa', () => {
  assert.equal(ids('¿cómo está el pico y placa hoy?')[0], 'pico_placa');
});

test('un saludo no inventa un tema', () => {
  assert.deepEqual(ids('hola'), []);
  assert.deepEqual(ids('gracias'), []);
});

test('no confunde palabras que solo contienen la raíz en medio', () => {
  assert.deepEqual(ids('la pared está rayada'), []);
});

test('entiende cuando lo detiene un agente de tránsito', () => {
  assert.equal(ids('un agente de tránsito me detuvo')[0], 'procedimiento');
});

test('cada arranque del asistente encuentra al menos un tema', () => {
  for (const intent of INTENTS) {
    assert.ok(ids(intent.prompt).length > 0, `sin tema: ${intent.label}`);
  }
});

test('una respuesta corta hereda el tema y da el límite de carretera', () => {
  const r = responder(
    'Fue en carretera',
    '¿Fue en vía urbana o en carretera?',
    '¿Cuál es el límite de velocidad?',
  );
  assert.deepEqual(r.articulos.map((a) => a.numero), ['106', '107', '74']);
  assert.ok(r.texto.includes(`${km('107')} km/h`), `sin el límite del 107: ${r.texto}`);
  assert.equal(r.pregunta, null, 'no repite la pregunta que ya respondió');
  assert.ok(!r.sugerencias.includes('Fue en carretera'), 'no vuelve a ofrecer la misma respuesta');
});

test('la respuesta urbana cita el límite del artículo 106', () => {
  const r = responder('Fue en la ciudad', null, '¿Cuál es el límite de velocidad?');
  assert.ok(r.texto.includes(`${km('106')} km/h`), `sin el límite del 106: ${r.texto}`);
  assert.ok(r.articulos.some((a) => a.numero === '106'));
});
