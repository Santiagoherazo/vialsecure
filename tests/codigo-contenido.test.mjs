import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { TEMAS } from '../src/lib/asistente-temas.ts';

const data = JSON.parse(readFileSync(new URL('../src/content/codigo.json', import.meta.url), 'utf8'));
const articulos = data.articulos;
const numeros = new Set(articulos.map((a) => a.numero));
const porNumero = new Map(articulos.map((a) => [a.numero, a]));

test('el Código cargado es el texto real de 2007, marcado como histórico', () => {
  assert.equal(data.meta.ley, 'Ley 769 de 2002');
  assert.equal(data.meta.sample, false);
  assert.equal(data.meta.historico, true);
  assert.equal(data.meta.actualizado, '2007-06-22');
  assert.equal(articulos.length, 169);
  assert.ok(numeros.has('1') && numeros.has('106') && numeros.has('170'));
  assert.ok(!numeros.has('128'), 'el artículo 128 fue declarado inexequible');
});

test('el texto no conserva pies de página ni encabezados del PDF', () => {
  for (const a of articulos) {
    assert.ok(!a.texto.includes('file://'), `artículo ${a.numero} con file://`);
    assert.ok(!/Page \d+ of \d+/.test(a.texto), `artículo ${a.numero} con Page`);
    assert.ok(a.texto.trim().length > 0, `artículo ${a.numero} vacío`);
  }
  const dup = articulos.map((a) => a.numero).filter((n, i, all) => all.indexOf(n) !== i);
  assert.deepEqual(dup, []);
});

test('los capítulos quedaron limpios y el artículo 106 conserva el texto de 2007', () => {
  for (const a of articulos) {
    if (a.capitulo) {
      assert.ok(!a.capitulo.includes('..'), `capítulo sin limpiar: ${a.capitulo}`);
      assert.ok(!a.capitulo.includes('TITULO'), `capítulo sin limpiar: ${a.capitulo}`);
    }
  }
  assert.match(porNumero.get('106').texto, /sesenta \(60\) kilómetros por hora/);
});

test('cada tema cita artículos que existen en el Código', () => {
  for (const tema of TEMAS) {
    if (tema.id === 'pico_placa') {
      assert.equal(tema.articulos, undefined, 'el pico y placa es municipal, no está en el Código');
      continue;
    }
    assert.ok(tema.articulos?.length, `tema sin artículos: ${tema.id}`);
    for (const n of tema.articulos) {
      assert.ok(numeros.has(n), `tema ${tema.id} cita el artículo inexistente ${n}`);
    }
  }
});
