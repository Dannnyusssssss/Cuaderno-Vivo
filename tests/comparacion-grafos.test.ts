// Teoría de la Unidad 2.5 (borrador de D1, src/dev/unidad-2-5.mdx; se publica en
// D2): las tablas («Las palabras del grafo», las dos representaciones, la
// densidad, la cola del BFS, BFS frente a DFS, los tipos de arista, la tabla de
// Dijkstra, el resultado con el costo del BFS y los ejemplos de bipartito), las
// cifras del texto y los enlaces de las recetas al Estudio. El MDX es estático,
// así que todo se recalcula aquí con los motores de grafos: si cambia un motor o
// alguien toca un número a mano, este test falla. Al final, las guardas de los
// bugs propuestos para D2: nada de la teoría ni de los Estudios los adelanta.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  EJEMPLO_CLASE,
  EJEMPLOS_BIPARTITO,
  EJEMPLOS_DIJKSTRA,
  EJEMPLOS_RECORRIDOS,
  EJEMPLOS_REPRESENTACION,
  comprobarGrafo,
  type EjemploGrafo,
} from '../src/engines/grafo-comun.ts';
import { representar } from '../src/engines/representacion-grafo.ts';
import { pasosBfs, pasosDfs } from '../src/engines/recorridos-grafo.ts';
import { caminoMinimo, pasosDijkstra } from '../src/engines/dijkstra.ts';
import { pasosBipartito } from '../src/engines/bipartito.ts';
import type { DefinicionEstudioCodigo } from '../src/lib/estudio.ts';
import { ESTUDIO_GRAFO_LISTA_CPP } from '../src/explicaciones/estudio/grafo-lista-cpp.ts';
import { ESTUDIO_GRAFO_MATRIZ_CPP } from '../src/explicaciones/estudio/grafo-matriz-cpp.ts';

const ARCHIVO = 'src/dev/unidad-2-5.mdx';
const MDX = readFileSync(ARCHIVO, 'utf8');
const [, FRENTE_MDX = '', ...RESTO] = MDX.split(/^---\s*$/m);
/** Cada grupo de espacios y saltos como un espacio: reajustar líneas no rompe nada. */
const plano = (t: string) => t.replace(/\s+/g, ' ');
const FRENTE = plano(FRENTE_MDX);
const CUERPO = plano(RESTO.join('---'));
const TODO = `${FRENTE} ${CUERPO}`;

const ultimo = <T>(pasos: readonly T[]): T => {
  const p = pasos.at(-1);
  if (p === undefined) throw new Error('el motor no dio pasos');
  return p;
};
const ejemplo = (lista: readonly EjemploGrafo[], nombre: string): EjemploGrafo => {
  const e = lista.find((x) => x.nombre === nombre);
  if (e === undefined) throw new Error(`falta el ejemplo «${nombre}»`);
  return e;
};

/** Filas de una tabla markdown del MDX: desde la `<Figura>` cuyo pie empieza así. */
function filas(pie: string): string[][] {
  const inicio = MDX.indexOf(`<Figura pie="${pie}`);
  expect(inicio, `falta la figura «${pie}»`).toBeGreaterThan(-1);
  const fin = MDX.indexOf('</Figura>', inicio);
  expect(fin).toBeGreaterThan(inicio);
  return MDX.slice(inicio, fin)
    .split('\n')
    .filter((l) => l.startsWith('| ') && !l.startsWith('| --'))
    .slice(1)
    .map((l) =>
      l
        .slice(1, -1)
        .split('|')
        .map((c) => c.trim().replace(/\\\*/g, '*')),
    );
}

