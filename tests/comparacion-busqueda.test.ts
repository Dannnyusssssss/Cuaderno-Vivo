// Teoría de la Unidad 2.3: la tabla «Los cuatro con la misma entrada» (2.3.3), la
// tabla de llamadas de binariaRec (2.3.2) y las cifras del texto y de las
// trampas. El MDX es estático, así que todo se recalcula aquí con los motores de
// búsqueda y de hash (y con réplicas de los métodos de Busqueda.cpp para lo que
// los motores no hacen: la recursión y el código con un defecto). Si cambia un
// motor o alguien toca un número a mano, este test falla.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { EJEMPLOS_BUSQUEDA, pasosBusqueda, type PasoBusqueda } from '../src/engines/busqueda.ts';
import {
  EJEMPLO_HASH,
  METODOS_HASH,
  pasosHash,
  type MetodoHash,
  type PasoHash,
} from '../src/engines/hash.ts';
import { EJEMPLOS_HASH } from '../src/lib/vista-hash.ts';
import { EJEMPLOS_TIRA } from '../src/lib/vista-busqueda.ts';
import type { DefinicionEstudioCodigo } from '../src/lib/estudio.ts';
import { ESTUDIO_BUSQUEDA_CPP } from '../src/explicaciones/estudio/busqueda-cpp.ts';
import { ESTUDIO_TABLA_HASH_CPP } from '../src/explicaciones/estudio/tabla-hash-cpp.ts';
import { ESTUDIO_TABLA_LINEAL_CPP } from '../src/explicaciones/estudio/tabla-lineal-cpp.ts';

const ARCHIVO = 'src/content/unidades/estructura-de-datos/2-3-busqueda.mdx';
const MDX = readFileSync(ARCHIVO, 'utf8');
const [, FRENTE_MDX = '', ...RESTO] = MDX.split(/^---\s*$/m);
/** Cada grupo de espacios y saltos como un espacio: reajustar líneas no rompe nada. */
const plano = (t: string) => t.replace(/\s+/g, ' ');
const FRENTE = plano(FRENTE_MDX);
const CUERPO = plano(RESTO.join('---'));

/** La lista de la tabla comparativa (ordenada, para que la binaria sirva) y el m de las tablas hash. */
const LISTA = [2, 5, 8, 12, 16, 23, 38];
const M = 11;

const ultimo = <T>(pasos: readonly T[]): T => {
  const p = pasos.at(-1);
  if (p === undefined) throw new Error('el motor no dio pasos');
  return p;
};
const compBusqueda = (alg: 'secuencial' | 'binaria', lista: readonly number[], x: number) =>
  ultimo<PasoBusqueda>(pasosBusqueda(alg, [...lista], x)).comparaciones;

/** Pasos de la búsqueda (desde la línea `busca`) de una tabla hash. */
function busquedaHash(metodo: MetodoHash, m: number, claves: readonly number[], x: number) {
  const pasos = pasosHash(metodo, m, [...claves], x);
  const desde = pasos.findIndex((p) => p.linea === 'busca');
  expect(desde).toBeGreaterThan(-1);
  return { pasos, busqueda: pasos.slice(desde) };
}

/**
 * Claves comparadas con x, como en el bloque vivo: en encadenamiento, cada nodo
 * que «no es» y el acertado; en sondeo, cada casilla ocupada que «no es» y la
 * acertada. Ver que una casilla está libre no cuenta.
 */
function compHash(metodo: MetodoHash, m: number, claves: readonly number[], x: number): number {
  const comparan = metodo === 'encadenamiento' ? ['avanza', 'ret'] : ['salta', 'ret'];
  return busquedaHash(metodo, m, claves, x).busqueda.filter((p) => comparan.includes(p.linea))
    .length;
}

/** Filas de una tabla markdown del MDX: desde la `<Figura>` cuyo pie empieza así. */
function filas(pie: string): string[][] {
  const inicio = MDX.indexOf(`<Figura pie="${pie}`);
  expect(inicio, `falta la figura «${pie}»`).toBeGreaterThan(-1);
  const fin = MDX.indexOf('</Figura>', inicio);
  expect(fin).toBeGreaterThan(inicio);
  return MDX.slice(inicio, fin)
    .split('\n')
    .filter((l) => l.startsWith('| '))
    .map((l) =>
      l
        .slice(1, -1)
        .split('|')
        .map((c) => c.trim()),
    );
}

