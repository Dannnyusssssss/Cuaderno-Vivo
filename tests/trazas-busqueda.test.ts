// Práctica de la 2.3: las trazas de búsqueda y de hash (src/engines/trazas/
// busqueda.ts), cuya respuesta sale de los motores y cuya línea sale de los mapas
// de Busqueda.cpp y TablaLineal.cpp, comparadas además con réplicas fieles del
// C++; los síntomas que cuentan los dos «Encuentra el bug», recalculados con una
// réplica del C++ con el fallo; las cifras del quiz y de las tarjetas; y que las
// trazas no adelanten la línea de un bug (la teoría y el frontmatter los vigila
// comparacion-busqueda.test.ts).

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { prepararTraza, TRAZAS } from '../src/engines/trazas/index.ts';
import {
  pasoTrasEjecucion,
  prepararDefinicionBusqueda,
  prepararDefinicionHash,
  type DefinicionTrazaBusqueda,
  type DefinicionTrazaHash,
  type PreguntaTrazaBusqueda,
} from '../src/engines/trazas/busqueda.ts';
import { pasosBusqueda } from '../src/engines/busqueda.ts';
import { pasosHash } from '../src/engines/hash.ts';
import { leerArchivo } from '../src/lib/ejercicios-cpp.ts';
import { lineasDeBusqueda } from '../src/lib/lineas-busqueda.ts';
import { lineasDeHash } from '../src/lib/lineas-hash.ts';

const DIR = 'estructura-de-datos/2-3-busqueda';
const BUSQUEDA = leerArchivo(`${DIR}/busqueda`, 'Busqueda.cpp').split('\n');
const TABLA_HASH = leerArchivo(`${DIR}/tabla-hash`, 'TablaHash.cpp').split('\n');
const MDX = readFileSync('src/content/unidades/estructura-de-datos/2-3-busqueda.mdx', 'utf8');
const [, FRENTE_MDX = ''] = MDX.split(/^---\s*$/m);
const FRENTE = FRENTE_MDX.replace(/\s+/g, ' ');

type Variables = Readonly<Record<string, number>>;
interface Evento {
  readonly linea: number;
  readonly v: Variables;
}

/**
 * Réplica de Busqueda::binaria (líneas 10–22), con `bug` la línea 12 es
 * `while (izq < der)`. Anota, después de cada línea con return o asignación de
 * izq/der, lo que valen las variables, y cuenta las celdas comparadas con x.
 */
function binaria(a: readonly number[], x: number, bug = false) {
  const eventos: Evento[] = [];
  let izq = 0;
  let der = a.length - 1;
  let med = -1;
  let comparaciones = 0;
  const anota = (linea: number) => eventos.push({ linea, v: { izq, der, med, comparaciones } });
  anota(11);
  while (bug ? izq < der : izq <= der) {
    med = Math.floor((izq + der) / 2);
    comparaciones += 1;
    const v = a[med] ?? Number.NaN;
    if (v === x) {
      anota(15);
      return { resultado: med, eventos };
    }
    if (v < x) {
      izq = med + 1;
      anota(17);
    } else {
      der = med - 1;
      anota(19);
    }
  }
  anota(21);
  return { resultado: -1, eventos };
}

/** Réplica de Busqueda::secuencial (líneas 3–8): i y las celdas comparadas con x. */
function secuencial(a: readonly number[], x: number) {
  const eventos: Evento[] = [];
  for (let i = 0; i < a.length; i++) {
    eventos.push({ linea: 5, v: { i, comparaciones: i + 1 } });
    if (a[i] === x) {
      eventos.push({ linea: 6, v: { i, comparaciones: i + 1 } });
      return eventos;
    }
  }
  eventos.push({ linea: 7, v: { comparaciones: a.length } });
  return eventos;
}

/** Réplica de Busqueda::binariaRec; devuelve el resultado y la profundidad máxima de la pila. */
function binariaRec(a: readonly number[], izq: number, der: number, x: number, prof = 1): number[] {
  if (izq > der) return [-1, prof];
  const med = Math.floor((izq + der) / 2);
  const v = a[med] ?? Number.NaN;
  if (v === x) return [med, prof];
  if (v < x) return binariaRec(a, med + 1, der, x, prof + 1);
  return binariaRec(a, izq, med - 1, x, prof + 1);
}