const CLASE = comprobarGrafo(EJEMPLO_CLASE.grafo);
const V = CLASE.vertices;
const letra = (i: number | null) => (i === null ? '—' : (V[i] ?? '?'));
/** Peso de la arista u–v del «Ejemplo de clase» (sin flechas). */
const peso = (u: number, v: number): number => {
  const a = CLASE.aristas.find(
    (x) => (x.desde === u && x.hacia === v) || (x.desde === v && x.hacia === u),
  );
  if (a === undefined) throw new Error(`no hay arista ${letra(u)}–${letra(v)}`);
  return a.peso;
};
/** El camino de s a v siguiendo los padres hacia atrás. */
function caminoPorPadres(padre: readonly (number | null)[], v: number): number[] {
  const c = [v];
  for (let p = padre[v] ?? null; p !== null; p = padre[p] ?? null) c.unshift(p);
  return c;
}
const costo = (camino: readonly number[]) =>
  camino.slice(1).reduce((s, v, i) => s + peso(camino[i] ?? -1, v), 0);

describe('teoría de la 2.5: las palabras y las representaciones', () => {
  const rep = representar(EJEMPLO_CLASE.grafo);
  const grados = rep.listas.map((l) => l.length);

  it('«Las palabras del grafo» describe el «Ejemplo de clase»', () => {
    expect(V).toEqual(['A', 'B', 'C', 'D', 'E', 'F']);
    expect(CLASE.aristas).toHaveLength(9);
    const tabla = new Map(filas('Las palabras del grafo').map(([p, , e]) => [p, e]));
    expect(tabla.get('Grado de un vértice')).toBe(`C tiene grado ${String(grados[2])}`);
    expect(tabla.get('Costo de un camino')).toBe(
      `A, C, F, E cuesta ${String(costo([0, 2, 5, 4]))}`,
    );
    expect(tabla.get('Largo de un camino')).toBe('A, C, F, E mide 3');
    const suma = grados.reduce((a, b) => a + b, 0);
    expect(tabla.get('Suma de los grados')).toBe(
      `${grados.join(' + ')} = ${String(suma)} = 2 · ${String(CLASE.aristas.length)}`,
    );
    // «A, B, C, A» es un ciclo y «A, C, F, E» un camino del grafo.
    expect([peso(0, 1), peso(1, 2), peso(2, 0), peso(2, 5), peso(5, 4)]).toEqual([7, 10, 9, 2, 9]);
    // La lista de aristas con sus pesos del primer párrafo.
    const texto = CLASE.aristas
      .map((a) => `${letra(a.desde)}–${letra(a.hacia)} ${String(a.peso)}`)
      .join(', ');
    expect(CUERPO).toContain(texto.replace(/, (?=[^,]*$)/, ' y '));
    // La trampa de los grados: suma 18 y 9 aristas.
    expect(FRENTE).toContain(
      `suma ${String(suma)} y tiene ${String(CLASE.aristas.length)} aristas`,
    );
  });

  it('la matriz y la lista de cada vértice son las del motor', () => {
    const tabla = filas('El «Ejemplo de clase» en las dos representaciones');
    expect(tabla.map(([v]) => v)).toEqual(V);
    tabla.forEach(([, ...resto], u) => {
      const lista = resto.pop();
      expect(resto.map(Number), letra(u)).toEqual(rep.matriz[u]);
      expect(lista, letra(u)).toBe(
        (rep.listas[u] ?? []).map((x) => `${letra(x.vertice)}(${String(x.peso)})`).join(' '),
      );
    });
  });

  it('la tabla de densidad cuenta casillas, ceros y nodos de los cuatro ejemplos', () => {
    const tabla = filas('Casillas de la matriz y nodos de las listas');
    expect(tabla.map(([e]) => e)).toEqual(EJEMPLOS_REPRESENTACION.map((e) => e.nombre));
    for (const [nombre = '', ...celdas] of tabla) {
      const e = ejemplo(EJEMPLOS_REPRESENTACION, nombre);
      const g = comprobarGrafo(e.grafo);
      const r = representar(e.grafo);
      const n = g.vertices.length;
      const ceros = r.matriz.flat().filter((x) => x === 0).length;
      const nodos = r.listas.reduce((s, l) => s + l.length, 0);
      expect(celdas.map(Number), nombre).toEqual([n, g.aristas.length, n * n, ceros, nodos]);
    }
    // «36 · 4 = 144 bytes contra 18 · 16 = 288».
    expect(CUERPO).toContain('36 · 4 = 144 bytes contra 18 · 16 = 288');
    expect(CUERPO).toContain('6 vértices y 18 nodos');
    expect(CUERPO).toContain('36 casillas en el mismo ejemplo');
  });
});

