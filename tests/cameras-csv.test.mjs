import assert from 'node:assert/strict';
import { test } from 'node:test';
import { csvToSql, parseCsv } from '../scripts/lib/cameras-csv.mjs';

// Coordenadas FICTICIAS de prueba.
const CSV = `direccion,lat,lng,tipo,sentido_grados,limite_kmh
"Av. de Prueba, sentido norte",6.25,-75.57,velocidad,0,50
Calle O'Prueba,"6,26",-75.58,,,
Sin números,abc,-75.58,,,
Fuera de zona,40.4,-3.7,,,
Sentido malo,6.27,-75.59,,400,
`;

test('lee comillas, comas dentro de campos y comas decimales', () => {
  const rows = parseCsv(CSV);
  assert.equal(rows[1][0], 'Av. de Prueba, sentido norte');
  assert.equal(rows[2][1], '6,26');
});

test('genera SQL solo de las filas válidas y reporta las demás', () => {
  const { sql, count, errors } = csvToSql(CSV);
  assert.equal(count, 2);
  assert.equal(errors.length, 3);
  assert.ok(errors.some((e) => /Línea 4/.test(e)));
  assert.ok(errors.some((e) => /fuera de la zona/.test(e)));
  assert.ok(errors.some((e) => /sentido_grados/.test(e)));
  assert.ok(sql.includes("'Calle O''Prueba'"), 'escapa las comillas simples');
  assert.ok(sql.includes('st_makepoint(-75.57, 6.25)'), 'longitud primero, como exige PostGIS');
});

test('exige las columnas lat y lng', () => {
  assert.throws(() => csvToSql('direccion\nx'), /lat/);
});
