import { detectarTemas, SUGERENCIAS_INICIALES, type Tema } from './asistente-temas';
import { ARTICULOS, META, buscar, normalize, type Articulo } from './codigo';

export { SUGERENCIAS_INICIALES };

export interface RespuestaAsistente {
  texto: string;
  articulos: Articulo[];
  sugerencias: string[];
  pregunta: string | null;
}


// Palabras que no aportan a la búsqueda. Se comparan sin tildes.
const VACIAS = new Set(`
a al algo algun alguna algunas alguno algunos ante antes aqui asi aun cada como con contra cual
cuales cuando de del desde donde dos el ella ellas ellos en entre era eres es esa esas ese eso
esos esta estaba estan este esto estos fue fueron ha hace hacen hasta hay la las le les lo los
mas me mi mis mucho muy nada ni no nos nosotros o os otra otro para pero poco por porque que
quien quienes se sea segun ser si sin sobre son su sus tambien te tengo tiene tienen todo todos
tu tus un una unas uno unos y ya yo
`.trim().split(/\s+/));

const tokenizar = (s: string): string[] =>
  normalize(s).split(/[^a-z0-9]+/).filter((t) => t.length >= 3 && !VACIAS.has(t));

const DOCS = ARTICULOS.map((a) => ({
  a,
  titulo: new Set(tokenizar(a.titulo ?? '')),
  texto: new Set(tokenizar(a.texto)),
  capitulo: new Set(tokenizar(a.capitulo ?? '')),
}));

function articuloPorNumero(mensaje: string): Articulo | undefined {
  const q = normalize(mensaje).trim();
  const conPrefijo = q.match(/\bart(?:iculo|\.)?\s*(\d+[a-z]?(?:-\d+)?)/);
  const soloNumero = q.match(/^(\d+[a-z]?(?:-\d+)?)$/);
  const numero = conPrefijo?.[1] ?? soloNumero?.[1];
  if (!numero) return undefined;
  return ARTICULOS.find((a) => normalize(a.numero) === numero);
}

function seleccionarArticulos(
  consulta: string,
  temas: { tema: Tema }[],
  limite = 3,
): Articulo[] {
  const directo = articuloPorNumero(consulta);
  if (directo) return [directo];

  const porNumero = new Map(ARTICULOS.map((a) => [a.numero, a]));
  const pideDefinicion = /\b(definicion|definiciones|que es|que significa)\b/.test(normalize(consulta));
  const listas = temas
    .map(({ tema }) => (tema.articulos ?? [])
      .map((n) => porNumero.get(n))
      .filter((a): a is Articulo => !!a))
    .filter((l) => l.length > 0);

  const out: Articulo[] = [];
  if (listas.length) {
    if (listas.length === 1) {
      out.push(...listas[0].slice(0, limite));
    } else {
      // Dos temas: dos artículos de cada uno, para no perder el segundo tema.
      for (const lista of listas) out.push(...lista.slice(0, 2));
      for (const lista of listas) {
        for (const a of lista) {
          if (out.length >= limite) break;
          if (!out.some((x) => x.numero === a.numero)) out.push(a);
        }
      }
    }
  }

  // Sin tema detectado, respaldo por palabras. Con tema, se citan sus artículos
  // curados: mezclar palabras sueltas suele traer artículos fuera de lugar.
  if (!temas.length) {
    const tokens = [...new Set(tokenizar(consulta))];
    const puntuados = DOCS.map((d) => {
      let score = 0;
      for (const tk of tokens) {
        if (d.titulo.has(tk)) score += 6;
        if (d.capitulo.has(tk)) score += 2;
        if (d.texto.has(tk)) score += 1;
      }
      return { a: d.a, score };
    }).filter((x) => x.score > 0 && (pideDefinicion || x.a.numero !== '2'))
      .sort((a, b) => b.score - a.score);

    for (const x of puntuados) {
      if (out.length >= limite) break;
      if (!out.some((a) => a.numero === x.a.numero)) out.push(x.a);
    }
  }

  if (!out.length) {
    for (const a of buscar(consulta)) {
      if (a.numero === '2' && !pideDefinicion) continue;
      if (!out.some((x) => x.numero === a.numero)) out.push(a);
      if (out.length >= limite) break;
    }
  }

  if (pideDefinicion) {
    const def = porNumero.get('2');
    if (def && !out.some((a) => a.numero === '2')) out.unshift(def);
  }

  return out.slice(0, limite);
}

const esSaludo = (q: string) => /^(hola|buenas|buenos dias|buenas tardes|buenas noches|hey|que tal)[\s!.]*$/.test(q);
const esGracias = (q: string) => /^(gracias|muchas gracias|listo|ok|perfecto|vale)[\s!.]*$/.test(q);

