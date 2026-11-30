// Nombres de las tapas de la paleta. Cada materia elige una por su nombre en su
// JSON; los colores de cada tapa (fondo, oscuro y sobre ink) viven solo en
// src/styles/tokens.css, que refleja DESIGN.md, y materias.css los asigna.

export const TAPAS = [
  'petroleo',
  'mostaza',
  'terracota',
  'verde-botella',
  'ciruela',
  'pizarra',
  'vino',
  'cobre',
  'oliva',
  'jade',
  'anil',
  'malva',
] as const;

export type Tapa = (typeof TAPAS)[number];

/** Nombre de cada tapa como se escribe en DESIGN.md (con tildes y espacios). */
export const NOMBRE_TAPA: Readonly<Record<Tapa, string>> = {
  petroleo: 'petróleo',
  mostaza: 'mostaza',
  terracota: 'terracota',
  'verde-botella': 'verde botella',
  ciruela: 'ciruela',
  pizarra: 'pizarra',
  vino: 'vino',
  cobre: 'cobre',
  oliva: 'oliva',
  jade: 'jade',
  anil: 'añil',
  malva: 'malva',
};
