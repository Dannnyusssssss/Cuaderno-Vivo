// Colecciones de contenido. Los esquemas están en src/lib/esquemas-contenido.ts
// (probados sin Astro); aquí solo se conectan con sus carpetas.
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import {
  construirTemarios,
  crearEsquemaSimulacro,
  crearEsquemaUnidad,
  esquemaMateria,
  esquemaTrabajo,
} from './lib/esquemas-contenido.ts';

// Las unidades se comprueban contra el sílabo de su materia: se leen los mismos
// JSON que carga la colección `materias` (una sola fuente).
const temarios = construirTemarios(
  import.meta.glob<unknown>('./content/materias/*.json', { eager: true, import: 'default' }),
);

const materias = defineCollection({
  loader: glob({ base: './src/content/materias', pattern: '*.json' }),
  schema: esquemaMateria,
});

const unidades = defineCollection({
  loader: glob({ base: './src/content/unidades', pattern: '**/*.mdx' }),
  schema: crearEsquemaUnidad(temarios),
});

const trabajos = defineCollection({
  loader: glob({ base: './src/content/trabajos', pattern: '*.md' }),
  schema: esquemaTrabajo,
});

const simulacros = defineCollection({
  loader: glob({ base: './src/content/simulacros', pattern: '**/*.yaml' }),
  schema: crearEsquemaSimulacro(temarios),
});

export const collections = { materias, unidades, trabajos, simulacros };