/** Réplica de TablaLineal (insertar y buscar), con pos después de cada línea que la usa. */
function sondeo(m: number, claves: readonly number[], x: number) {
  const tabla: number[] = Array.from({ length: m }, () => -1);
  const eventos: Evento[] = [];
  let comparaciones = 0;
  for (const clave of claves) {
    let pos = clave % m;
    eventos.push({ linea: 22, v: { pos } });
    let guardada = false;
    for (let k = 0; k < m && !guardada; k++) {
      if (tabla[pos] === -1) {
        tabla[pos] = clave;
        eventos.push({ linea: 25, v: { pos, clave } });
        guardada = true;
      } else {
        pos = (pos + 1) % m;
        eventos.push({ linea: 28, v: { pos } });
      }
    }
    if (!guardada) eventos.push({ linea: 30, v: {} });
  }
  let pos = x % m;
  eventos.push({ linea: 34, v: { pos, comparaciones } });
  for (let k = 0; k < m; k++) {
    if (tabla[pos] === -1) {
      eventos.push({ linea: 37, v: { pos, comparaciones } });
      return { tabla, eventos, resultado: -1 };
    }
    comparaciones += 1;
    if (tabla[pos] === x) {
      eventos.push({ linea: 39, v: { pos, comparaciones } });
      return { tabla, eventos, resultado: pos };
    }
    pos = (pos + 1) % m;
    eventos.push({ linea: 40, v: { pos, comparaciones } });
  }
  eventos.push({ linea: 42, v: { comparaciones } });
  return { tabla, eventos, resultado: -1 };
}

/**
 * Réplica de TablaHash (insertar y buscar, líneas 30–45): pos en insertar, la
 * lista de la casilla tras enlazar (de la cabeza al final) y los nodos
 * comparados con x en buscar.
 */
function encadenamientoPasos(m: number, claves: readonly number[], x: number) {
  const listas: number[][] = Array.from({ length: m }, () => []);
  const eventos: (Evento & { readonly lista?: readonly number[] })[] = [];
  for (const clave of claves) {
    const pos = clave % m;
    eventos.push({ linea: 31, v: { pos } });
    const lista = [clave, ...(listas[pos] ?? [])];
    listas[pos] = lista;
    eventos.push({ linea: 34, v: { pos }, lista });
  }
  let comparaciones = 0;
  eventos.push({ linea: 38, v: { comparaciones } });
  for (const dato of listas[x % m] ?? []) {
    comparaciones += 1;
    if (dato === x) {
      eventos.push({ linea: 41, v: { comparaciones } });
      return eventos;
    }
    eventos.push({ linea: 42, v: { comparaciones } });
  }
  eventos.push({ linea: 44, v: { comparaciones } });
  return eventos;
}

/** Réplica de TablaHash; con `bug`, la línea 33 es `nuevo->setSig(NULL);`. */
function encadenamiento(m: number, claves: readonly number[], bug = false) {
  // Cada casilla, de la cabeza al final.
  let listas: number[][] = Array.from({ length: m }, () => []);
  for (const clave of claves) {
    const pos = clave % m;
    const cabeza = listas[pos] ?? [];
    listas = listas.map((l, i) => (i === pos ? (bug ? [clave] : [clave, ...cabeza]) : l));
  }
  const buscar = (x: number) => (listas[x % m] ?? []).includes(x);
  return { listas, buscar };
}

/** Lo que vale la variable tras la `vez`-ésima ejecución de la línea, en la réplica. */
const tras = (eventos: readonly Evento[], linea: number, vez = 1, variable: string) =>
  eventos.filter((e) => e.linea === linea)[vez - 1]?.v[variable];

const errores = (id: keyof typeof TRAZAS, k: number): string[] => {
  const def = TRAZAS[id];
  const p = def.preguntas[k];
  if (p === undefined || !('errores' in p)) throw new Error('falta la pregunta');
  return p.errores.map((e) => e.respuesta);
};

