import { normalize } from './texto.ts';

export interface Tema {
  id: string;
  claves: string[];
  consulta: string;
  // Artículos del Código que mejor responden a este tema (se citan primero).
  articulos?: string[];
  apertura: string;
  consejo: string;
  pregunta: string;
  sugerencias: string[];
}

export const SUGERENCIAS_INICIALES = [
  'Me pusieron una fotomulta',
  'Tuve un choque',
  '¿Qué documentos debo llevar?',
  '¿Cuál es el límite de velocidad?',
];

// La respuesta es orientativa: no afirma montos ni sanciones que no estén en
// el texto cargado. Los artículos concretos se buscan en el Código.
export const TEMAS: Tema[] = [
  {
    id: 'comparendo',
    articulos: ['129', '135', '142'],
    claves: ['fotomult', 'comparend', 'mult', 'infraccion', 'sancion', 'contravencion', 'boletin'],
    consulta: 'comparendo contravencion multa sancion infraccion',
    apertura: 'Entiendo. Un comparendo o fotomulta debe identificar la autoridad, la fecha, el lugar y el motivo.',
    consejo: 'Revisa el motivo y el artículo citado. Guarda el documento y los medios de prueba (fotos, testigos, GPS). El Código regula las contravenciones y el camino para impugnar.',
    pregunta: '¿Sabes si fue por velocidad, semáforo en rojo, documentos u otro motivo?',
    sugerencias: ['Fue por exceso de velocidad', 'Fue por semáforo en rojo', '¿Cómo impugno un comparendo?'],
  },
  {
    id: 'velocidad',
    articulos: ['106', '107', '74'],
    claves: ['velocidad', 'limite', 'exceso', 'radar', 'kilometro', 'km'],
    consulta: 'velocidad limite exceso',
    apertura: 'El límite de velocidad depende del tipo de vía y de la señalización.',
    consejo: 'El Código fija límites generales; en zona urbana y rural pueden cambiar por señal. Si te sancionaron por velocidad, revisa la señal, la distancia y el certificado del radar.',
    pregunta: '¿Fue en vía urbana o en carretera?',
    sugerencias: ['Fue en vía urbana', 'Fue en carretera', '¿Cuánto es la multa por exceso?'],
  },
  {
    id: 'siniestro',
    articulos: ['143', '144', '148'],
    claves: ['choc', 'choq', 'accident', 'colision', 'atropell', 'herid', 'lesion', 'siniestr', 'volc'],
    consulta: 'accidente siniestro choque deberes',
    apertura: 'Lamento lo que pasó.',
    consejo: 'Primero asegura a las personas y llama a la línea de emergencias. Si hay heridos, no los muevas salvo peligro inmediato. Registra fotos, placas y datos de los implicados; el Código regula los deberes de los conductores en siniestros.',
    pregunta: '¿Hubo heridos o solo daños materiales?',
    sugerencias: ['Solo daños materiales', 'Hubo heridos', 'El otro conductor se fue'],
  },
  {
    id: 'documentos',
    articulos: ['34', '42', '28'],
    claves: ['licencia', 'documento', 'soat', 'seguro', 'seguros', 'tecnico', 'mecanica', 'revision', 'conducir'],
    consulta: 'licencia documentos SOAT revision tecnico mecanica',
    apertura: 'Para conducir debes llevar la licencia y los documentos del vehículo.',
    consejo: 'Verifica que licencia, SOAT y revisión técnico-mecánica estén vigentes cuando apliquen. El Código y las normas de tránsito regulan las consecuencias de no portarlos.',
    pregunta: '¿Es para carro o para moto?',
    sugerencias: ['Es para carro', 'Es para moto', '¿Qué pasa si no tengo SOAT?'],
  },
  {
    id: 'alcohol',
    articulos: ['150', '151', '152'],
    claves: ['alcohol', 'alcoholemia', 'borrach', 'licor', 'cerveza', 'guaro', 'embriag', 'ebrio', 'bebi', 'trago'],
    consulta: 'alcohol alcoholemia embriaguez',
    apertura: 'Si has bebido, no conduzcas.',
    consejo: 'Busca un conductor sobrio, taxi o transporte público. El Código regula la alcoholemia y las sanciones; una prueba puede tener consecuencias graves.',
    pregunta: '¿Ya te detuvieron o es una consulta preventiva?',
    sugerencias: ['Ya me detuvieron', 'Es una consulta preventiva', '¿Qué pasa si me niego a la prueba?'],
  },
  {
    id: 'moto',
    articulos: ['94', '96', '30'],
    claves: ['moto', 'motos', 'motocicleta', 'motociclista', 'casco', 'parrillero'],
    consulta: 'motocicleta casco parrillero',
    apertura: 'En moto, la seguridad y los documentos son clave.',
    consejo: 'Usa casco certificado y revisa las reglas para el parrillero. El Código regula casco, documentos y prohibiciones para motocicletas.',
    pregunta: '¿Es por un comparendo, un accidente o una duda de documentos?',
    sugerencias: ['Me pusieron un comparendo', 'Tuve un accidente', '¿Puedo llevar parrillero?'],
  },
  {
    id: 'inmovilizacion',
    articulos: ['125', '127'],
    claves: ['grua', 'patio', 'inmoviliz', 'retuv', 'retencion', 'secuestr', 'remolque'],
    consulta: 'inmovilizacion patios grua retencion',
    apertura: 'Entiendo, te inmovilizaron o se llevaron el vehículo.',
    consejo: 'Pide el acta o comparendo y verifica la causal y la autoridad. El Código regula la inmovilización y los patios; anota el número del acta y el lugar.',
    pregunta: '¿Fue por mal parqueo, documentos o un accidente?',
    sugerencias: ['Fue por mal parqueo', 'Fue por documentos', '¿Cómo recupero el vehículo?'],
  },
  {
    id: 'peaton',
    articulos: ['57', '63', '70'],
    claves: ['peaton', 'peatonal', 'cebra', 'atropell', 'paso peatonal'],
    consulta: 'peaton paso peatonal prioridad',
    apertura: 'La prioridad del peatón es un tema central del Código.',
    consejo: 'En un paso peatonal o una intersección, el conductor debe ceder el paso. Si hubo un atropello, aplica también la ruta de siniestros: asegura a la persona y llama a emergencias.',
    pregunta: '¿Fue un atropello o una duda sobre el paso peatonal?',
    sugerencias: ['Fue un atropello', 'Es una duda de paso peatonal', '¿Quién tiene la culpa?'],
  },
  {
    id: 'estacionamiento',
    articulos: ['76', '77', '127'],
    claves: ['parqueader', 'parquear', 'estacionar', 'mal parque', 'zona azul'],
    consulta: 'estacionamiento prohibido parqueadero',
    apertura: 'El lugar y la señalización determinan si puedes estacionar.',
    consejo: 'Revisa las señales y la norma local; el Código regula el estacionamiento en vías públicas y las causales de inmovilización.',
    pregunta: '¿Te pusieron comparendo o se llevaron el carro?',
    sugerencias: ['Me pusieron comparendo', 'Se llevaron el carro', '¿Puedo estacionar en zona azul?'],
  },
  {
    id: 'distraccion',
    articulos: ['55', '61'],
    claves: ['celular', 'telefono', 'distraccion', 'mensaje', 'pantalla'],
    consulta: 'celular distraccion conduccion',
    apertura: 'Usar el celular al conducir es una distracción peligrosa.',
    consejo: 'El texto de 2007 no menciona el celular de forma expresa; las reformas posteriores pueden haberlo regulado. Si necesitas usar el teléfono, detente en un lugar seguro.',
    pregunta: '¿Es una consulta o te pusieron un comparendo?',
    sugerencias: ['Me pusieron comparendo', 'Es una consulta', '¿Puedo usar el manos libres?'],
  },
  {
    id: 'seguridad',
    articulos: ['82', '83', '30'],
    claves: ['cinturon', 'seguridad', 'silla infantil', 'airbag'],
    consulta: 'cinturon seguridad silla infantil',
    apertura: 'El cinturón y los sistemas de seguridad salvan vidas.',
    consejo: 'Conductores y pasajeros deben usar cinturón; los menores deben ir en una silla adecuada. El Código regula estas obligaciones.',
    pregunta: '¿Es para carro particular o transporte público?',
    sugerencias: ['Carro particular', 'Transporte público', '¿Qué pasa con los niños?'],
  },
  {
    id: 'semaforo',
    articulos: ['117', '118', '111'],
    claves: ['semaforo', 'senal', 'pare', 'stop', 'rojo', 'amarillo'],
    consulta: 'semaforo señales transito',
    apertura: 'Las señales y el semáforo organizan la circulación.',
    consejo: 'Un semáforo en rojo obliga a detenerse antes de la línea. Revisa el artículo sobre señales y el comparendo si te sancionaron.',
    pregunta: '¿Fue por pasarte un semáforo en rojo?',
    sugerencias: ['Sí, semáforo en rojo', 'Fue una señal de pare', '¿Cómo impugno?'],
  },
  {
    id: 'procedimiento',
    articulos: ['135', '129', '142'],
    claves: ['agente', 'detuv', 'derecho', 'solicit', 'control'],
    consulta: 'agente transito control derechos procedimiento',
    apertura: 'Un control de tránsito debe tener un motivo y seguir un procedimiento.',
    consejo: 'Pide al agente que se identifique y te indique el motivo. Entrega solo los documentos exigibles y revisa el comparendo antes de firmarlo; el Código regula las órdenes de los agentes y los deberes del conductor.',
    pregunta: '¿Te impusieron un comparendo o solo te pidieron documentos?',
    sugerencias: ['Me pusieron un comparendo', 'Solo me pidieron documentos', '¿Qué derechos tengo?'],
  },
  {
    id: 'pico_placa',
    claves: ['pico y placa', 'restriccion', 'movilidad', 'hoy no circula'],
    consulta: 'restriccion circulacion movilidad',
    apertura: 'El pico y placa es una medida municipal.',
    consejo: 'El Código no fija el pico y placa; revisa la norma vigente de tu ciudad y la señalización. Si te sancionaron, verifica el acto administrativo.',
    pregunta: '¿En qué ciudad fue?',
    sugerencias: ['Fue en Medellín', 'Fue en Bogotá', '¿Cómo verifico la restricción?'],
  },
];

// Raíces cortas que también son el inicio de palabras comunes: se exige la
// palabra completa para no confundir "pare" con "pared" ni "moto" con "motor".
const SOLO_PALABRA = new Set(['pare', 'moto', 'seguro']);

// Empareja raíces al inicio de cada palabra: "choc" entiende "chocaron" y
// "choq" entiende "choque"; ambas comparten el sonido pero no la escritura.
export function detectarTemas(mensaje: string): { tema: Tema; score: number }[] {
  const q = normalize(mensaje);
  const palabras = q.split(/[^a-z0-9]+/).filter(Boolean);
  return TEMAS.map((tema) => {
    let score = 0;
    for (const clave of tema.claves) {
      if (clave.includes(' ')) {
        if (q.includes(clave)) score += 2;
      } else if (palabras.some((p) => p === clave || (!SOLO_PALABRA.has(clave) && p.startsWith(clave)))) {
        score += 1;
      }
    }
    return { tema, score };
  }).filter((x) => x.score > 0).sort((a, b) => b.score - a.score);
}
