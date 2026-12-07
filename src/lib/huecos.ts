// Archivos de huecos (DOMAIN.md §9): `<archivo>.huecos` junto al archivo real de
// cpp/, con `⟦…⟧` (hueco del nivel 1) y `⟪…⟫` (hueco del nivel 2). Sin las marcas
// debe ser idéntico al archivo real: así lo que se practica es lo que se compila.
// No se compila ni se publica; lo leen el build (componente Huecos) y check-cpp.
//
// Solo procesa archivos del repositorio. Recorrido lineal; cualquier forma rara
// (marca sin cerrar, anidada, que cruza de línea, hueco vacío o largo) es un
// error que detiene el build con su línea.

import { lineasResaltadas, sangriaDe, type Fragmento } from './lineas-cpp.ts';
import { normalizar } from './practica.ts';
import { TOPES_PRACTICA } from './validation.ts';

export type Segmento =
  | { readonly tipo: 'texto'; readonly texto: string }
  | { readonly tipo: 'hueco'; readonly nivel: 1 | 2; readonly respuesta: string };

export interface ArchivoHuecos {
  /** Una lista de segmentos por línea. */
  readonly lineas: readonly (readonly Segmento[])[];
  /** Cuántos huecos hay de cada nivel. */
  readonly cantidad: { readonly 1: number; readonly 2: number };
}

const MARCAS = {
  '⟦': { cierre: '⟧', nivel: 1 },
  '⟪': { cierre: '⟫', nivel: 2 },
} as const;
const CIERRES = new Set(['⟧', '⟫']);

export class ErrorHuecos extends Error {
  override name = 'ErrorHuecos';
}

/** Lee un archivo de huecos; lanza ErrorHuecos ante cualquier marca mal puesta. */
export function leerHuecos(texto: string): ArchivoHuecos {
  const cantidad = { 1: 0, 2: 0 };
  const lineas = texto
    .replace(/\n$/, '')
    .split('\n')
    .map((linea, n) => {
      const segmentos: Segmento[] = [];
      let suelto = '';
      let abierta: (typeof MARCAS)[keyof typeof MARCAS] | undefined;
      let respuesta = '';
      for (const c of linea) {
        if (abierta !== undefined) {
          if (c === abierta.cierre) {
            // Vacío o solo comentario: nunca se podría acertar.
            if (normalizar(respuesta) === '') {
              throw new ErrorHuecos(`línea ${String(n + 1)}: hueco vacío (o solo un comentario).`);
            }
            if (respuesta.length > TOPES_PRACTICA.hueco.caracteres) {
              throw new ErrorHuecos(`línea ${String(n + 1)}: hueco de más de 120 caracteres.`);
            }
            segmentos.push({ tipo: 'hueco', nivel: abierta.nivel, respuesta });
            cantidad[abierta.nivel] += 1;
            abierta = undefined;
            respuesta = '';
          } else if (c in MARCAS || CIERRES.has(c)) {
            throw new ErrorHuecos(`línea ${String(n + 1)}: marcas de hueco anidadas o cruzadas.`);
          } else {
            respuesta += c;
          }
          continue;
        }
        if (c in MARCAS) {
          if (suelto !== '') segmentos.push({ tipo: 'texto', texto: suelto });
          suelto = '';
          abierta = MARCAS[c as keyof typeof MARCAS];
        } else if (CIERRES.has(c)) {
          throw new ErrorHuecos(`línea ${String(n + 1)}: «${c}» sin su apertura.`);
        } else {
          suelto += c;
        }
      }
      if (abierta !== undefined) {
        throw new ErrorHuecos(
          `línea ${String(n + 1)}: un hueco sin cerrar (no puede cruzar de línea).`,
        );
      }
      if (suelto !== '') segmentos.push({ tipo: 'texto', texto: suelto });
      return segmentos;
    });
  if (cantidad[1] === 0) {
    throw new ErrorHuecos('no hay ningún hueco del nivel 1 (⟦…⟧).');
  }
  return { lineas, cantidad };
}

/** El texto sin las marcas: debe ser idéntico al archivo real. */
export function sinMarcas(archivo: ArchivoHuecos): string {
  return archivo.lineas
    .map((segmentos) => segmentos.map((s) => (s.tipo === 'texto' ? s.texto : s.respuesta)).join(''))
    .join('\n');
}

/**
 * Lee el archivo de huecos y exige que, sin marcas, sea el archivo real (salvo el
 * salto de línea final). Devuelve los huecos o lanza con la primera línea distinta.
 */
export function huecosDe(textoHuecos: string, textoReal: string): ArchivoHuecos {
  const archivo = leerHuecos(textoHuecos);
  const limpio = sinMarcas(archivo);
  const real = textoReal.replace(/\n$/, '');
  if (limpio !== real) {
    const a = limpio.split('\n');
    const b = real.split('\n');
    let i = 0;
    while (i < a.length && a[i] === b[i]) i += 1;
    throw new ErrorHuecos(
      `línea ${String(i + 1)}: sin las marcas no coincide con el archivo real («${a[i] ?? '(fin)'}» frente a «${b[i] ?? '(fin)'}»).`,
    );
  }
  return archivo;
}

/** Un tramo de una línea con huecos, ya con su color (las clases `c-…` del tokenizador). */
export type ParteColor =
  | { readonly tipo: 'texto'; readonly piezas: readonly Fragmento[] }
  | {
      readonly tipo: 'hueco';
      readonly nivel: 1 | 2;
      readonly respuesta: string;
      readonly piezas: readonly Fragmento[];
    };

/** Una línea del archivo con huecos, con color y su sangría colgante (lineas-cpp.ts). */
export interface LineaColor {
  readonly partes: readonly ParteColor[];
  readonly sangria: number;
}

/**
 * Las líneas del archivo con huecos, con color. El color sale de tokenizar el
 * archivo entero (con las respuestas en su sitio), no cada tramo suelto: así un
 * comentario o una cadena que rodean un hueco conservan su color. Después se
 * corta cada línea en los mismos tramos que sus segmentos; concatenar las piezas
 * de una línea da la línea tal cual.
 */
export function lineasConColor(archivo: ArchivoHuecos): LineaColor[] {
  const resaltadas = lineasResaltadas(sinMarcas(archivo));
  return archivo.lineas.map((segmentos, n) => {
    // Una cola de fragmentos de la línea que se va consumiendo por longitud.
    const cola = [...(resaltadas[n] ?? [])];
    const tomar = (largo: number): Fragmento[] => {
      const piezas: Fragmento[] = [];
      let falta = largo;
      while (falta > 0) {
        const f = cola.shift();
        if (f === undefined) throw new ErrorHuecos(`línea ${String(n + 1)}: color descuadrado.`);
        if (f.texto.length <= falta) {
          piezas.push(f);
          falta -= f.texto.length;
        } else {
          piezas.push({ texto: f.texto.slice(0, falta), clase: f.clase });
          cola.unshift({ texto: f.texto.slice(falta), clase: f.clase });
          falta = 0;
        }
      }
      return piezas;
    };
    const partes = segmentos.map((s): ParteColor => {
      if (s.tipo === 'texto') return { tipo: 'texto', piezas: tomar(s.texto.length) };
      return {
        tipo: 'hueco',
        nivel: s.nivel,
        respuesta: s.respuesta,
        piezas: tomar(s.respuesta.length),
      };
    });
    return { partes, sangria: sangriaDe(resaltadas[n] ?? []) };
  });
}