/** Un ejemplo de un bloque vivo por su nombre. */
function ejemploHash(metodo: MetodoHash, nombre: string) {
  const e = EJEMPLOS_HASH[metodo].find((x) => x.nombre === nombre);
  if (e === undefined) throw new Error(`falta el ejemplo «${nombre}» de ${metodo}`);
  return e;
}
const CLASE = EJEMPLO_HASH;

/** Réplica de Busqueda::binariaRec que anota cada llamada (izq, der y med, o null si el tramo está vacío). */
function binariaRec(
  a: readonly number[],
  izq: number,
  der: number,
  x: number,
  llamadas: { izq: number; der: number; med: number | null }[],
): number {
  if (izq > der) {
    llamadas.push({ izq, der, med: null });
    return -1;
  }
  const med = Math.floor((izq + der) / 2);
  llamadas.push({ izq, der, med });
  const v = a[med] ?? Number.NaN;
  if (v === x) return med;
  if (v < x) return binariaRec(a, med + 1, der, x, llamadas);
  return binariaRec(a, izq, med - 1, x, llamadas);
}

/** Réplica de binariaRec con la llamada derecha sin return: su resultado se descarta y sigue con la izquierda. */
function binariaRecSinReturn(a: readonly number[], izq: number, der: number, x: number): number {
  if (izq > der) return -1;
  const med = Math.floor((izq + der) / 2);
  const v = a[med] ?? Number.NaN;
  if (v === x) return med;
  if (v < x) binariaRecSinReturn(a, med + 1, der, x);
  return binariaRecSinReturn(a, izq, med - 1, x);
}

/** Réplica de Busqueda::secuencial con el return -1 dentro del ciclo, en un else. */
function secuencialConElse(a: readonly number[], x: number): number {
  for (let i = 0; i < a.length; i++) {
    if (a[i] === x) return i;
    else return -1;
  }
  return -1;
}

/**
 * Réplica de Busqueda::binaria con defectos opcionales y tope de vueltas: devuelve
 * la posición, -1, o 'sin fin' si pasa del tope; `leidas` anota cada med leído.
 */
function binariaReplica(
  a: readonly number[],
  x: number,
  defecto: 'ninguno' | 'sin ±1' | 'med fuera' = 'ninguno',
  der0 = a.length - 1,
  leidas: number[] = [],
): number | 'sin fin' {
  let izq = 0;
  let der = der0;
  let med = Math.floor((izq + der) / 2);
  for (let vueltas = 0; izq <= der; vueltas++) {
    if (vueltas > 100) return 'sin fin';
    if (defecto !== 'med fuera') med = Math.floor((izq + der) / 2);
    leidas.push(med);
    const v = a[med];
    if (v === x) return med;
    if (v !== undefined && v < x) izq = defecto === 'sin ±1' ? med : med + 1;
    else der = defecto === 'sin ±1' ? med : med - 1;
  }
  return -1;
}

/** Todas las listas ordenadas de 1 a 7 números de 0 a 3 (con repetidos). */
function* ordenadasPequenas(): Generator<number[]> {
  for (let n = 1; n <= 7; n++) {
    for (let k = 0; k < 4 ** n; k++) {
      const lista = Array.from({ length: n }, (_, i) => Math.floor(k / 4 ** i) % 4);
      if (lista.every((v, i) => i === 0 || (lista[i - 1] ?? v) <= v)) yield lista;
    }
  }
}

