// Nombres de las tapas de la paleta. Cada materia elige una por su nombre en su
// JSON; los colores de cada tapa viven solo en src/styles/tokens.css (que
// refleja DESIGN.md).

export const TAPAS = [
  'petroleo',
  'mostaza',
  'terracota',
  'verde-botella',
  'ciruela',
  'pizarra',
] as const;

export type Tapa = (typeof TAPAS)[number];
