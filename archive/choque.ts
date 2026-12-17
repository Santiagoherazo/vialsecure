// Contenido del checklist de choque. Va EMPAQUETADO en la app para que
// funcione sin internet. Debe ser revisado por un abogado antes de publicar.
export interface ChecklistItem { id: string; text: string; }

export const CHOQUE_ITEMS: ChecklistItem[] = [
  { id: 'seguro', text: 'Estás en un lugar seguro y con las luces de emergencia encendidas.' },
  { id: 'heridos', text: 'Revisaste si hay heridos. Si los hay o hay peligro, llama al 123 de inmediato.' },
  { id: 'fotos', text: 'Tomaste fotos del lugar y de los daños de ambos vehículos, desde varios ángulos.' },
  { id: 'datos', text: 'Anotaste placa, nombre, documento y aseguradora del otro conductor.' },
  { id: 'ubicacion', text: 'Guardaste tu ubicación.' },
  { id: 'firmas', text: 'No vas a firmar ninguna acta ni acuerdo sin consultarlo primero.' },
];

export const CHOQUE_TAXI_ITEM: ChecklistItem = {
  id: 'pasajero', text: 'Verificaste el estado de tu pasajero y anotaste sus datos de contacto.',
};