describe('Los cuatro con la misma entrada (2.3.3)', () => {
  const tabla = () => filas('Comparaciones con x en la lista');

  it('la cabecera, la lista y el m del texto son los que usa el test', () => {
    const [cabecera, separador] = tabla();
    expect(cabecera).toEqual(['x', 'Secuencial', 'Binaria', 'Encadenamiento', 'Sondeo']);
    expect(separador?.every((c) => /^-+$/.test(c))).toBe(true);
    expect(CUERPO).toContain(`en la misma lista, ${LISTA.join(' ')} (ordenada`);
    expect(CUERPO).toContain(
      `Las dos tablas hash tienen m = ${String(M)} y las mismas siete claves`,
    );
    expect(LISTA).toHaveLength(7);
  });

  it('cada celda son las comparaciones que dan los motores', () => {
    const cuerpo = tabla().slice(2);
    expect(cuerpo.map((f) => Number(f[0]))).toEqual([2, 12, 38, 23, 10]);
    for (const fila of cuerpo) {
      const x = Number(fila[0]);
      expect(fila.slice(1).map(Number), `x = ${String(x)}`).toEqual([
        compBusqueda('secuencial', LISTA, x),
        compBusqueda('binaria', LISTA, x),
        compHash('encadenamiento', M, LISTA, x),
        compHash('sondeo', M, LISTA, x),
      ]);
    }
  });

  it('«Cómo leerla» dice lo que muestran los motores', () => {
    // La secuencial: 1 si está primero, 7 si está último o no está.
    expect(compBusqueda('secuencial', LISTA, 2)).toBe(1);
    expect(compBusqueda('secuencial', LISTA, 38)).toBe(7);
    expect(compBusqueda('secuencial', LISTA, 10)).toBe(7);
    expect(CUERPO).toContain('1 si `x` está primero, 7 si está último o no está');
    // La binaria nunca pasa de 3 con 7 números, y el 12 sale en la primera.
    for (let x = -1; x <= 40; x++) expect(compBusqueda('binaria', LISTA, x)).toBeLessThanOrEqual(3);
    expect(Math.floor(Math.log2(7)) + 1).toBe(3);
    expect(compBusqueda('binaria', LISTA, 12)).toBe(1);
    expect(CUERPO).toContain('**La binaria nunca pasa de 3** con 7 números (⌊log₂ 7⌋ + 1)');
    // α ≈ 0,64 y la casilla del 10 vacía.
    expect((7 / M).toFixed(2)).toBe('0.64');
    expect(CUERPO).toContain('con m = 11 y 7 claves (α ≈ 0,64)');
    const enc = ultimo<PasoHash>(pasosHash('encadenamiento', M, LISTA, 10));
    expect(10 % M).toBe(10);
    expect(enc.listas[10]).toEqual([]);
    expect(CUERPO).toContain('Buscar el 10 no compara nada: su casilla, la 10, está vacía');
    // El 12 y el 23 comparten la casilla 1, y el 12 queda segundo.
    expect(enc.listas[1]).toEqual([23, 12]);
    expect(CUERPO).toContain('el 12 y el 23 comparten la casilla 1 en el encadenamiento');
    // En el sondeo, el 38 chocó con el 5 y el 16 y quedó dos casillas más allá.
    const son = ultimo<PasoHash>(pasosHash('sondeo', M, LISTA, 38));
    expect([son.casillas[5], son.casillas[6], son.casillas[7]]).toEqual([5, 16, 38]);
    expect(38 % M).toBe(5);
    expect(CUERPO).toContain('el 38 chocó con el 5 y el 16 y quedó dos casillas más allá');
    // Con m = 7 el sondeo se llena y buscar el 10 prueba las 7.
    const { pasos, busqueda } = busquedaHash('sondeo', 7, LISTA, 10);
    expect(ultimo(pasos).casillas.every((c) => c !== null)).toBe(true);
    expect(busqueda.filter((p) => p.linea === 'salta')).toHaveLength(7);
    expect(ultimo(pasos).linea).toBe('fin');
    expect(CUERPO).toContain(
      'las 7 claves ocupan las 7 casillas, α = 1, y buscar el 10 prueba las 7',
    );
  });
});

