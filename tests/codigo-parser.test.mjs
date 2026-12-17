import assert from 'node:assert/strict';
import { test } from 'node:test';
import { htmlToText, parseCodigo } from '../scripts/lib/codigo-parser.mjs';

// Texto SINTÉTICO que imita la forma de un PDF (encabezados de página, títulos
// en mayúsculas, ordinales "1o.", listas, parágrafos). No es texto de ninguna norma.
const SAMPLE = `
LEY NÚMERO 000 de 2000
TÍTULO I
DISPOSICIONES DE PRUEBA
CAPÍTULO ÚNICO
PRINCIPIOS DE PRUEBA
ARTÍCULO 1o. ÁMBITO DE PRUEBA. Este es el primer párrafo de prueba, que continúa
en una segunda línea del PDF.

Segundo párrafo de prueba.
Hoja No. 2
ARTÍCULO 2°. Definiciones. Para esta prueba se entiende por:
1. Término uno: definición de prueba.
2. Término dos: definición de prueba.
PARÁGRAFO. Texto de parágrafo de prueba.
ARTÍCULO 3. Las autoridades de prueba cumplirán lo que aquí se dispone sobre cualquier cosa.
TÍTULO II
OTRAS REGLAS DE PRUEBA
ARTÍCULO 129A. REGLA CON LETRA. Texto de prueba.
ARTÍCULO 5 objeto de la regla. Texto con la palabra objeto pegada al número.
ARTÍCULO 3. Duplicado que debe ignorarse.
12
`;

test('encuentra los artículos y respeta ordinales, letras y números sueltos', () => {
  const { articulos } = parseCodigo(SAMPLE);
  assert.deepEqual(articulos.map((a) => a.numero), ['1', '2', '3', '129A', '5']);
});

test('separa título y cuerpo cuando el título está en mayúsculas o es corto', () => {
  const { articulos } = parseCodigo(SAMPLE);
  assert.equal(articulos[0].titulo, 'ÁMBITO DE PRUEBA');
  assert.equal(articulos[1].titulo, 'Definiciones');
});

test('NO corta una oración como si fuera título (artículo sin título)', () => {
  const { articulos } = parseCodigo(SAMPLE);
  const a3 = articulos.find((a) => a.numero === '3');
  assert.equal(a3.titulo, null);
  assert.ok(a3.texto.startsWith('Las autoridades de prueba cumplirán'));
});

test('une líneas cortadas del PDF y conserva los párrafos', () => {
  const { articulos } = parseCodigo(SAMPLE);
  assert.equal(articulos[0].texto, 'Este es el primer párrafo de prueba, que continúa en una segunda línea del PDF.\n\nSegundo párrafo de prueba.');
});

test('listas y parágrafos empiezan párrafo nuevo', () => {
  const { articulos } = parseCodigo(SAMPLE);
  const paras = articulos[1].texto.split('\n\n');
  assert.equal(paras.length, 4);
  assert.ok(paras[1].startsWith('1.') && paras[3].startsWith('PARÁGRAFO'));
});

test('ignora encabezados de página y números de página sueltos', () => {
  const { articulos, ignored } = parseCodigo(SAMPLE);
  assert.ok(ignored >= 3);
  assert.ok(!articulos.some((a) => /Hoja No|LEY NÚMERO/.test(a.texto)));
  assert.ok(!articulos.at(-1).texto.endsWith('12'));
});

test('asigna título y capítulo vigentes a cada artículo', () => {
  const { articulos } = parseCodigo(SAMPLE);
  assert.match(articulos[0].capitulo, /TÍTULO I\. DISPOSICIONES DE PRUEBA – CAPÍTULO ÚNICO\. PRINCIPIOS DE PRUEBA/);
  assert.match(articulos.find((a) => a.numero === '129A').capitulo, /TÍTULO II/);
  assert.ok(!/CAPÍTULO ÚNICO/.test(articulos.find((a) => a.numero === '129A').capitulo), 'el capítulo se reinicia con un título nuevo');
});

test('avisa de duplicados y de números faltantes', () => {
  const { warnings } = parseCodigo(SAMPLE);
  assert.ok(warnings.some((w) => /3 repetido/.test(w)));
  assert.ok(warnings.some((w) => /Faltan/.test(w)));
});

test('"ARTÍCULO 5 objeto" no se confunde con el ordinal "5o"', () => {
  const a5 = parseCodigo(SAMPLE).articulos.find((a) => a.numero === '5');
  assert.ok(a5);
  assert.match(a5.texto + (a5.titulo ?? ''), /objeto/i);
});

test('htmlToText limpia etiquetas y entidades', () => {
  const t = htmlToText('<p>ART&Iacute;CULO 1o.&nbsp;T&iacute;tulo.</p><script>x()</script><p>Texto &amp; m&aacute;s</p>');
  assert.match(t, /ARTÍCULO 1o\. Título\./);
  assert.match(t, /Texto & más/);
  assert.ok(!t.includes('x()'));
});