describe('teoría de la 2.5: BFS y DFS', () => {
  const bfs = ultimo(pasosBfs(EJEMPLO_CLASE.grafo, 'A'));
  const dfs = ultimo(pasosDfs(EJEMPLO_CLASE.grafo, 'A'));

  it('la tabla de la cola del BFS sigue al motor paso a paso', () => {
    const tabla = filas('BFS del «Ejemplo de clase» desde A');
    expect(tabla.map(([s]) => s)).toEqual(['—', ...bfs.orden.map(letra)]);
    const enOrden = (padre: number | null) =>
      bfs.orden.filter((v) => (bfs.padre[v] ?? null) === padre && v !== 0);
    let cola: number[] = [0];
    tabla.forEach(([sale = '', entran = '', despues = ''], k) => {
      if (k === 0) {
        expect(entran).toBe('A, nivel 0');
      } else {
        const u = V.indexOf(sale);
        cola = cola.slice(1);
        const nuevos = enOrden(u);
        cola = [...cola, ...nuevos];
        const nivel = nuevos.length > 0 ? String(bfs.nivel[nuevos[0] ?? 0]) : '';
        const lista =
          nuevos.length === 0
            ? '—'
            : nuevos.length === 1
              ? letra(nuevos[0] ?? null)
              : `${nuevos.slice(0, -1).map(letra).join(', ')} y ${letra(nuevos.at(-1) ?? null)}`;
        expect(entran, sale).toBe(nuevos.length === 0 ? '—' : `${lista}, nivel ${nivel}`);
      }
      expect(despues, sale).toBe(cola.length === 0 ? 'vacía' : cola.map(letra).join(' '));
    });
    expect(CUERPO).toContain(`El orden es **${bfs.orden.map(letra).join(' ')}**`);
  });

  it('BFS frente a DFS: los caminos de cada árbol y su largo', () => {
    const tabla = filas('De A a cada vértice en el «Ejemplo de clase»');
    expect(tabla.map(([h]) => h)).toEqual(['B', 'C', 'D', 'E', 'F']);
    for (const [hasta = '', cb, lb, cd, ld] of tabla) {
      const v = V.indexOf(hasta);
      const b = caminoPorPadres(bfs.padre, v);
      const d = caminoPorPadres(dfs.padre, v);
      expect([cb, lb, cd, ld], hasta).toEqual([
        b.map(letra).join(' '),
        String(b.length - 1),
        d.map(letra).join(' '),
        String(d.length - 1),
      ]);
    }
    expect(CUERPO).toContain(`el orden es **${dfs.orden.map(letra).join(' ')}**`);
    expect(Math.max(...pasosDfs(EJEMPLO_CLASE.grafo, 'A').map((p) => p.pila.length))).toBe(6);
  });

  it('los cuatro tipos de arista, en el orden en que los mira el DFS', () => {
    const e = ejemplo(EJEMPLOS_RECORRIDOS, 'Dirigido: los cuatro tipos de arista');
    const g = comprobarGrafo(e.grafo);
    const vistas: string[][] = [];
    const ya = new Set<string>();
    for (const p of pasosDfs(e.grafo, e.origen)) {
      for (const [k, tipo] of Object.entries(p.tipos)) {
        if (ya.has(k)) continue;
        ya.add(k);
        const a = g.aristas[Number(k)];
        if (a === undefined) throw new Error(`arista ${k}`);
        const nombre = `${g.vertices[a.desde] ?? ''} → ${g.vertices[a.hacia] ?? ''}`;
        vistas.push([nombre, tipo === 'arbol' ? 'árbol' : tipo]);
      }
    }
    const tabla = filas('Los cuatro tipos de arista').map(([a = '', t = '']) => [a, t]);
    expect(tabla).toEqual(vistas);
  });

  it('las cifras del texto: dos componentes, el ciclo de 5 y el costo del BFS', () => {
    const dos = ultimo(
      pasosDfs(ejemplo(EJEMPLOS_RECORRIDOS, 'Dos componentes (no conexo)').grafo, 'A'),
    );
    expect(dos.padre).toEqual([null, 0, 1, null, 3]);
    expect(CUERPO).toContain('el primer árbol tiene a A, B y C, y el segundo, a D y E');
    // De A a E: el BFS da A, F, E (23) y lo más barato es A, C, F, E (20).
    expect(caminoPorPadres(bfs.padre, 4)).toEqual([0, 5, 4]);
    expect(CUERPO).toContain('el BFS da A, F, E, con 2 aristas y costo 14 + 9 = 23');
    expect(CUERPO).toContain('A, C, F, E, con 3 aristas y costo 9 + 2 + 9 = 20');
    expect(FRENTE).toContain('el BFS da A → F → E, que tiene 2 aristas y cuesta 23');
  });
});

