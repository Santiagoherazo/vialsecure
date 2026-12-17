// Minúsculas y sin tildes, para buscar "transito" y encontrar "tránsito".
export const normalize = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
