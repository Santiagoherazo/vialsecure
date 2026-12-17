#!/usr/bin/env node
// Uso:
//   node scripts/import-codigo.mjs texto.txt --ley "Ley 769 de 2002" \
//        --fuente "Diario Oficial No. 44.932" --actualizado 2026-01-31 \
//        [--historico] [--exclude 128] [--out ruta]
// El archivo de entrada (.txt o .html) lo aportas tú, de una fuente que puedas usar
// y mantener al día. NO se descarga nada: muchas compilaciones oficiales con
// "notas de vigencia" reservan derechos sobre esas notas y su presentación.
import { readFileSync, writeFileSync } from 'node:fs';
import { htmlToText, parseCodigo, DEFAULT_IGNORE } from './lib/codigo-parser.mjs';

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith('--') && !args[args.indexOf(a) - 1]?.startsWith('--'));
const opt = (name, fallback) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : fallback; };
const extraIgnore = args.flatMap((a, i) => (a === '--ignore' ? [new RegExp(args[i + 1], 'i')] : []));
const historico = args.includes('--historico');
const exclude = new Set(args.flatMap((a, i) => (a === '--exclude' ? [args[i + 1]] : [])));

if (!file) { console.error('Uso: node scripts/import-codigo.mjs <archivo.txt|.html> --ley "..." --fuente "..." [--actualizado AAAA-MM-DD] [--historico] [--exclude N] [--out ruta] [--ignore regex]'); process.exit(1); }
if (!opt('ley') || !opt('fuente')) { console.error('Faltan --ley y --fuente: la app muestra de dónde sale el texto.'); process.exit(1); }

let raw = readFileSync(file, 'utf8');
if (/\.html?$/i.test(file)) raw = htmlToText(raw);

const parsed = parseCodigo(raw, { ignore: [...DEFAULT_IGNORE, ...extraIgnore] });
const articulos = parsed.articulos
  .filter((a) => !exclude.has(a.numero))
  .map((a) => ({
    ...a,
    titulo: a.titulo ? a.titulo.replace(/\.$/, '') : null,
    capitulo: a.capitulo
      ? a.capitulo
        .replace(/\bTITULO\b/g, 'Título').replace(/\bCAPITULO\b/g, 'Capítulo').replace(/\bSECCION\b/g, 'Sección')
        .replace(/\.\./g, '.').replace(/\. – /g, ' · ').replace(/\.$/, '')
      : null,
  }));
if (!articulos.length) { console.error('No se encontró ningún artículo. ¿El texto usa "ARTÍCULO N."?'); process.exit(2); }
const { warnings, ignored } = parsed;

const out = opt('out', 'src/content/codigo.json');
writeFileSync(out, JSON.stringify({
  meta: {
    ley: opt('ley'), fuente: opt('fuente'), actualizado: opt('actualizado', null), sample: false,
    ...(historico ? { historico: true } : {}),
  },
  articulos,
}, null, 2));

console.log(`${articulos.length} artículos escritos en ${out} (${ignored} líneas de encabezado/pie ignoradas).`);
console.log(`Sin título: ${articulos.filter((a) => !a.titulo).length}. Del ${articulos[0].numero} al ${articulos.at(-1).numero}.`);
warnings.forEach((w) => console.log('AVISO ' + w));
console.log('\nRevisa a mano: los primeros y últimos artículos, uno con parágrafos y uno con lista.');
console.log('Si el texto es una versión anterior a la vigente, usa --historico y déjalo claro en --fuente.');