describe('teoría de la 2.5: Dijkstra', () => {
  const pasos = pasosDijkstra(EJEMPLO_CLASE.grafo, 'A');
  const fin = ultimo(pasos);

  it('la tabla a mano es la del motor, celda por celda', () => {
    const tabla = filas('La tabla de Dijkstra del «Ejemplo de clase» desde A');
    const esperada = fin.tabla.map((f) => [
      f.elige === null ? 'inicio' : letra(f.elige),
      ...f.celdas.map((c) =>
        c.marca === 'yaDefinitiva'
          ? '—'
          : `${c.d === null ? '∞' : String(c.d)}${c.pi === null ? '' : `,${letra(c.pi)}`}${c.marca === 'definitiva' ? '*' : ''}`,
      ),
    ]);
    expect(tabla).toEqual(esperada);
  });

  it('el resultado: costo, camino y lo que costaría el camino del BFS', () => {
    const bfs = ultimo(pasosBfs(EJEMPLO_CLASE.grafo, 'A'));
    const tabla = filas('El resultado desde A en el «Ejemplo de clase»');
    expect(tabla.map(([h]) => h)).toEqual(V);
    for (const [hasta = '', c, camino, delBfs] of tabla) {
      const v = V.indexOf(hasta);
      expect([c, camino, delBfs], hasta).toEqual([
        String(fin.d[v]),
        caminoMinimo(fin.pi, fin.d, v).map(letra).join(' → '),
        String(costo(caminoPorPadres(bfs.padre, v))),
      ]);
    }
  });

  it('las cifras del texto: F baja de 14 a 11, el empate D–E y los inalcanzables', () => {
    const f = fin.tabla.map((fila) => fila.celdas[5]);
    expect(f[1]).toMatchObject({ d: 14, pi: 0 });
    expect(f[3]).toMatchObject({ d: 11, pi: 2, marca: 'bajo' });
    expect(fin.tabla[4]?.elige).toBe(5);
    expect(fin.tabla[4]?.celdas[3]?.d).toBe(20);
    expect(fin.tabla[4]?.celdas[4]?.d).toBe(20);
    expect(fin.tabla[5]?.elige).toBe(3);
    // D tenía 22 cuando se eligió C y bajó a 20 pasando por C.
    expect(fin.tabla[2]?.celdas[3]?.d).toBe(22);
    expect(fin.tabla[3]?.celdas[3]).toMatchObject({ d: 20, pi: 2 });
    const atajos = ultimo(
      pasosDijkstra(ejemplo(EJEMPLOS_DIJKSTRA, 'Atajos que mejoran').grafo, 'A'),
    );
    expect(atajos.tabla[1]?.celdas[1]?.d).toBe(4);
    expect(atajos.d[1]).toBe(3);
    expect(CUERPO).toContain('B empieza a 4 de A y, pasando por C, baja a 3');
    const inal = ultimo(
      pasosDijkstra(ejemplo(EJEMPLOS_DIJKSTRA, 'Hay vértices inalcanzables (dirigido)').grafo, 'A'),
    );
    expect(inal.d.slice(3)).toEqual([null, null]);
  });

  it('el ejemplo con un peso negativo da 2 y la respuesta correcta es 1', () => {
    // El motor no admite pesos negativos (el editor tampoco): se comprueba con un
    // Dijkstra literal y con la relajación repetida de todas las aristas.
    const aristas: [number, number, number][] = [
      [0, 1, 2],
      [0, 2, 3],
      [2, 1, -2],
    ];
    const n = 3;
    const d = [0, Infinity, Infinity];
    const S = [false, false, false];
    for (let vuelta = 0; vuelta < n; vuelta++) {
      let u = -1;
      for (let v = 0; v < n; v++) if (!S[v] && (u === -1 || (d[v] ?? 0) < (d[u] ?? 0))) u = v;
      S[u] = true;
      for (const [a, b, w] of aristas)
        if (a === u && !S[b] && (d[u] ?? 0) + w < (d[b] ?? 0)) d[b] = (d[u] ?? 0) + w;
    }
    const real = [0, Infinity, Infinity];
    for (let k = 0; k < n; k++)
      for (const [a, b, w] of aristas)
        if ((real[a] ?? 0) + w < (real[b] ?? 0)) real[b] = (real[a] ?? 0) + w;
    expect([d[1], real[1]]).toEqual([2, 1]);
    expect(CUERPO).toContain('A → B cuesta 2, A → C cuesta 3 y C → B cuesta −2');
    expect(CUERPO).toContain('3 + (−2) = 1, menos que 2');
    expect(CUERPO).toContain('Dijkstra contesta 2 y la respuesta correcta es 1');
  });
});

