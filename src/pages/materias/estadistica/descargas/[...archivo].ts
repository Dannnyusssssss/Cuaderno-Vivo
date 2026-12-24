// Archivos de los ejercicios de R de Estadística para descargar, como archivos
// estáticos del build (sin `blob:` ni JavaScript):
//   materias/estadistica/descargas/<unidad>/<ejercicio>/<archivo>
// donde <archivo> es script.R, un .csv de datos o una plantilla .qmd, tal cual
// están en r/estadistica/ (los que check:r ejecuta y revisa). Ruta estática: gana
// a la dinámica [materia] y no se mezcla con las descargas de C++ (descargas/).
// Antes de publicar cada carpeta pasa la misma revisión que en check:r.

import type { APIRoute, GetStaticPaths } from 'astro';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  archivosDescargables,
  carpetaR,
  listarEjerciciosR,
  revisarCarpetaR,
} from '../../../../lib/estadistica/ejercicios-r.ts';

// Astro exige props indexables.
interface Props {
  readonly [clave: string]: unknown;
  readonly contenido: string;
}

const PREFIJO = 'estadistica/';

export const getStaticPaths = (() => {
  const rutas: { params: { archivo: string }; props: Props }[] = [];
  for (const ejercicio of listarEjerciciosR()) {
    const errores = revisarCarpetaR(ejercicio);
    if (errores.length > 0) {
      throw new Error(`Ejercicio de R ${ejercicio}: ${errores.join(' ')}`);
    }
    for (const archivo of archivosDescargables(ejercicio)) {
      rutas.push({
        params: { archivo: `${ejercicio.slice(PREFIJO.length)}/${archivo}` },
        props: { contenido: readFileSync(join(carpetaR(), ejercicio, archivo), 'utf8') },
      });
    }
  }
  return rutas;
}) satisfies GetStaticPaths;

export const GET: APIRoute<Props> = ({ props }) =>
  new Response(props.contenido, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
