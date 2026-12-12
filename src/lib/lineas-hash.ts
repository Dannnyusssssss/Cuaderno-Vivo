// Líneas de TablaHash.cpp (encadenamiento) y TablaLineal.cpp (sondeo lineal) de
// la 2.3 que corresponden a cada nombre de línea del motor de la tabla hash
// (LINEAS_HASH). Como en lineas-busqueda.ts, se calculan en el build a partir del
// archivo real: el bloque vivo escribe bajo el mensaje la línea que corre de
// verdad, con su archivo, su número y en las dos notaciones.
//
// Cada nombre se busca dentro de su método (el constructor, insertar o buscar)
// por el texto exacto del código, sin el comentario final; si el mismo código
// aparece dos veces en el método (los dos return -1; de TablaLineal::buscar), se
// distingue por la línea de encima. Si el código cambia y un nombre deja de
// aparecer exactamente una vez, el build se detiene.

import { LINEAS_HASH, type MetodoHash } from '../engines/hash.ts';
import { leerArchivo } from './ejercicios-cpp.ts';
import { codigoSinComentario, type LineaOrdenamiento } from './lineas-ordenamiento.ts';
import { aCorchetes } from './notacion-cpp.ts';

export const RUTA_HASH = 'estructura-de-datos/2-3-busqueda/tabla-hash';

export const ARCHIVO_HASH: Readonly<Record<MetodoHash, string>> = {
  encadenamiento: 'TablaHash.cpp',
  sondeo: 'TablaLineal.cpp',
};

const CLASE: Readonly<Record<MetodoHash, string>> = {
  encadenamiento: 'TablaHash',
  sondeo: 'TablaLineal',
};

interface Busqueda {
  /** El método de la clase donde está la línea (el constructor se llama como la clase). */
  readonly funcion: string;
  readonly codigo: string;
  /** El código de la línea de encima, si el mismo código se repite en el método. */
  readonly tras?: string;
}

const CODIGO: Readonly<Record<MetodoHash, Readonly<Record<string, Busqueda>>>> = {
  encadenamiento: {
    vacia: { funcion: 'TablaHash', codigo: '*(tabla + i) = NULL;' },
    hash: { funcion: 'insertar', codigo: 'int pos = hash(x);' },
    // El paso que engancha el nodo muestra la línea que lo deja en la cabeza.
    enlaza: { funcion: 'insertar', codigo: '*(tabla + pos) = nuevo;' },
    busca: { funcion: 'buscar', codigo: 'Nodo* aux = *(tabla + hash(x));' },
    avanza: { funcion: 'buscar', codigo: 'aux = aux->getSig();' },
    ret: { funcion: 'buscar', codigo: 'return true;' },
    fin: { funcion: 'buscar', codigo: 'return false;' },
  },
  sondeo: {
    vacia: { funcion: 'TablaLineal', codigo: '*(tabla + i) = -1;' },
    hash: { funcion: 'insertar', codigo: 'int pos = hash(x);' },
    sigue: { funcion: 'insertar', codigo: 'pos = (pos + 1) % m;' },
    guarda: { funcion: 'insertar', codigo: '*(tabla + pos) = x;' },
    llena: { funcion: 'insertar', codigo: 'return false;' },
    busca: { funcion: 'buscar', codigo: 'int pos = hash(x);' },
    salta: { funcion: 'buscar', codigo: 'pos = (pos + 1) % m;' },
    vacio: { funcion: 'buscar', codigo: 'return -1;', tras: 'if (*(tabla + pos) == -1)' },
    ret: { funcion: 'buscar', codigo: 'return pos;' },
    fin: { funcion: 'buscar', codigo: 'return -1;', tras: '}' },
  },
};

/**
 * Las líneas del archivo del método para cada nombre que usa su motor. Lanza (y
 * detiene el build) si falta un método, si un nombre del motor no tiene búsqueda
 * o si su código no aparece exactamente una vez en su método. `texto` sirve a los
 * tests para probar un archivo cambiado.
 */
export function lineasDeHash(
  metodo: MetodoHash,
  texto: string = leerArchivo(RUTA_HASH, ARCHIVO_HASH[metodo]),
): LineaOrdenamiento[] {
  const archivo = ARCHIVO_HASH[metodo];
  const clase = CLASE[metodo];
  const lineas = texto.split('\n');
  const conCorchetes = aCorchetes(texto).split('\n');
  const codigos = lineas.map(codigoSinComentario);
  const error = (detalle: string) => new Error(`${archivo}: ${detalle}`);

  /** Índices (desde 0) de las líneas del cuerpo del método, sin la cabecera. */
  const cuerpo = (funcion: string): number[] => {
    const cabecera = `${clase}::${funcion}(`;
    const inicios = lineas
      .map((l, n) => (/^\S/.test(l) && l.includes(cabecera) ? n : -1))
      .filter((n) => n !== -1);
    const [inicio] = inicios;
    if (inicio === undefined || inicios.length !== 1) {
      throw error(`el método ${cabecera}) aparece ${String(inicios.length)} veces y debe ser 1.`);
    }
    const fin = lineas.findIndex((l, n) => n > inicio && l.trimEnd() === '}');
    if (fin === -1) throw error(`el método ${cabecera}) no se cierra.`);
    return Array.from({ length: fin - inicio - 1 }, (_, k) => inicio + 1 + k);
  };

  const nombres: readonly string[] = LINEAS_HASH[metodo];
  return nombres.map((nombre) => {
    const busqueda = CODIGO[metodo][nombre];
    if (busqueda === undefined) throw error(`el motor usa «${nombre}» y no tiene línea.`);
    const { funcion, codigo, tras } = busqueda;
    const halladas = cuerpo(funcion).filter(
      (n) => codigos[n] === codigo && (tras === undefined || codigos[n - 1] === tras),
    );
    const [elegida] = halladas;
    if (elegida === undefined || halladas.length !== 1) {
      throw error(
        `«${nombre}» busca «${codigo}» una sola vez en ${funcion} y aparece ${String(halladas.length)}.`,
      );
    }
    return {
      nombre,
      numero: elegida + 1,
      punteros: codigos[elegida] ?? '',
      corchetes: codigoSinComentario(conCorchetes[elegida] ?? ''),
    };
  });
}
