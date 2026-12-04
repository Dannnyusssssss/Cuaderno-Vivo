// Plugin de compilación del MDX (satteri, `mdastPlugins`, después del registro
// cerrado): revisa <Clave> y <Critico> (src/lib/claves.ts) y detiene el build,
// con el archivo y cada línea, si algo no cumple. Si todo está bien, añade al
// final de cada subtema con claves la lista «Claves de este subtema»: HTML del
// build, sin JS, que se ve en Completo y Esencial y se imprime.

import { fileURLToPath } from 'node:url';
import type { SatteriProcessorOptions } from '@astrojs/markdown-satteri';
import {
  listaDeClaves,
  mensajeDeProblemasClaves,
  revisarClaves,
  type NodoClaves,
} from '../lib/claves.ts';

type PluginMdast = NonNullable<SatteriProcessorOptions['mdastPlugins']>[number];

export const clavesSubtema = {
  name: 'claves-subtema',
  // Pide las posiciones para poder informar la línea.
  options: { position: true },
  before: (raiz, contexto) => {
    const arbol = raiz as unknown as NodoClaves;
    const { problemas, secciones } = revisarClaves(arbol);
    if (problemas.length > 0) {
      const ruta =
        contexto.fileURL === undefined ? '(archivo MDX)' : fileURLToPath(contexto.fileURL);
      throw new Error(mensajeDeProblemasClaves(ruta, problemas));
    }
    for (const seccion of secciones) {
      // Los nodos generados son nodos propios de mdast (`data.hName`) con texto y
      // código: el procesador los acepta tal cual y escapa su texto.
      const lista = listaDeClaves(seccion.claves) as unknown as Parameters<
        typeof contexto.appendChild
      >[1];
      const destino = seccion.antesDe === null ? undefined : raiz.children[seccion.antesDe];
      if (destino === undefined) contexto.appendChild(raiz, lista);
      else contexto.insertBefore(destino, lista);
    }
  },
} satisfies PluginMdast;
