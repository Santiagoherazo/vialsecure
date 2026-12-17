#!/usr/bin/env node
// Uso: node scripts/cameras-csv-to-sql.mjs puntos.csv > supabase/seed-camaras.sql
import { readFileSync } from 'node:fs';
import { csvToSql } from './lib/cameras-csv.mjs';

const file = process.argv[2];
if (!file) { console.error('Uso: node scripts/cameras-csv-to-sql.mjs <archivo.csv>'); process.exit(1); }

const { sql, count, errors } = csvToSql(readFileSync(file, 'utf8'));
errors.forEach((e) => console.error('AVISO ' + e));
console.error(`${count} puntos válidos, ${errors.length} filas con error (no incluidas).`);
if (errors.length) process.exitCode = 2;
console.log(`-- Generado desde ${file}\n-- Revisa el archivo antes de ejecutarlo en Supabase.\n${sql}`);