describe('trazas de búsqueda y de hash', () => {
  const binTramo = [3, 8, 11, 15, 19, 24, 30, 36, 41, 47, 52, 60];
  const sondeoClaves = [12, 5, 19, 9, 26];

  it('cada traza se prepara', () => {
    const ids = Object.entries(TRAZAS)
      .filter(([, d]) => 'busqueda' in d || 'hash' in d)
      .map(([id]) => id);
    expect(ids).toEqual(['busqueda-binaria-tramo', 'hash-sondeo-ruta']);
    for (const id of ids) {
      expect(prepararTraza(id as keyof typeof TRAZAS).preguntas.length).toBeGreaterThan(0);
    }
  });

  it('binaria: texto, respuesta y código mostrado, iguales al motor y a la réplica del C++', () => {
    const t = prepararTraza('busqueda-binaria-tramo');
    expect(t.codigo).toEqual({
      tipo: 'archivo',
      ejercicio: `${DIR}/busqueda`,
      archivo: 'Busqueda.cpp',
      desde: 10,
      hasta: 22,
    });
    expect(BUSQUEDA[9]?.startsWith('int Busqueda::binaria(')).toBe(true);
    expect(BUSQUEDA[21]).toBe('}');
    expect(t.preguntas.map((p) => [p.texto, p.respuesta])).toEqual([
      ['Después de la línea 17: ¿cuánto vale izq?', '6'],
      ['Después de la línea 17 (la vez 2): ¿cuánto vale izq?', '9'],
      ['Después de la línea 19: ¿cuánto vale der?', '9'],
      ['Después de la línea 21: ¿con cuántas celdas se comparó x hasta ahí?', '4'],
    ]);
    const { eventos, resultado } = binaria(binTramo, 44);
    expect(resultado).toBe(-1);
    expect(t.preguntas.map((p) => p.respuesta)).toEqual([
      String(tras(eventos, 17, 1, 'izq')),
      String(tras(eventos, 17, 2, 'izq')),
      String(tras(eventos, 19, 1, 'der')),
      String(tras(eventos, 21, 1, 'comparaciones')),
    ]);
    // Las líneas preguntadas son las del mapa del motor.
    const nombre = (n: number) => lineasDeBusqueda('binaria').find((l) => l.numero === n)?.nombre;
    expect(TRAZAS['busqueda-binaria-tramo'].preguntas.map((p) => nombre(p.despuesDeLinea))).toEqual(
      ['izq', 'izq', 'der', 'fin'],
    );
    expect(pasosBusqueda('binaria', binTramo, 44).at(-1)?.comparaciones).toBe(4);
  });

  it('binaria: las variables tras cada línea cuadran con la réplica en todas las listas chicas', () => {
    // Todas las listas ordenadas de 1 a 6 números sobre {0..3}, con x de -1 a 4.
    const listas: number[][] = [];
    const generar = (prefijo: number[], n: number) => {
      if (prefijo.length === n) {
        listas.push(prefijo);
        return;
      }
      for (let v = prefijo.at(-1) ?? 0; v <= 3; v++) generar([...prefijo, v], n);
    };
    for (let n = 1; n <= 6; n++) generar([], n);
    let preguntas = 0;
    for (const lista of listas) {
      for (let x = -1; x <= 4; x++) {
        const { eventos } = binaria(lista, x);
        // Una pregunta por cada ejecución de cada línea y cada variable, en una sola definición.
        const esperadas: string[] = [];
        const def: DefinicionTrazaBusqueda = {
          ...TRAZAS['busqueda-binaria-tramo'],
          entrada: lista,
          buscado: x,
          preguntas: [11, 15, 17, 19, 21].flatMap((linea) =>
            eventos
              .filter((e) => e.linea === linea)
              .flatMap((_, k) =>
                ([15, 17, 19].includes(linea)
                  ? (['izq', 'der', 'med', 'comparaciones'] as const)
                  : (['izq', 'der', 'comparaciones'] as const)
                ).map((variable) => {
                  esperadas.push(String(tras(eventos, linea, k + 1, variable)));
                  return {
                    despuesDeLinea: linea,
                    vez: k + 1,
                    consulta:
                      variable === 'comparaciones'
                        ? ({ tipo: 'comparaciones' } as const)
                        : ({ tipo: 'valor', variable } as const),
                    pista: 'p',
                  };
                }),
              ),
          ),
        };
        const respuestas = prepararDefinicionBusqueda(def, 'exhaustiva').preguntas.map(
          (q) => q.respuesta,
        );
        expect(respuestas, `${lista.join(' ')} / ${String(x)}`).toEqual(esperadas);
        preguntas += respuestas.length;
      }
    }
    expect(preguntas).toBeGreaterThan(5000);
    // med vive dentro del while: tras el return -1 ya no tiene valor.
    expect(() =>
      prepararDefinicionBusqueda(
        {
          ...TRAZAS['busqueda-binaria-tramo'],
          preguntas: [
            { despuesDeLinea: 21, consulta: { tipo: 'valor', variable: 'med' }, pista: 'p' },
          ],
        },
        'sin med',
      ),
    ).toThrow(/todavía no tiene valor/);
  });

  it('sondeo: texto, respuesta y código mostrado, iguales al motor y a la réplica del C++', () => {
    const t = prepararTraza('hash-sondeo-ruta');
    expect(t.codigo).toEqual({
      tipo: 'archivo',
      ejercicio: `${DIR}/tabla-hash`,
      archivo: 'TablaLineal.cpp',
      desde: 21,
      hasta: 43,
    });
    expect(t.preguntas.map((p) => [p.texto, p.respuesta])).toEqual([
      ['Después de la línea 28 (la vez 3): ¿cuánto vale pos?', '0'],
      ['Después de la línea 25 (la vez 5): ¿cuánto vale pos?', '1'],
      ['Después de la línea 39: ¿con cuántas claves se comparó x hasta ahí?', '4'],
    ]);
    const r = sondeo(7, sondeoClaves, 26);
    expect(r.tabla).toEqual([19, 26, 9, -1, -1, 12, 5]);
    expect(r.resultado).toBe(1);
    expect(t.preguntas.map((p) => p.respuesta)).toEqual([
      String(tras(r.eventos, 28, 3, 'pos')),
      String(tras(r.eventos, 25, 5, 'pos')),
      String(tras(r.eventos, 39, 1, 'comparaciones')),
    ]);
    const nombre = (n: number) => lineasDeHash('sondeo').find((l) => l.numero === n)?.nombre;
    expect(TRAZAS['hash-sondeo-ruta'].preguntas.map((p) => nombre(p.despuesDeLinea))).toEqual([
      'sigue',
      'guarda',
      'ret',
    ]);
  });

  it('sondeo: pos y comparaciones tras cada línea cuadran con la réplica en tablas al azar', () => {
    let semilla = 7;
    const azar = (n: number) => {
      semilla = (semilla * 1103515245 + 12345) % 2147483648;
      return semilla % n;
    };
    let preguntas = 0;
    for (let caso = 0; caso < 300; caso++) {
      const m = ([5, 7, 11] as const)[azar(3)] ?? 7;
      const claves = Array.from({ length: 1 + azar(12) }, () => azar(4) * m + azar(m));
      const x = azar(3) === 0 ? (claves[0] ?? 0) : azar(60);
      const r = sondeo(m, claves, x);
      const esperadas: string[] = [];
      const def: DefinicionTrazaHash = {
        ...TRAZAS['hash-sondeo-ruta'],
        m,
        claves,
        buscada: x,
        preguntas: [22, 25, 28, 34, 37, 39, 40].flatMap((linea) =>
          r.eventos
            .filter((e) => e.linea === linea)
            .flatMap((_, k) =>
              (linea >= 34 ? ['pos', 'comparaciones'] : ['pos']).map((variable) => {
                esperadas.push(String(tras(r.eventos, linea, k + 1, variable)));
                return {
                  despuesDeLinea: linea,
                  vez: k + 1,
                  consulta:
                    variable === 'comparaciones'
                      ? ({ tipo: 'comparaciones' } as const)
                      : ({ tipo: 'valor', variable } as const),
                  pista: 'p',
                };
              }),
            ),
        ),
      };
      // Tras cada «guarda», la casilla de pos tiene la clave recién guardada.
      const guardadas = r.eventos.filter((e) => e.linea === 25);
      const conCasillas: DefinicionTrazaHash = {
        ...def,
        preguntas: [
          ...def.preguntas,
          ...guardadas.map((e, k) => ({
            despuesDeLinea: 25,
            vez: k + 1,
            consulta: { tipo: 'casilla', casilla: e.v['pos'] ?? -1 } as const,
            pista: 'p',
          })),
        ],
      };
      esperadas.push(...guardadas.map((e) => String(e.v['clave'])));
      const respuestas = prepararDefinicionHash(conCasillas, 'azar').preguntas.map(
        (q) => q.respuesta,
      );
      expect(respuestas, `m = ${String(m)} ${claves.join(' ')} / ${String(x)}`).toEqual(esperadas);
      preguntas += respuestas.length;
    }
    expect(preguntas).toBeGreaterThan(2000);
  });

  it('encadenamiento: la casilla de la lista sale del motor, de la cabeza al final', () => {
    const def: DefinicionTrazaHash = {
      ...TRAZAS['hash-sondeo-ruta'],
      hash: 'encadenamiento',
      m: 7,
      claves: [15, 27, 8, 22, 5, 12],
      buscada: 22,
      preguntas: [
        { despuesDeLinea: 34, vez: 4, consulta: { tipo: 'casilla', casilla: 1 }, pista: 'p' },
      ],
    };
    const t = prepararDefinicionHash(def, 'lista');
    expect(t.codigo).toMatchObject({ archivo: 'TablaHash.cpp', desde: 30, hasta: 45 });
    expect(t.preguntas[0]?.respuesta).toBe('22 8 15');
    expect(t.preguntas[0]?.texto).toMatch(/de la cabeza al final/);
    expect(encadenamiento(7, [15, 27, 8, 22, 5, 12]).listas[1]).toEqual([22, 8, 15]);
  });

  it('secuencial: i y comparaciones tras cada línea cuadran con la réplica, sin i tras el ciclo', () => {
    // Todas las listas de 1 a 3 números sobre {0..3} (sin ordenar), con x de -1 a 4.
    const listas: number[][] = [];
    const generar = (prefijo: number[], n: number) => {
      if (prefijo.length === n) {
        listas.push(prefijo);
        return;
      }
      for (let v = 0; v <= 3; v++) generar([...prefijo, v], n);
    };
    for (let n = 1; n <= 3; n++) generar([], n);
    let preguntas = 0;
    for (const lista of listas) {
      for (let x = -1; x <= 4; x++) {
        const eventos = secuencial(lista, x);
        const esperadas: string[] = [];
        const def: DefinicionTrazaBusqueda = {
          ...TRAZAS['busqueda-binaria-tramo'],
          busqueda: 'secuencial',
          entrada: lista,
          buscado: x,
          preguntas: [5, 6, 7].flatMap((linea) =>
            eventos
              .filter((e) => e.linea === linea)
              .flatMap((_, k) =>
                (linea === 7
                  ? (['comparaciones'] as const)
                  : (['i', 'comparaciones'] as const)
                ).map((variable) => {
                  esperadas.push(String(tras(eventos, linea, k + 1, variable)));
                  return {
                    despuesDeLinea: linea,
                    vez: k + 1,
                    consulta:
                      variable === 'comparaciones'
                        ? ({ tipo: 'comparaciones' } as const)
                        : ({ tipo: 'valor', variable } as const),
                    pista: 'p',
                  };
                }),
              ),
          ),
        };
        const t = prepararDefinicionBusqueda(def, 'secuencial');
        expect(t.codigo).toMatchObject({ archivo: 'Busqueda.cpp', desde: 3, hasta: 8 });
        expect(
          t.preguntas.map((q) => q.respuesta),
          `${lista.join(' ')} / ${String(x)}`,
        ).toEqual(esperadas);
        preguntas += esperadas.length;
      }
    }
    expect(preguntas).toBeGreaterThan(800);
    // i vive dentro del for: tras el return -1 ya no tiene valor.
    expect(() =>
      prepararDefinicionBusqueda(
        {
          ...TRAZAS['busqueda-binaria-tramo'],
          busqueda: 'secuencial',
          entrada: [4, 1],
          buscado: 3,
          preguntas: [
            { despuesDeLinea: 7, consulta: { tipo: 'valor', variable: 'i' }, pista: 'p' },
          ],
        },
        'sin i',
      ),
    ).toThrow(/todavía no tiene valor/);
  });

  it('encadenamiento: pos, la lista de cada casilla y comparaciones cuadran con la réplica en tablas al azar', () => {
    let semilla = 11;
    const azar = (n: number) => {
      semilla = (semilla * 1103515245 + 12345) % 2147483648;
      return semilla % n;
    };
    let preguntas = 0;
    for (let caso = 0; caso < 300; caso++) {
      const m = ([5, 7, 11] as const)[azar(3)] ?? 7;
      const claves = Array.from({ length: 1 + azar(12) }, () => azar(4) * m + azar(m));
      const x = azar(3) === 0 ? (claves[azar(claves.length)] ?? 0) : azar(60);
      const eventos = encadenamientoPasos(m, claves, x);
      const esperadas: string[] = [];
      const pide = (linea: number, vez: number, consulta: PreguntaTrazaBusqueda['consulta']) => ({
        despuesDeLinea: linea,
        vez,
        consulta,
        pista: 'p',
      });
      const def: DefinicionTrazaHash = {
        ...TRAZAS['hash-sondeo-ruta'],
        hash: 'encadenamiento',
        m,
        claves,
        buscada: x,
        preguntas: [31, 34, 38, 41, 42, 44].flatMap((linea) =>
          eventos
            .filter((e) => e.linea === linea)
            .flatMap((e, k) => {
              if (linea === 31) {
                esperadas.push(String(e.v['pos']));
                return [pide(linea, k + 1, { tipo: 'valor', variable: 'pos' })];
              }
              if (linea === 34) {
                esperadas.push(String(e.v['pos']), (e.lista ?? []).join(' '));
                return [
                  pide(linea, k + 1, { tipo: 'valor', variable: 'pos' }),
                  pide(linea, k + 1, { tipo: 'casilla', casilla: e.v['pos'] ?? -1 }),
                ];
              }
              esperadas.push(String(e.v['comparaciones']));
              return [pide(linea, k + 1, { tipo: 'comparaciones' })];
            }),
        ),
      };
      const t = prepararDefinicionHash(def, 'azar');
      expect(t.codigo).toMatchObject({ archivo: 'TablaHash.cpp', desde: 30, hasta: 45 });
      expect(
        t.preguntas.map((q) => q.respuesta),
        `m = ${String(m)} ${claves.join(' ')} / ${String(x)}`,
      ).toEqual(esperadas);
      preguntas += esperadas.length;
    }
    expect(preguntas).toBeGreaterThan(3000);
    // En buscar no hay pos (TablaHash::buscar no la declara).
    const sinPos: DefinicionTrazaHash = {
      ...TRAZAS['hash-sondeo-ruta'],
      hash: 'encadenamiento',
      preguntas: [{ despuesDeLinea: 38, consulta: { tipo: 'valor', variable: 'pos' }, pista: 'p' }],
    };
    expect(() => prepararDefinicionHash(sinPos, 'sin pos')).toThrow(/todavía no tiene valor/);
  });

  it('cada paso cuenta como una ejecución (dos izq = med + 1 seguidos son dos veces)', () => {
    const pasos = [{ numero: 17 }, { numero: 17 }, { numero: 19 }];
    expect(pasoTrasEjecucion(pasos, 17, 2)).toBe(pasos[1]);
    expect(pasoTrasEjecucion(pasos, 17, 3)).toBeUndefined();
    expect(pasoTrasEjecucion(pasos, 19)).toBe(pasos[2]);
  });

  it('los errores típicos dicen la verdad', () => {
    const { eventos } = binaria(binTramo, 44);
    const med = (vez: number, linea: number) => tras(eventos, linea, vez, 'med');
    // izq = med (sin + 1).
    expect(errores('busqueda-binaria-tramo', 0)).toEqual([String(med(1, 17))]);
    // med redondeado hacia arriba en la vuelta 2 (9): 47 > 44 y izq no se mueve; y med.
    expect(binTramo[9]).toBeGreaterThan(44);
    expect(errores('busqueda-binaria-tramo', 1)).toEqual([
      String(tras(eventos, 17, 1, 'izq')),
      String(med(2, 17)),
    ]);
    expect(Math.ceil((6 + 11) / 2)).toBe(9);
    // der = med; y el der de antes.
    expect(errores('busqueda-binaria-tramo', 2)).toEqual([
      String(med(1, 19)),
      String(tras(eventos, 17, 2, 'der')),
    ]);
    // Todas las celdas (secuencial) y dos por med.
    expect(errores('busqueda-binaria-tramo', 3)).toEqual([
      String(binTramo.length),
      String(2 * (tras(eventos, 21, 1, 'comparaciones') ?? 0)),
    ]);
    const r = sondeo(7, sondeoClaves, 26);
    // pos + 1 sin % m; y el pos de la vez 2.
    expect(errores('hash-sondeo-ruta', 0)).toEqual([
      String((tras(r.eventos, 28, 2, 'pos') ?? 0) + 1),
      String(tras(r.eventos, 28, 2, 'pos')),
    ]);
    // La casilla de partida.
    expect(errores('hash-sondeo-ruta', 1)).toEqual([String(26 % 7)]);
    // Solo la casilla de partida; y sin la acertada.
    expect(errores('hash-sondeo-ruta', 2)).toEqual([
      '1',
      String((tras(r.eventos, 39, 1, 'comparaciones') ?? 0) - 1),
    ]);
    // Lo que dicen las pistas: la 5, la 6 y la 0 tienen al 12, al 5 y al 19.
    expect([r.tabla[5], r.tabla[6], r.tabla[0]]).toEqual([12, 5, 19]);
  });

  it('una definición rota detiene el build con su motivo', () => {
    const base = TRAZAS['busqueda-binaria-tramo'] as DefinicionTrazaBusqueda;
    const pregunta = base.preguntas[0];
    if (pregunta === undefined) throw new Error('falta la pregunta');
    const con = (cambios: Partial<DefinicionTrazaBusqueda>) => () =>
      prepararDefinicionBusqueda({ ...base, ...cambios }, 'rota');
    expect(con({ titulo: ' ' })).toThrow(/no tiene título/);
    expect(con({ preguntas: [] })).toThrow(/no tiene preguntas/);
    expect(con({ entrada: [3, 1, 2] })).toThrow(/pide la lista ordenada/);
    expect(con({ entrada: [] })).toThrow();
    expect(con({ buscado: 1000 })).toThrow();
    expect(con({ preguntas: [{ ...pregunta, despuesDeLinea: 5 }] })).toThrow(/no está en binaria/);
    expect(con({ preguntas: [{ ...pregunta, despuesDeLinea: 13 }] })).toThrow(
      /no se ejecuta esa vez/,
    );
    expect(con({ preguntas: [{ ...pregunta, vez: 3 }] })).toThrow(/no se ejecuta esa vez/);
    expect(con({ preguntas: [{ ...pregunta, pista: '' }] })).toThrow(/no tiene pista/);
    for (const vez of [0, 1.5, -1]) {
      expect(con({ preguntas: [{ ...pregunta, vez }] })).toThrow(/«vez» debe ser un entero/);
    }
    expect(
      con({ preguntas: [{ ...pregunta, consulta: { tipo: 'valor', variable: 'nada' } }] }),
    ).toThrow(/«nada» no existe/);
    expect(
      con({ preguntas: [{ ...pregunta, consulta: { tipo: 'valor', variable: 'comparaciones' } }] }),
    ).toThrow(/se piden con «tipo: comparaciones»/);
    // Tras la línea 11 todavía no hay med.
    expect(
      con({
        preguntas: [
          { ...pregunta, despuesDeLinea: 11, consulta: { tipo: 'valor', variable: 'med' } },
        ],
      }),
    ).toThrow(/todavía no tiene valor/);
    expect(
      con({ preguntas: [{ ...pregunta, consulta: { tipo: 'casilla', casilla: 0 } }] }),
    ).toThrow(/solo la tabla hash/);
    expect(
      con({
        preguntas: [{ ...pregunta, errores: [{ respuesta: '6', significa: 'es la correcta' }] }],
      }),
    ).toThrow(/un error típico es la respuesta correcta/);
    expect(
      con({
        preguntas: [
          {
            ...pregunta,
            errores: [
              { respuesta: '5', significa: 'a' },
              { respuesta: ' 5 ', significa: 'b' },
            ],
          },
        ],
      }),
    ).toThrow(/dos errores típicos dicen lo mismo/);

    const hash = TRAZAS['hash-sondeo-ruta'] as DefinicionTrazaHash;
    const ph = hash.preguntas[0];
    if (ph === undefined) throw new Error('falta la pregunta');
    const conH = (cambios: Partial<DefinicionTrazaHash>) => () =>
      prepararDefinicionHash({ ...hash, ...cambios }, 'rota');
    expect(conH({ preguntas: [{ ...ph, despuesDeLinea: 10, vez: 1 }] })).toThrow(
      /no está en TablaLineal.cpp/,
    );
    expect(conH({ claves: [1000] })).toThrow();
    // Antes de buscar no hay comparaciones con x.
    expect(conH({ preguntas: [{ ...ph, consulta: { tipo: 'comparaciones' } }] })).toThrow(
      /todavía no se busca/,
    );
    expect(conH({ preguntas: [{ ...ph, consulta: { tipo: 'casilla', casilla: 3 } }] })).toThrow(
      /casilla 3 está libre/,
    );
    expect(conH({ preguntas: [{ ...ph, consulta: { tipo: 'casilla', casilla: 7 } }] })).toThrow(
      /no está en la tabla/,
    );
  });
});

