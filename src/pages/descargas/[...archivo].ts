// Archivos de los ejercicios para descargar, como archivos estáticos del build
// (sin `blob:` ni JavaScript): `descargas/<ejercicio>/punteros/<archivo>` es el
// archivo tal cual (el que compila y prueba check-cpp) y
// `descargas/<ejercicio>/corchetes/<archivo>`, su vista con corchetes, solo si
// cambia. El bloque de código los enlaza con `<a download>`.
//
// Se publican los de todos los ejercicios de cpp/ (su código ya es público en el
// repositorio). Un test de dist/ comprueba que cada archivo es idéntico byte a
// byte al de cpp/ o a la salida del conversor. Si el diagrama o el núcleo de un
// ejercicio no coinciden con sus .h, el build se detiene aquí.

import type { APIRoute, GetStaticPaths } from 'astro';
import {
  comprobarDeclaraciones,
  leerArchivo,
  leerMeta,
  listarEjercicios,
} from '../../lib/ejercicios-cpp.ts';
import { aCorchetes } from '../../lib/notacion-cpp.ts';
import { rutaDescarga, type Notacion } from '../../lib/notacion.ts';

// Astro exige props indexables.
interface Props {
  readonly [clave: string]: unknown;
  readonly contenido: string;
}

export const getStaticPaths = (() => {
  const rutas: { params: { archivo: string }; props: Props }[] = [];
  for (const ejercicio of listarEjercicios()) {
    // Todo ejercicio publicado tiene diagrama y núcleo coherentes con sus .h.
    comprobarDeclaraciones(ejercicio);
    for (const archivo of leerMeta(ejercicio).archivos) {
      const punteros = leerArchivo(ejercicio, archivo);
      const corchetes = aCorchetes(punteros);
      const versiones: [Notacion, string][] = [['punteros', punteros]];
      if (corchetes !== punteros) versiones.push(['corchetes', corchetes]);
      for (const [notacion, contenido] of versiones) {
        // La ruta interna empieza con «descargas/»: el parámetro es lo que sigue.
        const completa = rutaDescarga(ejercicio, notacion, archivo);
        rutas.push({
          params: { archivo: completa.slice('descargas/'.length) },
          props: { contenido },
        });
      }
    }
  }
  return rutas;
}) satisfies GetStaticPaths;

export const GET: APIRoute<Props> = ({ props }) =>
  new Response(props.contenido, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
