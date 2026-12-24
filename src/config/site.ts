// Fuente única de la configuración pública del sitio. Aquí no hay secretos:
// todo lo que está en este archivo termina en el HTML publicado.

/** Slugs de las materias que se muestran en la portada y el menú. */
export type SlugMateria =
  | 'estructura-de-datos'
  | 'estadistica'
  | 'metodos-numericos'
  | 'modelos-discretos'
  | 'usabilidad'
  | 'modelos-de-procesos';

/** Slugs de las áreas (departamentos) que agrupan las materias. */
export type SlugArea = 'ciencias-exactas' | 'computacion';

interface Area {
  readonly slug: SlugArea;
  /** Nombre que se muestra en los filtros y en las fichas. */
  readonly nombre: string;
}

interface ConfiguracionSitio {
  readonly name: string;
  readonly lang: 'es';
  /** Origen donde se publica (sin barra final). */
  readonly origin: string;
  /** Ruta base del sitio dentro del origen (con barras inicial y final). */
  readonly base: string;
  readonly responsable: { readonly nombre: string; readonly ciudad: string };
  readonly license: string;
  /** Prefijo reservado para todo lo que el sitio guarda en el navegador. */
  readonly storagePrefix: 'cuaderno';
  readonly materiasVisibles: readonly SlugMateria[];
  /** Áreas en el orden en que se agrupan las materias (estante, menú, filtros); al menos una. */
  readonly areas: readonly [Area, ...Area[]];
  /** Tope de materias para el que está pensado el diseño (estante, menú, índices CSS). */
  readonly maxMaterias: number;
  // Opcionales: se muestran solo cuando el responsable aporte el dato real.
  readonly tagline?: string;
  readonly description?: string;
  readonly contacto?: string;
  /** Repositorio público del sitio (https, sin barra final). */
  readonly repositorio: string;
  /** Día desde el que vale Privacidad (AAAA-MM-DD): el de la publicación del sitio. */
  readonly legalesDesde: string;
  /** Día desde el que valen los Términos (AAAA-MM-DD): el de su último cambio. */
  readonly terminosDesde: string;
}

export const SITE: ConfiguracionSitio = {
  name: 'Cuaderno Vivo',
  lang: 'es',
  origin: 'https://dannnyusssssss.github.io',
  base: '/Cuaderno-Vivo/',
  responsable: { nombre: 'Danny Sivinta', ciudad: 'Quito' },
  license: 'Todos los derechos reservados. Titular: Danny Sivinta.',
  storagePrefix: 'cuaderno',
  materiasVisibles: [
    'estructura-de-datos',
    'estadistica',
    'metodos-numericos',
    'modelos-discretos',
    'usabilidad',
    'modelos-de-procesos',
  ],
  areas: [
    { slug: 'ciencias-exactas', nombre: 'Ciencias Exactas' },
    { slug: 'computacion', nombre: 'Computación' },
  ],
  maxMaterias: 40,
  tagline: 'Apuntes, código compilado y diagramas de Ingeniería de Software.',
  description:
    'Cuaderno Vivo reúne apuntes verificados, ejercicios en C++ y diagramas de la carrera de Ingeniería de Software.',
  contacto: 'https://github.com/Dannnyusssssss',
  repositorio: 'https://github.com/Dannnyusssssss/Cuaderno-Vivo',
  legalesDesde: '2026-12-19',
  terminosDesde: '2026-12-24',
};

/** ¿Es el slug de una materia visible? Única comprobación (esquemas, componentes, listas). */
export function esSlugMateria(valor: string): valor is SlugMateria {
  return (SITE.materiasVisibles as readonly string[]).includes(valor);
}
