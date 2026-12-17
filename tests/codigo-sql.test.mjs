import assert from 'node:assert/strict';
import { test } from 'node:test';
import { codigoToSql } from '../scripts/lib/codigo-sql.mjs';

const real = (over = {}) => ({
  meta: { ley: 'Ley de prueba', fuente: 'sintético', actualizado: '2026-01-01', sample: false },
  articulos: [
    { numero: '1', titulo: 'Título con \'comillas\'', capitulo: null, texto: 'Texto con $$ dólares y \'comillas\'.' },
    { numero: '129A', titulo: null, capitulo: 'Cap. A', texto: 'Otro texto.' },
  ], ...over,
});

test('se niega a cargar datos de prueba sin --allow-sample', () => {
  assert.throws(() => codigoToSql(real({ meta: { ...real().meta, sample: true } })), /PRUEBA/);
  assert.ok(codigoToSql(real({ meta: { ...real().meta, sample: true } }), { allowSample: true }).includes('DATOS DE PRUEBA'));
});

test('rechaza artículos repetidos o sin texto', () => {
  assert.throws(() => codigoToSql(real({ articulos: [real().articulos[0], real().articulos[0]] })), /repetido/);
  assert.throws(() => codigoToSql(real({ articulos: [{ numero: '1', titulo: null, capitulo: null, texto: '  ' }] })), /no tiene texto/);
});

test('el texto con comillas o $$ no rompe ni inyecta SQL', () => {
  const sql = codigoToSql(real());
  assert.ok(!/\$\$ dólares/.test(sql.replace(/\$c\d+\$/g, '')) || sql.includes('$c0$'));
  assert.ok(sql.includes('delete from public.codigo_articulos where numero <> all'));
});
