// Convierte un CSV de puntos de fotodetección en SQL para Supabase.
// Columnas: direccion,lat,lng,tipo,sentido_grados,limite_kmh  (solo lat y lng son obligatorias)

export function parseCsv(text) {
  const rows = [];
  let row = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); cell = '';
      if (row.some((c) => c.trim() !== '')) rows.push(row);
      row = [];
    } else cell += ch;
  }
  row.push(cell);
  if (row.some((c) => c.trim() !== '')) rows.push(row);
  return rows;
}

const esc = (s) => `'${String(s).replace(/'/g, "''")}'`;

// bbox por defecto: un recuadro amplio alrededor del Valle de Aburrá. Un punto
// fuera de él casi siempre es una latitud/longitud invertida o mal escrita.
export const DEFAULT_BBOX = { minLat: 5.9, maxLat: 6.6, minLng: -75.9, maxLng: -75.2 };

export function csvToSql(text, bbox = DEFAULT_BBOX) {
  const [header, ...data] = parseCsv(text);
  if (!header) throw new Error('El CSV está vacío.');
  const cols = header.map((h) => h.trim().toLowerCase());
  for (const required of ['lat', 'lng']) {
    if (!cols.includes(required)) throw new Error(`Falta la columna obligatoria "${required}".`);
  }
  const idx = (name) => cols.indexOf(name);

  const values = [];
  const errors = [];
  data.forEach((r, n) => {
    const line = n + 2;
    const get = (name) => (idx(name) >= 0 ? (r[idx(name)] ?? '').trim() : '');
    const lat = Number(get('lat').replace(',', '.'));
    const lng = Number(get('lng').replace(',', '.'));
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || get('lat') === '' || get('lng') === '') {
      errors.push(`Línea ${line}: lat/lng no son números.`); return;
    }
    if (lat < bbox.minLat || lat > bbox.maxLat || lng < bbox.minLng || lng > bbox.maxLng) {
      errors.push(`Línea ${line}: (${lat}, ${lng}) queda fuera de la zona esperada. ¿Están invertidas lat y lng?`); return;
    }
    const bearing = get('sentido_grados');
    const limit = get('limite_kmh');
    if (bearing !== '' && !(Number.isInteger(Number(bearing)) && Number(bearing) >= 0 && Number(bearing) <= 359)) {
      errors.push(`Línea ${line}: sentido_grados debe ser un entero entre 0 y 359.`); return;
    }
    if (limit !== '' && !(Number.isInteger(Number(limit)) && Number(limit) >= 5 && Number(limit) <= 130)) {
      errors.push(`Línea ${line}: limite_kmh debe ser un entero entre 5 y 130.`); return;
    }
    values.push({
      lat, lng, address: get('direccion'), kind: get('tipo') || 'fotodeteccion',
      bearing: bearing === '' ? null : Number(bearing), limit: limit === '' ? null : Number(limit),
    });
  });

  // No inserta un punto que ya exista a menos de 15 m, así el script se puede repetir.
  const sql = values.map((v) =>
    `insert into public.cameras (location, address, camera_type, bearing_deg, speed_limit_kmh, status, origin, validation)\n` +
    `select st_makepoint(${v.lng}, ${v.lat})::geography, ${v.address ? esc(v.address) : 'null'}, ${esc(v.kind)}, ` +
    `${v.bearing ?? 'null'}, ${v.limit ?? 'null'}, 'sin_confirmar', 'oficial', 'validada'\n` +
    `where not exists (select 1 from public.cameras c where st_dwithin(c.location, st_makepoint(${v.lng}, ${v.lat})::geography, 15));`,
  ).join('\n');

  return { sql, count: values.length, errors };
}