describe('las llamadas de binariaRec (2.3.2)', () => {
  const tabla = () => filas('Las llamadas de binariaRec');

  it('la tabla tiene una fila por llamada, con los valores de la réplica', () => {
    const [cabecera, , ...cuerpo] = tabla();
    expect(cabecera).toEqual(['Llamada', 'izq', 'der', 'med', 'a[med]', 'Qué hace']);
    expect(CUERPO).toContain(`buscando 10 en ${LISTA.join(' ')}`);
    const llamadas: { izq: number; der: number; med: number | null }[] = [];
    expect(binariaRec(LISTA, 0, LISTA.length - 1, 10, llamadas)).toBe(-1);
    expect(cuerpo).toHaveLength(llamadas.length);
    llamadas.forEach((ll, k) => {
      const fila = cuerpo[k] ?? [];
      const donde = fila.join(' | ');
      expect(fila.slice(0, 3), donde).toEqual([String(k + 1), String(ll.izq), String(ll.der)]);
      if (ll.med === null) {
        expect(fila.slice(3, 5), donde).toEqual(['—', '—']);
        expect(fila[5], donde).toBe('izq > der: devuelve -1');
        return;
      }
      const v = LISTA[ll.med] ?? Number.NaN;
      const sig = llamadas[k + 1];
      expect(sig, donde).toBeDefined();
      expect(fila.slice(3, 5), donde).toEqual([String(ll.med), String(v)]);
      expect(fila[5], donde).toBe(
        `${String(v)} ${v < 10 ? '<' : '>'} 10: llama (${String(sig?.izq)}, ${String(sig?.der)})`,
      );
    });
  });

  it('cada llamada tiene el tramo y el med de la vuelta de la iterativa en el motor', () => {
    const llamadas: { izq: number; der: number; med: number | null }[] = [];
    binariaRec(LISTA, 0, LISTA.length - 1, 10, llamadas);
    const conMed = pasosBusqueda('binaria', LISTA, 10).filter((p) => p.marcas['med'] !== undefined);
    expect(conMed.map((p) => [p.marcas['izq'], p.marcas['der'], p.marcas['med']])).toEqual(
      llamadas.filter((l) => l.med !== null).map((l) => [l.izq, l.der, l.med]),
    );
    expect(compBusqueda('binaria', LISTA, 10)).toBe(3);
    expect(CUERPO).toContain('hace las mismas comparaciones: aquí, 3 (las llamadas 1 a 3)');
  });

  it('buscando el 23 bastan dos llamadas, la segunda con med = 5', () => {
    const llamadas: { izq: number; der: number; med: number | null }[] = [];
    expect(binariaRec(LISTA, 0, LISTA.length - 1, 23, llamadas)).toBe(5);
    expect(llamadas).toHaveLength(2);
    expect(llamadas[1]?.med).toBe(5);
    expect(LISTA[5]).toBe(23);
    expect(CUERPO).toContain(
      'Buscando el 23 bastan dos llamadas: la segunda tiene `med = 5` y `a[5] = 23`',
    );
  });

  it('en todas las listas ordenadas pequeñas, la recursiva hace lo mismo que el motor', () => {
    for (const lista of ordenadasPequenas()) {
      for (let x = -1; x <= 4; x++) {
        const llamadas: { izq: number; der: number; med: number | null }[] = [];
        const r = binariaRec(lista, 0, lista.length - 1, x, llamadas);
        const pasos = pasosBusqueda('binaria', lista, x);
        const fin = ultimo(pasos);
        const comparaciones = llamadas.filter((l) => l.med !== null).length;
        expect(comparaciones).toBe(fin.comparaciones);
        expect(r).toBe(fin.linea === 'ret' ? fin.marcas['med'] : -1);
        expect(binariaReplica(lista, x)).toBe(r);
      }
    }
  });
});

