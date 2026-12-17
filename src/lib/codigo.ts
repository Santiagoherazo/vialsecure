import data from '../content/codigo.json';

export interface Articulo { numero: string; titulo: string | null; capitulo: string | null; texto: string; }
export interface CodigoMeta { ley: string; fuente: string; actualizado: string | null; sample: boolean; historico?: boolean; }

export const META = data.meta as CodigoMeta;
export const ARTICULOS = data.articulos as Articulo[];

// Minúsculas y sin tildes, para buscar "transito" y encontrar "tránsito"
export const normalize = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

const INDEX = ARTICULOS.map((a) => ({
  a,
  titulo: normalize(a.titulo ?? ''),
  hay: normalize(`${a.titulo ?? ''} ${a.texto}`),
}));

// Palabras que no aportan y términos coloquiales que el Código no usa.
const VACIAS = new Set(['el', 'la', 'de', 'que', 'y', 'o', 'un', 'una', 'por', 'para', 'con', 'en', 'al', 'del',
  'los', 'las', 'se', 'me', 'mi', 'tu', 'su', 'es', 'son', 'como', 'donde', 'cuando', 'cuanto', 'cual', 'cuales',
  'hay', 'tengo', 'debo', 'puedo', 'si', 'no', 'fue', 'mas', 'muy', 'ya', 'lo']);

const expandir = (t: string): string => {
  if (t.startsWith('fotomult') || t === 'foto') return 'comparendo';
  if (t.startsWith('choc') || t.startsWith('choq')) return 'accidente';
  if (t === 'radar') return 'velocidad';
  if (t === 'moto' || t === 'motos') return 'motocicleta';
  if (t === 'carro' || t === 'carros') return 'vehiculo';
  if (t === 'soat') return 'seguro';
  if (t === 'patio' || t === 'patios') return 'inmovilizacion';
  return t;
};

export function findArticulo(numero: string): Articulo | undefined {
  return ARTICULOS.find((a) => normalize(a.numero) === normalize(numero));
}

// "106", "art 106" o "artículo 106" llevan al artículo; lo demás busca por palabras.
export function buscar(consulta: string): Articulo[] {
  const q = normalize(consulta).trim();
  if (!q) return [];
  const byNumber = q.match(/^(?:art(?:iculo|\.)?\s*)?(\d+[a-z]?(?:-\d+)?)$/);
  if (byNumber) {
    const exact = ARTICULOS.filter((a) => normalize(a.numero) === byNumber[1]);
    if (exact.length) return exact;
  }
  const tokens = [...new Set(q.split(/\s+/).filter((t) => t.length >= 2 && !VACIAS.has(t)).map(expandir))];
  if (!tokens.length) return [];
  const pideDefinicion = tokens.includes('definicion') || tokens.includes('definiciones') || q.includes('que es');
  return INDEX
    .filter(({ a, hay }) => tokens.every((tk) => hay.includes(tk)) && (pideDefinicion || a.numero !== '2'))
    .map(({ a, titulo }) => ({ a, score: tokens.reduce((n, tk) => n + (titulo.includes(tk) ? 10 : 0), 0) }))
    .sort((x, y) => y.score - x.score || x.a.numero.localeCompare(y.a.numero, 'es', { numeric: true }))
    .slice(0, 60)
    .map(({ a }) => a);
}

export function secciones(): { title: string; data: Articulo[] }[] {
  const groups = new Map<string, Articulo[]>();
  for (const a of ARTICULOS) {
    const key = a.capitulo ?? 'Disposiciones';
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(a);
  }
  return [...groups].map(([title, items]) => ({ title, data: items }));
}
