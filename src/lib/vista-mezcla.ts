// Qué se dibuja en un paso de las cintas de mezcla (DESIGN.md §5, «Cintas de
// mezcla»; D7 del Hito 6). Lógica pura compartida por el build
// (CintasMezcla.astro, EscenaCintas.astro) y la isla (islands/mezcla.ts), para
// que los dos codifiquen igual cada estado. Nada depende solo del color: cada
// estado tiene su trazo, la celda que se lee o se escribe lleva «↑» y la línea de
// variables escribe qué lee o escribe cada archivo.

import { plural } from '../engines/lista-numeros.ts';
import { CINTAS, type Cinta, type PasoMezcla } from '../engines/mezcla.ts';

export type EstadoCeldaCinta = 'normal' | 'lee' | 'escribe' | 'hecha' | 'vacia';

export interface CeldaCinta {
  /** null = celda por llenar (el archivo todavía no llega ahí). */
  readonly valor: number | null;
  readonly estado: EstadoCeldaCinta;
  /** Lo que se escribe en la celda: el número, o «·» (transparente) si está por llenar. */
  readonly texto: string;
  /** «↑» bajo la celda que se lee o se escribe; si no, vacío. */
  readonly marca: string;
}

export interface TramoVista {
  readonly celdas: readonly CeldaCinta[];
  /** El tramo que se está escribiendo (caja discontinua). */
  readonly abierto: boolean;
}

export interface CintaVista {
  readonly nombre: Cinta;
  readonly tramos: readonly TramoVista[];
  /** Texto de la cinta para el lector de pantalla. */
  readonly descripcion: string;
}

export interface VistaMezcla {
  readonly cintas: readonly CintaVista[];
  /** «F1 lee el 12 · F2 lee el 33 · F escribe el 12 · t = 2 · tramo = 1». */
  readonly variables: string;
}

export const LEYENDA_CINTAS: readonly string[] = [
  'caja: un tramo ordenado',
  'caja discontinua de color: el tramo que se escribe',
  'celda con resaltador y ↑: la que se lee o se escribe',
  'celda discontinua: ya leída',
  'celda punteada: por llenar',
];

/** Variables del motor que no van en la línea: n lo dice el primer mensaje; la pasada, la cuenta. */
const SIN_MOSTRAR = new Set(['n', 'pasada']);

function estadoCelda(
  valor: number | null,
  i: number,
  c: PasoMezcla['cintas'][Cinta],
): EstadoCeldaCinta {
  if (valor === null) return 'vacia';
  if (c.escribe === i) return 'escribe';
  if (c.lee === i) return 'lee';
  if (i < c.leidas) return 'hecha';
  return 'normal';
}

/** «5 12 | 2 19», «5 7 12 y 1 por llenar | 4 por llenar» o «vacía». */
function describir(nombre: Cinta, tramos: readonly (readonly (number | null)[])[]): string {
  if (tramos.length === 0) return `${nombre}: vacía.`;
  const partes = tramos.map((t) => {
    const escritos = t.filter((v): v is number => v !== null);
    const faltan = t.length - escritos.length;
    if (faltan === 0) return escritos.join(' ');
    const resto = `${String(faltan)} por llenar`;
    return escritos.length === 0 ? resto : `${escritos.join(' ')} y ${resto}`;
  });
  return `${nombre}, ${plural(tramos.length, 'tramo', 'tramos')}: ${partes.join(' | ')}.`;
}

/** Una cinta del paso, partida en sus tramos. */
export function vistaCinta(paso: PasoMezcla, nombre: Cinta): CintaVista {
  const c = paso.cintas[nombre];
  let i = 0;
  const tramos = c.tramos.map((t, k) => ({
    abierto: c.abierto === k,
    celdas: t.map((valor) => {
      const estado = estadoCelda(valor, i, c);
      const celda = {
        valor,
        estado,
        texto: valor === null ? '·' : String(valor),
        marca: estado === 'lee' || estado === 'escribe' ? '↑' : '',
      };
      i++;
      return celda;
    }),
  }));
  return { nombre, tramos, descripcion: describir(nombre, c.tramos) };
}

/** El valor de la celda `i` de la cinta (contando desde el principio), o null. */
function valorEn(paso: PasoMezcla, nombre: Cinta, i: number | null): number | null {
  if (i === null) return null;
  return paso.cintas[nombre].tramos.flat()[i] ?? null;
}

/** Lo que se dibuja en un paso de las cintas. */
export function vistaMezcla(paso: PasoMezcla): VistaMezcla {
  const acciones: string[] = [];
  for (const nombre of CINTAS) {
    const c = paso.cintas[nombre];
    const leido = valorEn(paso, nombre, c.lee);
    if (leido !== null) acciones.push(`${nombre} lee el ${String(leido)}`);
  }
  for (const nombre of CINTAS) {
    const escrito = valorEn(paso, nombre, paso.cintas[nombre].escribe);
    if (escrito !== null) acciones.push(`${nombre} escribe el ${String(escrito)}`);
  }
  const variables = Object.entries(paso.variables)
    .filter(([nombre]) => !SIN_MOSTRAR.has(nombre))
    .map(([nombre, valor]) => `${nombre} = ${String(valor)}`);
  return {
    cintas: CINTAS.map((nombre) => vistaCinta(paso, nombre)),
    variables: [...acciones, ...variables].join(' · '),
  };
}

/** «Paso k de N · pasada p de P» (DESIGN.md §5); sin pasadas, «Paso k de N · sin pasadas». */
export function textoCuentaMezcla(k: number, total: number, paso: PasoMezcla): string {
  const cuenta = `Paso ${String(k)} de ${String(total)}`;
  return paso.pasadas === 0
    ? `${cuenta} · sin pasadas`
    : `${cuenta} · pasada ${String(paso.pasada)} de ${String(paso.pasadas)}`;
}