describe('los dos «Encuentra el bug» de la 2.3', () => {
  const bugBusqueda = readFileSync(`cpp/${DIR}/busqueda/Busqueda.cpp.bug`, 'utf8').split('\n');
  const bugHash = readFileSync(`cpp/${DIR}/tabla-hash/TablaHash.cpp.bug`, 'utf8').split('\n');
  const LISTA = [2, 5, 8, 12, 16, 23, 38];

  it('la línea culpable de cada .bug es la que la réplica cambia', () => {
    expect(bugBusqueda[11]).toBe('    while (izq < der) { ⟦culpable⟧');
    expect(BUSQUEDA[11]).toBe('    while (izq <= der) {');
    expect(bugHash[32]).toBe('    nuevo->setSig(NULL); ⟦culpable⟧');
    expect(TABLA_HASH[32]?.trim()).toMatch(/^nuevo->setSig\(\*\(tabla \+ pos\)\);/);
  });

  it('las réplicas sin el fallo dan lo mismo que los motores', () => {
    for (let x = 0; x <= 40; x++) {
      const motor = pasosBusqueda('binaria', LISTA, x).at(-1)?.estados.indexOf('encontrado');
      expect(binaria(LISTA, x).resultado).toBe(motor);
      expect(binariaRec(LISTA, 0, LISTA.length - 1, x)[0]).toBe(motor);
    }
    const claves = [15, 27, 8, 22, 5, 12];
    expect(encadenamiento(7, claves).listas).toEqual(
      pasosHash('encadenamiento', 7, claves, 22).at(-1)?.listas,
    );
  });

  it('Busqueda.cpp.bug: el 12, el 5 y el 23 salen bien; el 16, el 2, el 8 y el 38, -1 (la recursiva acierta)', () => {
    for (const x of [12, 5, 23]) expect(binaria(LISTA, x, true).resultado).toBe(LISTA.indexOf(x));
    for (const x of [16, 2, 8, 38]) {
      expect(binaria(LISTA, x, true).resultado).toBe(-1);
      expect(binariaRec(LISTA, 0, LISTA.length - 1, x)[0]).toBe(LISTA.indexOf(x));
    }
    expect(binariaRec(LISTA, 0, LISTA.length - 1, 16)[0]).toBe(4);
    expect(FRENTE).toContain(
      'Con 2 5 8 12 16 23 38, buscar el 12, el 5 o el 23 sale bien, pero buscar el 16 da «Iterativa: -1 (no esta)» y «Recursiva: 4»; con el 2, el 8 y el 38 pasa lo mismo.',
    );
    // La causa: tras el 12 y el 23 quedan izq = der = 4.
    const { eventos } = binaria(LISTA, 16, true);
    expect(eventos.map((e) => [e.linea, e.v['izq'], e.v['der']])).toEqual([
      [11, 0, 6],
      [17, 4, 6],
      [19, 4, 4],
      [21, 4, 4],
    ]);
    expect(FRENTE).toContain('tras el 12 y el 23 quedan izq = der = 4, y a[4] = 16 nunca se mira');
  });

  it('TablaHash.cpp.bug: solo queda el último de cada casilla y buscar los de antes da false', () => {
    const claves = [15, 27, 8, 22, 5, 12];
    const conBug = encadenamiento(7, claves, true);
    expect(conBug.listas[1]).toEqual([22]);
    expect(conBug.listas[5]).toEqual([12]);
    expect([22, 15, 8].map((x) => conBug.buscar(x))).toEqual([true, false, false]);
    expect(FRENTE).toContain(
      'mostrar da «1: 22 -> NULL» y «5: 12 -> NULL»; buscar(22) es true, pero buscar(15) y buscar(8), false. Con claves que no chocan, todo bien.',
    );
    // Con claves que no chocan, el fallo no se nota.
    const sinChoques = [7, 1, 9, 3];
    expect(encadenamiento(7, sinChoques, true).listas).toEqual(
      encadenamiento(7, sinChoques).listas,
    );
    expect(FRENTE).toContain('En la casilla 1, el 22 tapa al 8 y al 15');
  });

  it('las trazas no nombran ni explican la línea de un bug', () => {
    const textos = JSON.stringify([TRAZAS['busqueda-binaria-tramo'], TRAZAS['hash-sondeo-ruta']]);
    expect(textos).not.toMatch(
      /izq\s*<(?!=)\s*der|izq\s*==\s*der|un solo elemento|una sola posición|queda uno solo|setSig|engancha/i,
    );
  });
});