// Cifra del límite que trae el artículo cargado ("sesenta (60) kilómetros").
function limiteKm(numero: string): string | null {
  const texto = ARTICULOS.find((a) => a.numero === numero)?.texto ?? '';
  const m = texto.match(/([a-záéíóúñ]+)\s*\((\d{2,3})\)\s*(?:kilómetros|km)/i);
  return m?.[2] ?? null;
}

// Detalle para la respuesta corta "fue en carretera" / "fue en la ciudad".
function detalleVelocidad(q: string): string | null {
  if (/\b(carretera|rural|rurales|autopista|autopistas)\b/.test(q)) {
    const n = limiteKm('107');
    return n
      ? `En carretera, el artículo 107 de este texto fija un máximo general de ${n} km/h; en autopistas puede autorizarse una velocidad mayor con señalización.`
      : 'En carretera aplica el artículo 107, que fija el límite de las zonas rurales.';
  }
  if (/\b(urbana|urbano|ciudad|poblado|pueblo|calles)\b/.test(q)) {
    const n = limiteKm('106');
    return n
      ? `En vía urbana, el artículo 106 de este texto fija un máximo general de ${n} km/h, salvo que una señal indique otra velocidad.`
      : 'En vía urbana aplica el artículo 106, que fija el límite de las zonas urbanas.';
  }
  return null;
}

export function responder(
  mensaje: string,
  preguntaPrevia?: string | null,
  contextoPrevio?: string | null,
): RespuestaAsistente {
  const limpio = mensaje.trim();
  if (!limpio) {
    return {
      texto: 'Cuéntame qué pasó o escribe una pregunta. Puedo buscar por tema, por palabras o por número de artículo.',
      articulos: [],
      sugerencias: SUGERENCIAS_INICIALES,
      pregunta: null,
    };
  }

  const q = normalize(limpio);

  if (esSaludo(q)) {
    return {
      texto: 'Hola. Soy tu asistente del Código de Tránsito. Cuéntame qué pasó o pregúntame algo puntual; buscaré los artículos relacionados.',
      articulos: [],
      sugerencias: SUGERENCIAS_INICIALES,
      pregunta: null,
    };
  }

  if (esGracias(q)) {
    return {
      texto: 'Con gusto. Si quieres, cuéntame un poco más de la situación y sigo buscando en el Código.',
      articulos: [],
      sugerencias: SUGERENCIAS_INICIALES,
      pregunta: null,
    };
  }

  const directo = articuloPorNumero(limpio);
  if (directo) {
    return {
      texto: `Encontré el artículo ${directo.numero}${directo.titulo ? `: ${directo.titulo}` : ''}. Te lo dejo abajo para que lo abras completo.`,
      articulos: [directo],
      sugerencias: ['¿Qué otros artículos hablan de esto?', '¿Cómo impugno un comparendo?'],
      pregunta: null,
    };
  }

  const propios = detectarTemas(limpio).slice(0, 2);
  // Si la respuesta es corta ("fue en carretera"), se hereda el tema de la
  // pregunta anterior en vez de buscar palabras sueltas.
  const temas = propios.length ? propios : detectarTemas(contextoPrevio ?? '').slice(0, 2);
  const consulta = [limpio, ...temas.map((t) => t.tema.consulta)].join(' ');
  const articulos = seleccionarArticulos(consulta, temas, temas.length > 1 ? 4 : 3);

  const partes: string[] = [];
  if (temas.length) {
    partes.push(temas[0].tema.apertura);
    for (const { tema } of temas) {
      if (!partes.includes(tema.consejo)) partes.push(tema.consejo);
    }
    const detalle = temas[0].tema.id === 'velocidad' ? detalleVelocidad(q) : null;
    if (detalle) partes.push(detalle);
  } else {
    partes.push('Voy a buscar en el Código lo relacionado con lo que cuentas.');
  }

  if (articulos.length) {
    partes.push('Estos artículos pueden ayudarte:');
  } else if (temas.length) {
    partes.push(META.sample
      ? 'En el texto cargado todavía no hay artículos sobre este tema. Cuando se cargue el Código completo, aquí verás los artículos aplicables.'
      : 'El Código cargado no tiene un artículo específico sobre este tema.');
  } else {
    partes.push('No encontré un artículo que coincida con esas palabras en el texto cargado. Prueba con “velocidad”, “licencia”, “comparendo” o el número de artículo.');
  }

  // No repitas la misma pregunta si el usuario acaba de responderla.
  const pregunta = temas.length && temas[0].tema.pregunta !== preguntaPrevia
    ? temas[0].tema.pregunta
    : null;
  if (pregunta) partes.push(pregunta);

  // No vuelvas a ofrecer la respuesta que el usuario acaba de dar.
  const sugerencias = temas.length
    ? temas[0].tema.sugerencias.filter((s) => normalize(s) !== q)
    : SUGERENCIAS_INICIALES;

  return { texto: partes.join('\n\n'), articulos, sugerencias, pregunta };
}
