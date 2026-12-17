// Convierte src/content/codigo.json en SQL para cargar el Código a Supabase.

// Cita un texto con dólares ($tag$...$tag$) usando una etiqueta que no aparezca en él.
function quote(s) {
  let n = 0, tag;
  do { tag = `$c${n++}$`; } while (s.includes(tag));
  return `${tag}${s}${tag}`;
}

export function codigoToSql(data, { allowSample = false } = {}) {
  const { meta, articulos } = data;
  if (meta.sample && !allowSample) {
    throw new Error('El Código es de PRUEBA (meta.sample = true). Importa el texto real con `npm run import:codigo` ' +
      'o usa --allow-sample SOLO en un entorno de desarrollo: el asistente respondería con texto que no es la ley.');
  }
  if (!articulos?.length) throw new Error('No hay artículos que cargar.');
  const seen = new Set();
  for (const a of articulos) {
    if (seen.has(a.numero)) throw new Error(`Artículo repetido: ${a.numero}`);
    seen.add(a.numero);
    if (!a.texto?.trim()) throw new Error(`El artículo ${a.numero} no tiene texto.`);
  }

  const rows = articulos.map((a, i) =>
    `(${quote(a.numero)}, ${i + 1}, ${a.titulo ? quote(a.titulo) : 'null'}, ${a.capitulo ? quote(a.capitulo) : 'null'}, ${quote(a.texto)})`);
  const numeros = articulos.map((a) => quote(a.numero)).join(', ');

  return [
    `-- Generado desde src/content/codigo.json (${articulos.length} artículos)${meta.sample ? ' — DATOS DE PRUEBA' : ''}`,
    'begin;',
    `insert into public.codigo_meta (id, ley, fuente, actualizado, sample) values (true, ${quote(meta.ley)}, ${quote(meta.fuente)}, ` +
      `${meta.actualizado ? `'${meta.actualizado}'::date` : 'null'}, ${meta.sample ? 'true' : 'false'})`,
    '  on conflict (id) do update set ley = excluded.ley, fuente = excluded.fuente, actualizado = excluded.actualizado, sample = excluded.sample;',
    'insert into public.codigo_articulos (numero, orden, titulo, capitulo, texto) values',
    rows.join(',\n'),
    'on conflict (numero) do update set orden = excluded.orden, titulo = excluded.titulo, capitulo = excluded.capitulo, texto = excluded.texto;',
    // lo que ya no está en el texto vigente se elimina
    `delete from public.codigo_articulos where numero <> all (array[${numeros}]);`,
    'commit;',
  ].join('\n');
}