describe('las cifras del quiz y de las tarjetas salen de los motores', () => {
  /** La opción que el quiz marca como correcta, para la pregunta que empieza así. */
  const correcta = (inicio: string): string => {
    const desde = FRENTE.indexOf(`pregunta: '${inicio}`);
    expect(desde, inicio).toBeGreaterThan(-1);
    const m = /opciones: \[(.*?)\] correcta: (\d)/.exec(FRENTE.slice(desde));
    const opciones = [...(m?.[1] ?? '').matchAll(/'((?:[^']|'')*)'/g)].map((o) =>
      (o[1] ?? '').replaceAll("''", "'"),
    );
    return opciones[Number(m?.[2])] ?? '';
  };

  it('quiz', () => {
    // 1. Secuencial del 6 en 8 3 6 1 6: 3 comparaciones, posición 2.
    const sec = pasosBusqueda('secuencial', [8, 3, 6, 1, 6], 6).at(-1);
    expect([sec?.comparaciones, sec?.estados.indexOf('encontrado')]).toEqual([3, 2]);
    expect(correcta('La secuencial busca el 6')).toBe(
      `${String(sec?.comparaciones)}, y devuelve ${String(sec?.estados.indexOf('encontrado'))}`,
    );
    // 2. Binaria del 5: med 3 y 1.
    const meds = pasosBusqueda('binaria', [2, 5, 8, 12, 16, 23, 38], 5)
      .map((p) => p.marcas['med'])
      .filter((m) => m !== undefined);
    expect(meds).toEqual([3, 1]);
    expect(correcta('La binaria busca el 5')).toBe(meds.join(' y '));
    // 3. Con 14 números, a lo sumo 4 comparaciones.
    const catorce = Array.from({ length: 14 }, (_, i) => 2 * i);
    const maximo = Math.max(
      ...Array.from(
        { length: 30 },
        (_, x) => pasosBusqueda('binaria', catorce, x - 1).at(-1)?.comparaciones ?? 0,
      ),
    );
    expect(maximo).toBe(4);
    expect(correcta('¿Cuántas comparaciones hace la binaria')).toBe(String(maximo));
    // 4. Binaria (la del C++, sin ordenar) del 9 en 9 1 4: -1.
    expect(binaria([9, 1, 4], 9).resultado).toBe(-1);
    expect(correcta('La binaria busca el 9')).toMatch(/^-1, aunque el 9 está$/);
    // 5. Con 7 números, hasta 4 llamadas a la vez.
    const siete = [2, 5, 8, 12, 16, 23, 38];
    const prof = Array.from({ length: 41 }, (_, x) => binariaRec(siete, 0, 6, x)[1] ?? 0);
    expect(Math.max(...prof)).toBe(4);
    expect(correcta('binariaRec busca en 7')).toBe(String(Math.max(...prof)));
    // 6. Encadenamiento, m = 5, 13 3 8: casilla 3 = 8 3 13.
    expect(pasosHash('encadenamiento', 5, [13, 3, 8], 0).at(-1)?.listas[3]).toEqual([8, 3, 13]);
    expect(correcta('Encadenamiento con m = 5')).toBe('8 -> 3 -> 13 -> NULL');
    // 7 y 8. Sondeo, m = 5, 4 9 14: casillas 4, 0 y 1; buscar(19) compara 3 y para en la 2.
    const s = sondeo(5, [4, 9, 14], 19);
    expect([s.tabla.indexOf(4), s.tabla.indexOf(9), s.tabla.indexOf(14)]).toEqual([4, 0, 1]);
    expect(s.eventos.at(-1)).toEqual({ linea: 37, v: { pos: 2, comparaciones: 3 } });
    const motor = pasosHash('sondeo', 5, [4, 9, 14], 19).at(-1);
    expect([motor?.linea, motor?.activa]).toEqual(['vacio', 2]);
    expect(correcta('Sondeo lineal con m = 5')).toBe('4, 0 y 1');
    expect(correcta('En esa tabla')).toBe('3, y devuelve -1 al llegar a la casilla 2, libre');
    expect(correcta('Una tabla con encadenamiento tiene m = 7')).toMatch(
      new RegExp(`^${String(21 / 7)}: `),
    );
  });

  it('tarjetas', () => {
    expect(pasosBusqueda('secuencial', [3, 7, 3, 7], 7).at(-1)?.estados.indexOf('encontrado')).toBe(
      1,
    );
    expect(Math.floor((4 + 5) / 2)).toBe(4);
    expect(pasosHash('encadenamiento', 7, [15, 8, 22], 0).at(-1)?.listas[1]).toEqual([22, 8, 15]);
    expect([15 % 7, 22 % 7]).toEqual([1, 1]);
  });
});
