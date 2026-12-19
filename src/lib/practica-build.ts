// Lo que el build prepara para corregir la práctica (src/lib/practica.ts): las
// respuestas aceptadas ya normalizadas en las dos notaciones. Solo procesa código
// del repositorio; la isla nunca importa esto (ni el conversor).

import { conVariantes, esperadasDeVistas, type EsperadaConSangria } from './huecos-vivos.ts';
import { aCorchetes, convertirExpresiones, ErrorNotacion } from './notacion-cpp.ts';
import { normalizar } from './practica.ts';

/** Formas aceptadas de un fragmento: tal cual (punteros), con corchetes y con nullptr. */
export function formasAceptadas(fragmento: string): string[] {
  const formas = [normalizar(fragmento)];
  try {
    formas.push(normalizar(convertirExpresiones(fragmento)));
  } catch (e) {
    // Un hueco puede ser un pedazo de expresión («*(a»): entonces solo vale tal cual.
    if (!(e instanceof ErrorNotacion)) throw e;
  }
  return conVariantes(formas);
}

/** Líneas esperadas de un archivo para el nivel 3, en las dos notaciones. */
export function lineasEsperadas(archivo: string): EsperadaConSangria[] {
  return esperadasDeVistas(archivo, aCorchetes(archivo));
}
