// Convierte el TEXTO de una norma (txt, o html que se limpia primero) en el JSON
// que lee la app. Los patrones son heurísticos: SIEMPRE revisa el resultado
// (el importador imprime estadísticas y avisos para ayudar a hacerlo).

const ENTITIES = { '&nbsp;': ' ', '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'",
  '&aacute;': 'á', '&eacute;': 'é', '&iacute;': 'í', '&oacute;': 'ó', '&uacute;': 'ú', '&ntilde;': 'ñ',
  '&Aacute;': 'Á', '&Eacute;': 'É', '&Iacute;': 'Í', '&Oacute;': 'Ó', '&Uacute;': 'Ú', '&Ntilde;': 'Ñ', '&uuml;': 'ü' };

export function htmlToText(html) {
  return html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, '')
    .replace(/<\s*br\s*\/?>|<\/(p|div|li|tr|h[1-6])>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&[a-zA-Z]+;|&#39;/g, (e) => ENTITIES[e] ?? e);
}

const HEADING = /^(LIBRO|T[ÍI]TULO|CAP[ÍI]TULO|SECCI[ÓO]N)\s+(.*)$/i;
// Sin bandera /i: la letra del número (129A) debe ser MAYÚSCULA, o la "o" del ordinal (1o.) se leería como letra.
const ARTICLE = /^(?:ART[ÍI]CULO|Art[íi]culo)\s+(\d+[A-Z]?(?:-\d+)?)(?:[ºo°])?(?=[\s.\-–:]|$)\s*[.\-–:]?\s*(.*)$/;
const LIST_ITEM = /^(\d+[.)]|[a-zñ]\)|PAR[ÁA]GRAFO|Par[áa]grafo)/;

// Encabezados y pies de página típicos de PDFs: se pueden ampliar con --ignore
export const DEFAULT_IGNORE = [
  /^LEY N[ÚU]MERO \d+ (de|del) /i,
  /^Hoja No\.? ?\d+/i,
  /^P[áa]gina \d+( de \d+)?$/i,
  /^Page \d+ of \d+$/i, // PDFs en inglés
  /^file:\/\//i,        // pie de página con la ruta del archivo
  /^\d{1,2}\/\d{1,2}\/\d{4}$/, // fecha suelta del pie
  /^\d{1,3}$/, // número de página suelto
];

const upperRatio = (s) => {
  const letters = s.replace(/[^A-Za-zÁÉÍÓÚÑáéíóúñ]/g, '');
  if (!letters) return 0;
  return letters.replace(/[^A-ZÁÉÍÓÚÑ]/g, '').length / letters.length;
};

// "TÍTULO. Texto..." -> { titulo, cuerpo }. Solo se considera título si parece uno
// (en mayúsculas o muy corto); si no, todo es cuerpo para no cortar una oración.
function splitTitle(rest) {
  const m = rest.match(/^([^.]{3,160}?)\.\s+(\S[\s\S]*)$/);
  if (m) {
    const t = m[1].trim();
    const words = t.split(/\s+/).length;
    if (upperRatio(t) >= 0.7 || words <= 8) return { titulo: t, cuerpo: m[2] };
    return { titulo: null, cuerpo: rest };
  }
  const only = rest.match(/^([^.]{3,160})\.?$/);
  if (only && (upperRatio(only[1]) >= 0.7 || only[1].split(/\s+/).length <= 8)) {
    return { titulo: only[1].trim(), cuerpo: '' };
  }
  return { titulo: null, cuerpo: rest };
}

export function parseCodigo(text, { ignore = DEFAULT_IGNORE } = {}) {
  const lines = text.replace(/\r/g, '').replace(/\u00a0/g, ' ').split('\n').map((l) => l.trim());
  const ctx = { libro: null, titulo: null, capitulo: null, seccion: null };
  const articulos = [];
  const warnings = [];
  let ignored = 0;
  let current = null;
  let paragraphs = [];

  const flush = () => {
    if (!current) return;
    current.texto = paragraphs.map((p) => p.trim()).filter(Boolean).join('\n\n');
    if (articulos.some((a) => a.numero === current.numero)) {
      warnings.push(`Artículo ${current.numero} repetido: se conserva el primero.`);
    } else articulos.push(current);
    current = null; paragraphs = [];
  };

  const path = () => [ctx.libro, ctx.titulo, ctx.capitulo, ctx.seccion].filter(Boolean).slice(-2).join(' – ') || null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line && ignore.some((re) => re.test(line))) { ignored++; continue; }
    if (!line) { if (current && paragraphs.length && paragraphs[paragraphs.length - 1] !== '') paragraphs.push(''); continue; }

    const art = line.match(ARTICLE);
    if (art) {
      flush();
      const { titulo, cuerpo } = splitTitle(art[2].trim());
      current = { numero: art[1].toUpperCase(), titulo, capitulo: path(), texto: '' };
      paragraphs = cuerpo ? [cuerpo] : [];
      continue;
    }

    const head = line.length < 140 && line.match(HEADING);
    if (head) {
      flush();
      const level = head[1].toUpperCase().replace('Í', 'I').replace('Ó', 'O');
      let label = line;
      // Si el nombre del encabezado viene en la línea siguiente, se une.
      const next = lines[i + 1];
      if (next && !ARTICLE.test(next) && !HEADING.test(next) && upperRatio(next) >= 0.7 && next.length < 120) {
        label = `${line}. ${next}`; i++;
      }
      if (level === 'LIBRO') Object.assign(ctx, { libro: label, titulo: null, capitulo: null, seccion: null });
      else if (level === 'TITULO') Object.assign(ctx, { titulo: label, capitulo: null, seccion: null });
      else if (level === 'CAPITULO') Object.assign(ctx, { capitulo: label, seccion: null });
      else ctx.seccion = label;
      continue;
    }

    if (!current) continue; // texto antes del primer artículo (considerandos, etc.)
    const last = paragraphs.length - 1;
    if (last >= 0 && paragraphs[last] !== '' && !LIST_ITEM.test(line)) paragraphs[last] += ' ' + line;
    else if (last >= 0 && paragraphs[last] === '') paragraphs[last] = line;
    else paragraphs.push(line);
  }
  flush();

  // Una numeración con huecos casi siempre delata un error de lectura.
  const nums = articulos.map((a) => parseInt(a.numero, 10)).filter(Number.isFinite);
  if (nums.length) {
    const set = new Set(nums);
    const missing = [];
    for (let n = Math.min(...nums); n <= Math.max(...nums); n++) if (!set.has(n)) missing.push(n);
    if (missing.length) warnings.push(`Faltan ${missing.length} números entre el ${Math.min(...nums)} y el ${Math.max(...nums)}: ${missing.slice(0, 15).join(', ')}${missing.length > 15 ? '…' : ''}`);
  }
  const empty = articulos.filter((a) => !a.texto).length;
  if (empty) warnings.push(`${empty} artículos quedaron sin texto.`);

  return { articulos, warnings, ignored };
}