describe('teoría de la 2.5: bipartito', () => {
  it('la tabla de los cuatro ejemplos: los grupos o el ciclo impar', () => {
    const tabla = filas('Los cuatro ejemplos del bloque vivo: los dos grupos');
    expect(tabla.map(([e]) => e)).toEqual(EJEMPLOS_BIPARTITO.map((e) => e.nombre));
    for (const [nombre = '', si, detalle] of tabla) {
      const e = ejemplo(EJEMPLOS_BIPARTITO, nombre);
      const g = comprobarGrafo(e.grafo);
      const p = ultimo(pasosBipartito(e.grafo));
      expect(si, nombre).toBe(p.bipartito === true ? 'Sí' : 'No');
      if (p.conflicto === null) {
        const de = (k: number) => g.vertices.filter((_, i) => p.grupo[i] === k).join(', ');
        expect(detalle, nombre).toBe(`1: ${de(0)} · 2: ${de(1)}`);
      } else {
        const c = p.conflicto.ciclo.map((i) => g.vertices[i] ?? '?');
        expect(detalle, nombre).toBe(
          `${[...c, c[0]].join(', ')} (${String(p.conflicto.aristasCiclo.length)} aristas)`,
        );
        expect(p.conflicto.aristasCiclo.length % 2, nombre).toBe(1);
      }
    }
  });

  it('el ciclo de 5: C y D en el nivel 2, k = 2 y 2k + 1 aristas', () => {
    const e = ejemplo(EJEMPLOS_BIPARTITO, 'Ciclo de 5 (no)');
    const bfs = ultimo(pasosBfs(e.grafo, 'A'));
    expect([bfs.nivel[2], bfs.nivel[3]]).toEqual([2, 2]);
    expect(caminoPorPadres(bfs.padre, 2)).toEqual([0, 1, 2]);
    expect(caminoPorPadres(bfs.padre, 3)).toEqual([0, 4, 3]);
    expect(CUERPO).toContain('C y D están los dos en el nivel 2');
    expect(CUERPO).toContain('C va a B y a A; D va a E y a A');
    expect(CUERPO).toContain('2 · 2 + 1 = 5 aristas');
    expect(CUERPO).toContain('choca en la arista C–D');
  });
});

