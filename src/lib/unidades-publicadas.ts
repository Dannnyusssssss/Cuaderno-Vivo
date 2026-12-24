// Lee las colecciones de unidades (C++ en `unidades`, Estadística en
// `unidadesEstadistica`) y las une con unirUnidades. Lo usan la ficha, el índice
// del cuaderno abierto, el menú de materias y «Últimas unidades agregadas».

import { getCollection } from 'astro:content';
import { unirUnidades, type UnidadPublicada } from './unir-unidades.ts';

export async function unidadesPublicadas(): Promise<UnidadPublicada[]> {
  const [cpp, estadistica] = await Promise.all([
    getCollection('unidades'),
    getCollection('unidadesEstadistica'),
  ]);
  return unirUnidades(
    cpp.map((e) => ({
      id: e.id,
      materia: e.data.materia,
      unidad: e.data.unidad,
      titulo: e.data.titulo,
      revisado: e.data.revisado,
    })),
    estadistica.map((e) => ({
      id: `estadistica/${e.id}`,
      materia: e.data.materia,
      unidad: e.data.unidad,
      titulo: e.data.titulo,
      revisado: e.data.revisado,
    })),
  );
}