describe('las cifras del texto y de las trampas de la 2.3', () => {
  it('el peor caso de la binaria es ⌊log₂ n⌋ + 1 comparaciones (3 con 7, 4 con 14)', () => {
    for (let n = 1; n <= 14; n++) {
      const a = Array.from({ length: n }, (_, i) => 2 * i);
      let peor = 0;
      for (let x = -1; x <= 2 * n; x++) peor = Math.max(peor, compBusqueda('binaria', a, x));
      expect(peor, `n = ${String(n)}`).toBe(Math.floor(Math.log2(n)) + 1);
    }
    expect(Math.floor(Math.log2(1_000_000)) + 1).toBe(20);
    expect(CUERPO).toContain('3 con 7 números, 4 con 14 y 20 con 1.000.000');
  });

  it('la secuencial con repetidos da la primera y la binaria, el med', () => {
    expect(ultimo(pasosBusqueda('binaria', [2, 2, 2, 2, 2], 2)).marcas['med']).toBe(2);
    expect(ultimo(pasosBusqueda('secuencial', [2, 2, 2, 2, 2], 2)).marcas['i']).toBe(0);
    expect(FRENTE).toContain('con 2 2 2 2 2 y x = 2 devuelve 2, no 0');
    expect(CUERPO).toContain('2 2 2 2 2 y x = 2 devuelve 2');
  });

  it('cada trampa con un resultado dice lo que da el código con su defecto', () => {
    // return -1 dentro del ciclo: solo mira la posición 0.
    const sec = EJEMPLOS_BUSQUEDA.secuencial;
    expect([sec.valores.join(' '), sec.buscado]).toEqual(['4 9 2 7 1', 7]);
    expect(secuencialConElse(sec.valores, sec.buscado)).toBe(-1);
    expect(ultimo(pasosBusqueda('secuencial', [...sec.valores], sec.buscado)).marcas['i']).toBe(3);
    // binariaRec sin return en la llamada derecha: con el ejemplo y x = 23 devuelve -1.
    expect(binariaRecSinReturn(LISTA, 0, LISTA.length - 1, 23)).toBe(-1);
    expect(binariaRec(LISTA, 0, LISTA.length - 1, 23, [])).toBe(5);
    expect(FRENTE).toContain('Con 2 5 8 12 16 23 38 y x = 23 devuelve -1');
    expect(CUERPO).not.toMatch(/sin devolver nada|comportamiento indefinido, puede mostrar/);
    expect(FRENTE).toContain('con 4 9 2 7 1 y x = 7 devuelve -1 al mirar el 4');
    // Binaria sin ordenar: compara con el 5, el 8 y el 12 y devuelve -1.
    const leidas: number[] = [];
    const desordenada = [38, 2, 23, 5, 16, 8, 12];
    expect(binariaReplica(desordenada, 38, 'ninguno', 6, leidas)).toBe(-1);
    expect(leidas.map((k) => desordenada[k])).toEqual([5, 8, 12]);
    expect(FRENTE).toContain('Con 38 2 23 5 16 8 12 y x = 38: compara con el 5, el 8 y el 12');
    // Sin el ± 1: con 2 5 y x = 9 no termina.
    expect(binariaReplica([2, 5], 9, 'sin ±1')).toBe('sin fin');
    expect(FRENTE).toContain('Con 2 5 y x = 9: izq = 0, der = 1, med = 0');
    // med fuera del ciclo: puede no terminar.
    expect(binariaReplica(LISTA, 10, 'med fuera')).toBe('sin fin');
    // Primera llamada con n: con 7 números y x mayor que todos, med llega a 7.
    const fuera: number[] = [];
    binariaReplica(LISTA, 99, 'ninguno', LISTA.length, fuera);
    expect(Math.max(...fuera)).toBe(7);
    expect(FRENTE).toContain('con 7 números, med llega a 7');
    // while (aux->getSig() != NULL): el último nodo no se compara.
    const ej = ultimo(pasosHash('encadenamiento', CLASE.m, [...CLASE.claves], CLASE.buscada));
    const casilla1 = ej.listas[1] ?? [];
    expect(casilla1.at(-1)).toBe(15);
    expect(casilla1.slice(0, -1).includes(15)).toBe(false);
    expect(ej.listas.some((l) => l.length === 0)).toBe(true);
    expect(FRENTE).toContain('buscar 15 da false aunque esté al final de la casilla 1');
    // Sondeo: el 22 da la casilla 1 (la del 15) y se guardó en la 3 tras probar la 1 y la 2.
    const son = pasosHash('sondeo', CLASE.m, [...CLASE.claves], CLASE.buscada);
    expect([CLASE.m, CLASE.buscada, 22 % 7]).toEqual([7, 22, 1]);
    expect(ultimo(son).casillas[1]).toBe(15);
    expect(ultimo(son).casillas[3]).toBe(22);
    const insertar22 = son.slice(
      son.findIndex((p) => p.mensaje.startsWith('Insertar 22')),
      son.findIndex((p) => p.mensaje.startsWith('Insertar 5')),
    );
    expect(insertar22.filter((p) => p.linea === 'sigue').map((p) => p.activa)).toEqual([1, 2]);
    expect(FRENTE).toContain('el 22 da la casilla 1, que ocupa el 15: se guardó en la 3');
    // Tabla llena: el 25 no entra con m = 5.
    const tl = ejemploHash('sondeo', 'Tabla llena');
    expect([tl.m, tl.claves.join(' ')]).toEqual([5, '0 5 10 15 20 25']);
    const llena = pasosHash('sondeo', tl.m, [...tl.claves], tl.buscada);
    expect(llena.filter((p) => p.linea === 'llena').map((p) => p.mensaje)).toEqual([
      'Tabla llena: no se pudo insertar 25.',
    ]);
    expect(FRENTE).toContain('con 0 5 10 15 20 25 y m = 5, el 25 da vueltas');
  });

  it('las demás cifras del texto salen de los motores o de la cuenta', () => {
    expect(CUERPO).toContain('con m = 7, 22 % 7 = 1');
    expect([15 % 7, 22 % 7]).toEqual([1, 1]);
    expect(CUERPO).toContain('con 6 claves y m = 7, α = 6 / 7 ≈ 0,86');
    expect((6 / 7).toFixed(2)).toBe('0.86');
    expect([10 % 7, 20 % 7, 30 % 7]).toEqual([3, 6, 2]);
    expect(CUERPO).toContain('con m = 7 se reparten en la 3, la 6 y la 2');
    // Ejemplo de clase en sondeo: el 8 queda en la 2 y el 22 en la 3.
    const son = ultimo(pasosHash('sondeo', CLASE.m, [...CLASE.claves], CLASE.buscada));
    expect([son.casillas[2], son.casillas[3]]).toEqual([8, 22]);
    expect(CUERPO).toContain(
      'el 8 prueba la 1 y queda en la 2; el 22 prueba la 1 y la 2 y queda en la 3',
    );
    // Ejemplo de clase en encadenamiento: el 15, el 8 y el 22 chocan en la casilla 1.
    const enc = ultimo(pasosHash('encadenamiento', CLASE.m, [...CLASE.claves], CLASE.buscada));
    expect(enc.listas[1]).toEqual([22, 8, 15]);
    expect(CUERPO).toContain('inserta 15 27 8 22 5 12 con m = 7 y busca el 22');
    expect(CLASE.claves.join(' ')).toBe('15 27 8 22 5 12');
    expect(CUERPO).toContain('El 15, el 8 y el 22 chocan en la casilla 1');
    // «12 en una casilla» recorre los 12 nodos.
    const d = ejemploHash('encadenamiento', '12 en una casilla');
    const doce = busquedaHash('encadenamiento', d.m, d.claves, d.buscada).busqueda;
    expect(doce.filter((p) => p.linea === 'avanza' || p.linea === 'ret')).toHaveLength(12);
    expect(CUERPO).toContain('«12 en una casilla» recorre los 12 nodos');
    // Los ejemplos de la tira que cita el texto.
    const bin = EJEMPLOS_TIRA.binaria.find((e) => e.nombre === 'Ejemplo de clase');
    expect([bin?.valores.join(' '), bin?.buscado]).toEqual([LISTA.join(' '), 23]);
    expect(CUERPO).toContain('«Ejemplo de clase», 2 5 8 12 16 23 38 buscando el 23');
    expect(CUERPO).toContain('«Ejemplo de clase», 4 9 2 7 1 buscando el 7');
    // Con m = 10, 10, 20 y 30 caen en la casilla 0.
    expect([10 % 10, 20 % 10, 30 % 10]).toEqual([0, 0, 0]);
    expect(CUERPO).toContain('Con m = 10, las claves 10, 20 y 30 caen las tres en la casilla 0');
    // Promedio de la secuencial si x está: (n + 1) / 2 comparaciones.
    for (let n = 1; n <= 14; n++) {
      const a = Array.from({ length: n }, (_, i) => i);
      const total = a.reduce((t, x) => t + compBusqueda('secuencial', a, x), 0);
      expect(total / n).toBe((n + 1) / 2);
    }
    expect(CUERPO).toContain('unas (n + 1) / 2 comparaciones');
    // Con m = 11 las listas son cortas: la más larga tiene 3 nodos.
    const once = ultimo(pasosHash('encadenamiento', M, LISTA, 10));
    expect(Math.max(...once.listas.map((l) => l.length))).toBe(3);
    expect(CUERPO).toContain('las listas son cortas: la más larga tiene 3 nodos');
  });
});