describe('los enlaces de las recetas de la 2.5', () => {
  const ESTUDIOS: Record<string, DefinicionEstudioCodigo> = {
    'grafo-matriz-cpp': ESTUDIO_GRAFO_MATRIZ_CPP,
    'grafo-lista-cpp': ESTUDIO_GRAFO_LISTA_CPP,
  };

  it('cada enlace va al principio de un tramo de su Estudio y su rango cierra un tramo', () => {
    const enlaces = [
      ...MDX.matchAll(
        /\[líneas? (\d+)(?:( a | y )(\d+))?\]\(#estudio-(grafo-matriz-cpp|grafo-lista-cpp)-l(\d+)\)/g,
      ),
    ];
    expect(enlaces.length).toBeGreaterThanOrEqual(60);
    expect(enlaces.length).toBe(MDX.split('](#estudio-').length - 1);
    for (const [todo, a, sep, b, id = '', ancla] of enlaces) {
      const tramos = ESTUDIOS[id]?.tramos ?? [];
      expect(tramos.length, todo).toBeGreaterThan(0);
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
      ['grafo-matriz-cpp', 28, 'm = new int*[n];'],
      ['grafo-matriz-cpp', 29, 'for (int i = 0; i < n; i++) {'],
      ['grafo-matriz-cpp', 31, 'for (int j = 0; j < n; j++) {'],
      ['grafo-matriz-cpp', 58, '*(*(m + u) + v) = peso;'],
      ['grafo-matriz-cpp', 59, 'if (!dirigido) {'],
      ['grafo-matriz-cpp', 54, 'return *(*(m + u) + v);'],
      ['grafo-matriz-cpp', 65, 'int g = 0;'],
      ['grafo-matriz-cpp', 75, 'int g = 0;'],
      ['grafo-matriz-cpp', 38, 'for (int i = 0; i < n; i++) {'],
      ['grafo-lista-cpp', 13, 'cabeza = new NodoAdy*[n];'],
      ['grafo-lista-cpp', 14, 'for (int i = 0; i < n; i++) {'],
      ['grafo-lista-cpp', 35, 'if (p == NULL || v < p->getDestino()) {'],
      ['grafo-lista-cpp', 41, 'while (p->getSig() != NULL && p->getSig()->getDestino() < v) {'],
      ['grafo-lista-cpp', 58, 'insertarOrdenado(u, v, peso);'],
      ['grafo-lista-cpp', 59, 'if (!dirigido) {'],
      ['grafo-lista-cpp', 49, 'for (NodoAdy* p = *(cabeza + u); p != NULL; p = p->getSig()) {'],
      ['grafo-lista-cpp', 95, 'bool* visto = new bool[n];'],
      ['grafo-lista-cpp', 98, 'for (int i = 0; i < n; i++) {'],
      ['grafo-lista-cpp', 105, '*(visto + s) = true;'],
      ['grafo-lista-cpp', 109, 'while (!cola.estaVacia()) {'],
      ['grafo-lista-cpp', 110, 'int u = cola.desencolar();'],
      ['grafo-lista-cpp', 112, 'for (NodoAdy* p = *(cabeza + u); p != NULL; p = p->getSig()) {'],
      ['grafo-lista-cpp', 114, 'if (!*(visto + v)) {'],
      ['grafo-lista-cpp', 115, '*(visto + v) = true;'],
      ['grafo-lista-cpp', 116, '*(nivel + v) = *(nivel + u) + 1;'],
      ['grafo-lista-cpp', 118, 'cola.encolar(v);'],
      ['grafo-lista-cpp', 125, 'if (!*(visto + i)) {'],
      ['grafo-lista-cpp', 153, '*(estado + u) = 1;'],
      ['grafo-lista-cpp', 155, 'for (NodoAdy* p = *(cabeza + u); p != NULL; p = p->getSig()) {'],
      ['grafo-lista-cpp', 157, 'if (*(estado + v) == 0) {'],
      ['grafo-lista-cpp', 161, '*(padre + v) = u;'],
      ['grafo-lista-cpp', 162, 'dfsVisitar(v, estado, d, f, padre);'],
      ['grafo-lista-cpp', 165, 'cout << "  ";'],
      ['grafo-lista-cpp', 143, 'if (*(estado + v) == 1) {'],
      ['grafo-lista-cpp', 170, '*(estado + u) = 2;'],
      ['grafo-lista-cpp', 179, 'for (int i = 0; i < n; i++) {'],
      ['grafo-lista-cpp', 187, 'dfsVisitar(s, estado, d, f, padre);'],
      ['grafo-lista-cpp', 188, 'for (int i = 0; i < n; i++) {'],
      ['grafo-matriz-cpp', 147, 'int* d = new int[n];'],
      ['grafo-matriz-cpp', 150, 'for (int i = 0; i < n; i++) {'],
      ['grafo-matriz-cpp', 155, '*(d + s) = 0;'],
      ['grafo-matriz-cpp', 165, 'for (int vuelta = 0; vuelta < n; vuelta++) {'],
      ['grafo-matriz-cpp', 169, 'if (!*(S + v) && (u == -1 || *(d + v) < *(d + u))) {'],
      ['grafo-matriz-cpp', 173, 'if (*(d + u) == INF) {'],
      ['grafo-matriz-cpp', 177, '*(S + u) = true;'],
      ['grafo-matriz-cpp', 179, 'for (int v = 0; v < n; v++) {'],
      ['grafo-matriz-cpp', 181, 'if (peso == 0) {'],
      ['grafo-matriz-cpp', 184, 'if (*(S + v)) {'],
      ['grafo-matriz-cpp', 187, 'if (*(d + u) + peso < *(d + v)) {'],
      ['grafo-matriz-cpp', 188, '*(d + v) = *(d + u) + peso;'],
      ['grafo-matriz-cpp', 189, '*(pi + v) = u;'],
      ['grafo-matriz-cpp', 139, 'if (*(pi + v) != -1) {'],
      ['grafo-matriz-cpp', 143, "cout << char('A' + v);"],
      ['grafo-matriz-cpp', 251, 'for (int i = 0; i < n; i++) {'],
      ['grafo-matriz-cpp', 257, 'for (int i = 0; i < n; i++) {'],
      ['grafo-matriz-cpp', 261, '*(color + i) = 0;'],
      ['grafo-matriz-cpp', 263, 'while (!cola.estaVacia()) {'],
      ['grafo-matriz-cpp', 266, 'for (int v = 0; v < n; v++) {'],
      ['grafo-matriz-cpp', 270, 'if (*(color + v) == -1) {'],
      ['grafo-matriz-cpp', 271, '*(color + v) = 1 - *(color + u);'],
      ['grafo-matriz-cpp', 272, '*(padre + v) = u;'],
      ['grafo-matriz-cpp', 274, '} else if (*(color + v) == *(color + u)) {'],
      [
        'grafo-matriz-cpp',
        275,
        'cout << "No es bipartito: " << char(\'A\' + u) << " y " << char(\'A\' + v)',
      ],
      ['grafo-matriz-cpp', 279, 'delete[] color;'],
      ['grafo-matriz-cpp', 286, 'cout << "Es bipartito:";'],
    ];
    const anclas = [...MDX.matchAll(/#estudio-([a-z-]+-cpp)-l(\d+)/g)].map(
      (m) => [m[1], Number(m[2])] as const,
    );
    expect(anclas).toEqual(esperados.map(([id, n]) => [id, n]));
    const dir = 'cpp/estructura-de-datos/2-5-grafos/';
    const archivos: Record<string, string[]> = {
      'grafo-matriz-cpp': readFileSync(`${dir}grafo-matriz/GrafoMatriz.cpp`, 'utf8').split(/\r?\n/),
      'grafo-lista-cpp': readFileSync(`${dir}grafo-lista/GrafoLista.cpp`, 'utf8').split(/\r?\n/),
    };
    for (const [id, n, texto] of esperados) {
      const linea = archivos[id]?.[n - 1] ?? '';
      expect(linea.replace(/\s*\/\/.*$/, '').trim(), `${id}:${String(n)}`).toBe(texto);
    }
  });
});

describe('nada de la teoría ni de los Estudios adelanta los bugs propuestos para D2', () => {
  // Candidatos (los confirma el usuario en D2): en dijkstra, guardar solo el peso
  // de la arista en vez de sumarlo (GrafoMatriz.cpp, línea 188); en dfsVisitar,
  // sin flechas, olvidar que la arista al padre no cuenta (GrafoLista.cpp, línea
  // 163); y en tipoArista, avance y cruce con la comparación de tiempos al revés
  // (GrafoLista.cpp, línea 146). Describir el código correcto está bien; lo que
  // no puede haber es un aviso de qué pasa con el error.
  const DIR = 'cpp/estructura-de-datos/2-5-grafos/';
  const CULPABLES = [
    {
      archivo: `${DIR}grafo-matriz/GrafoMatriz.cpp`,
      linea: 188,
      codigo: '*(d + v) = *(d + u) + peso;',
    },
    {
      archivo: `${DIR}grafo-lista/GrafoLista.cpp`,
      linea: 163,
      codigo: '} else if (dirigido || (*(estado + v) == 1 && v != *(padre + u))) {',
    },
    {
      archivo: `${DIR}grafo-lista/GrafoLista.cpp`,
      linea: 146,
      codigo: 'if (*(d + u) < *(d + v)) {',
    },
  ] as const;
  const estudios = [ESTUDIO_GRAFO_MATRIZ_CPP, ESTUDIO_GRAFO_LISTA_CPP]
    .flatMap((d) => d.tramos)
    .map((t) => [t.corta, ...Object.values(t.mas ?? {})].join(' '))
    .join(' ');
  const todo = `${TODO} ${plano(estudios)}`;

  it('el pie que vigila tests/dist/sitio.test.ts sigue en el borrador', () => {
    expect(MDX).toContain('<Figura pie="Las palabras del grafo, con el «Ejemplo de clase».');
  });

  it('las líneas culpables siguen donde se reservaron', () => {
    for (const c of CULPABLES) {
      const linea = readFileSync(c.archivo, 'utf8').split(/\r?\n/)[c.linea - 1] ?? '';
      expect(linea.replace(/\s*\/\/.*$/, '').trim(), `${c.archivo}:${String(c.linea)}`).toBe(
        c.codigo,
      );
    }
  });

  it('ningún texto describe el error ni su síntoma', () => {
    expect(todo).not.toMatch(/d\[v\] = peso|\(d \+ v\)\) = peso/);
    expect(todo).not.toMatch(
      /sin sumar|olvid\w*[^.]{0,30}sum|solo el peso de la (?:última )?arista/i,
    );
    expect(todo).not.toMatch(/arista al padre[^.]*retroceso|retroceso[^.]*arista al padre/i);
    expect(todo).not.toMatch(/(?:ciclo|retroceso)[^.]*(?:en un|del) árbol de 7|falso ciclo/i);
    expect(todo).not.toMatch(/avance[^.]*cruce[^.]*al revés|invert\w*[^.]*(?:avance|cruce)/i);
  });

  it('los tramos de esas líneas no traen «Error que evita»', () => {
    const tramo = (d: DefinicionEstudioCodigo, n: number) =>
      d.tramos.find((t) => t.lineas.some((l) => l.n === n));
    for (const [d, n] of [
      [ESTUDIO_GRAFO_MATRIZ_CPP, 188],
      [ESTUDIO_GRAFO_LISTA_CPP, 163],
      [ESTUDIO_GRAFO_LISTA_CPP, 146],
    ] as const) {
      const t = tramo(d, n);
      expect(t, `${d.archivo}:${String(n)}`).toBeDefined();
      expect(t?.mas?.error, `${d.archivo}:${String(n)}`).toBeUndefined();
    }
  });

  it('ninguna trampa trata de esas líneas', () => {
    const desde = FRENTE.indexOf('trampas:');
    const hasta = FRENTE.indexOf('papel:');
    expect(desde).toBeGreaterThan(-1);
    expect(hasta).toBeGreaterThan(desde + 1000);
    const trampas = FRENTE.slice(desde, hasta);
    expect(trampas).not.toMatch(/predecesor|padre|avance|cruce/i);
  });
});
