#!/usr/bin/env node
// Uso: node scripts/codigo-json-to-sql.mjs > supabase/seed-codigo.sql
// Ejecuta luego el SQL en Supabase para que el asistente consulte el Código.
import { readFileSync } from 'node:fs';
import { codigoToSql } from './lib/codigo-sql.mjs';

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith('--')) ?? 'src/content/codigo.json';
try {
  const sql = codigoToSql(JSON.parse(readFileSync(file, 'utf8')), { allowSample: args.includes('--allow-sample') });
  console.log(sql);
} catch (e) {
  console.error('ERROR: ' + e.message);
  process.exit(1);
}