describe('los enlaces de las recetas de la 2.3', () => {
  const ESTUDIOS: Record<string, DefinicionEstudioCodigo> = {
    'busqueda-cpp': ESTUDIO_BUSQUEDA_CPP,
    'tabla-hash-cpp': ESTUDIO_TABLA_HASH_CPP,
    'tabla-lineal-cpp': ESTUDIO_TABLA_LINEAL_CPP,
  };

  it('cada enlace va al principio de un tramo de su Estudio y su rango cierra un tramo', () => {
    const enlaces = [
      ...MDX.matchAll(
        /\[líneas? (\d+)(?:( a | y )(\d+))?\]\(#estudio-(busqueda-cpp|tabla-hash-cpp|tabla-lineal-cpp)-l(\d+)\)/g,
      ),
    ];
    expect(enlaces.length).toBeGreaterThanOrEqual(30);
    // Ningún enlace al Estudio con otra forma que la regex no vea.
    expect(enlaces.length).toBe(MDX.split('](#estudio-').length - 1);
    for (const [todo, a, sep, b, id = '', ancla] of enlaces) {
      const def = ESTUDIOS[id];
      expect(def, todo).toBeDefined();
      const tramos = def?.tramos ?? [];
      const inicios = new Set(tramos.map((t) => t.lineas[0]?.n));
      const finales = tramos.map((t) => ({
        desde: t.lineas[0]?.n ?? 0,
        hasta: t.lineas.at(-1)?.n ?? 0,
      }));
      expect(Number(ancla), todo).toBe(Number(a));
      expect(inicios.has(Number(ancla)), `${todo}: no empieza un tramo`).toBe(true);
      if (b !== undefined) {
        const valida =
          sep === ' a '
            ? finales.some((f) => f.hasta === Number(b) && f.desde >= Number(a))
            : (() => {
                const k = finales.findIndex((f) => f.desde === Number(a));
                return finales[k]?.hasta === Number(b) || finales[k + 1]?.desde === Number(b);
              })();
        expect(valida, `${todo}: ${b} no cierra un tramo`).toBe(true);
      }
    }
  });

  it('los enlaces, en orden, van a las líneas que describe cada paso de la receta', () => {
    // Si un .cpp cambia, las líneas se corren: este test avisa que hay que revisar los enlaces.
    const esperados: [string, number, string][] = [
      ['busqueda-cpp', 3, 'int Busqueda::secuencial(const int* a, int n, int x) const {'],
      ['busqueda-cpp', 4, 'for (int i = 0; i < n; i++)'],
      ['busqueda-cpp', 5, 'if (*(a + i) == x)'],
      ['busqueda-cpp', 7, 'return -1;'],
      ['busqueda-cpp', 10, 'int Busqueda::binaria(const int* a, int n, int x) const {'],
      ['busqueda-cpp', 11, 'int izq = 0, der = n - 1;'],
      ['busqueda-cpp', 12, 'while (izq <= der) {'],
      ['busqueda-cpp', 13, 'int med = (izq + der) / 2;'],
      ['busqueda-cpp', 14, 'if (*(a + med) == x)'],
      ['busqueda-cpp', 16, 'if (*(a + med) < x)'],
      ['busqueda-cpp', 21, 'return -1;'],
      [
        'busqueda-cpp',
        24,
        'int Busqueda::binariaRec(const int* a, int izq, int der, int x) const {',
      ],
      ['busqueda-cpp', 25, 'if (izq > der)'],
      ['busqueda-cpp', 27, 'int med = (izq + der) / 2;'],
      ['busqueda-cpp', 30, 'if (*(a + med) < x)'],
      ['busqueda-cpp', 32, 'return binariaRec(a, izq, med - 1, x);'],
      ['tabla-hash-cpp', 7, 'TablaHash::TablaHash(int tam) {'],
      ['tabla-hash-cpp', 26, 'int TablaHash::hash(int x) const {'],
      ['tabla-hash-cpp', 31, 'int pos = hash(x);'],
      ['tabla-hash-cpp', 33, 'nuevo->setSig(*(tabla + pos));'],
      ['tabla-hash-cpp', 38, 'Nodo* aux = *(tabla + hash(x));'],
      ['tabla-hash-cpp', 39, 'while (aux != NULL) {'],
      ['tabla-hash-cpp', 44, 'return false;'],
      ['tabla-hash-cpp', 14, 'TablaHash::~TablaHash() {'],
      ['tabla-lineal-cpp', 6, 'TablaLineal::TablaLineal(int tam) {'],
      ['tabla-lineal-cpp', 22, 'int pos = hash(x);'],
      ['tabla-lineal-cpp', 23, 'for (int k = 0; k < m; k++) {'],
      ['tabla-lineal-cpp', 24, 'if (*(tabla + pos) == -1) {'],
      ['tabla-lineal-cpp', 28, 'pos = (pos + 1) % m;'],
      ['tabla-lineal-cpp', 30, 'return false;'],
      ['tabla-lineal-cpp', 34, 'int pos = hash(x);'],
      ['tabla-lineal-cpp', 36, 'if (*(tabla + pos) == -1)'],
      ['tabla-lineal-cpp', 40, 'pos = (pos + 1) % m;'],
      ['tabla-lineal-cpp', 42, 'return -1;'],
    ];
    const anclas = [...MDX.matchAll(/#estudio-([a-z-]+-cpp)-l(\d+)/g)].map(
      (m) => [m[1], Number(m[2])] as const,
    );
    expect(anclas).toEqual(esperados.map(([id, n]) => [id, n]));
    const dir = 'cpp/estructura-de-datos/2-3-busqueda/';
    const archivos: Record<string, string[]> = {
      'busqueda-cpp': readFileSync(`${dir}busqueda/Busqueda.cpp`, 'utf8').split(/\r?\n/),
      'tabla-hash-cpp': readFileSync(`${dir}tabla-hash/TablaHash.cpp`, 'utf8').split(/\r?\n/),
      'tabla-lineal-cpp': readFileSync(`${dir}tabla-hash/TablaLineal.cpp`, 'utf8').split(/\r?\n/),
    };
    for (const [id, n, texto] of esperados) {
      const linea = archivos[id]?.[n - 1] ?? '';
      expect(linea.replace(/\s*\/\/.*$/, '').trim(), `${id}:${String(n)}`).toBe(texto);
    }
  });

  it('ningún texto de la unidad ni de los Estudios explica la línea de un «Encuentra el bug»', () => {
    // Los dos bugs: la condición del while de binaria (Busqueda.cpp, línea 12) y el
    // nodo que no se engancha en TablaHash::insertar (TablaHash.cpp, línea 33). Ni
    // la teoría ni el frontmatter (trampas, papel, Parsons, quiz, recordar,
    // tarjetas, pistas) pueden adelantar su respuesta; la causa de cada bug sí la
    // dice, porque se ve después de responder.
    const sinBugs = FRENTE.replace(/ bugs: .*? propuestos: /, ' propuestos: ');
    expect(sinBugs.length).toBeLessThan(FRENTE.length);
    const todo = `${sinBugs} ${CUERPO}`;
    expect(todo).not.toMatch(/izq\s*<(?!=)\s*der|izq (sea|es) menor que der|izq\s*==\s*der/);
    expect(todo).not.toMatch(
      /(tramo|queda) (ya )?(tiene|con) un solo elemento|queda uno solo|una sola posición/i,
    );
    expect(todo).not.toMatch(/el orden importa|pierdes la lista|se pierde la lista/i);
    expect(todo).not.toMatch(/setSig\(NULL\)|(no|nunca) se engancha|sin enganchar/i);
    for (const def of [ESTUDIO_BUSQUEDA_CPP, ESTUDIO_TABLA_HASH_CPP]) {
      const textos = def.tramos
        .map((t) => `${t.corta} ${Object.values(t.mas ?? {}).join(' ')}`)
        .join(' ');
      expect(textos).not.toMatch(
        /izq\s*<(?!=)\s*der|el orden importa|pierdes la lista|queda uno solo|un solo elemento|queda detrás|setSig\(NULL\)|(no|nunca) se engancha/i,
      );
    }
    // Junto a la línea 33, «su siguiente empieza en NULL» haría ver setSig(NULL) como
    // redundante: la línea 32 no lo dice.
    const linea32 = ESTUDIO_TABLA_HASH_CPP.tramos.find((t) => t.lineas.some((l) => l.n === 32));
    expect(linea32?.corta).toBeDefined();
    expect(`${linea32?.corta ?? ''} ${Object.values(linea32?.mas ?? {}).join(' ')}`).not.toMatch(
      /NULL/,
    );
    // Los mensajes de los bloques vivos de hash no citan la línea del enganche.
    for (const metodo of METODOS_HASH) {
      for (const e of EJEMPLOS_HASH[metodo]) {
        const mensajes = pasosHash(metodo, e.m, e.claves, e.buscada).map((p) => p.mensaje);
        expect(mensajes.join(' ')).not.toMatch(/setSig/);
      }
    }
  });
});
