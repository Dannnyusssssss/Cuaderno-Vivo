// El C++ de la 2.5 (GrafoMatriz y GrafoLista) y los motores de los bloques de
// grafos (engines/representacion-grafo.ts, recorridos-grafo.ts, dijkstra.ts y
// bipartito.ts) no divergen: en cada caso publicado, el grafo que el programa
// va armando —cada «Arista …: listo» de su salida— se pasa al motor, y cada
// consulta que el programa responde coincide con la del motor sobre ese mismo
// grafo: la matriz, los grados, las listas en orden alfabético, la tabla a mano
// de Dijkstra fila por fila, si corta, los caminos mínimos, el reparto en dos
// grupos o el choque con su ciclo impar, el BFS (orden, nivel y padre) y el DFS
// (cada arista que mira, con su tipo, cada reinicio, el orden y los tiempos).
// Los casos 1 son los ejemplos de clase del motor y los topes del main son los
// del simulador.
//
// Aquí solo se leen las salidas: que cada *.entrada.txt produzca exactamente su
// *.salida.txt (en las dos vistas de punteros) lo exige check:cpp al compilar y
// correr cada caso.
//
// La prueba diferencial con miles de grafos al azar (de 1 a 8 vértices, hasta
// 20 aristas, con y sin flechas y pesos; cada consulta desde cada origen) se
// corrió al escribir los ejercicios con un script que no forma parte del repo;
// aquí quedan atados los casos que se publican.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { pasosBipartito } from '../src/engines/bipartito.ts';
import { caminoMinimo, pasosDijkstra } from '../src/engines/dijkstra.ts';
import {
  EJEMPLO_CLASE,
  EJEMPLO_CLASE_DIRIGIDO,
  TOPES_GRAFO,
  type EntradaArista,
  type EntradaGrafo,
} from '../src/engines/grafo-comun.ts';
import { pasosBfs, pasosDfs } from '../src/engines/recorridos-grafo.ts';
import { representar } from '../src/engines/representacion-grafo.ts';
import { carpetaEjercicio, leerMeta } from '../src/lib/ejercicios-cpp.ts';

type Programa = 'grafo-matriz' | 'grafo-lista';
const RUTA = (p: Programa) => `estructura-de-datos/2-5-grafos/${p}`;

const leer = (p: Programa, archivo: string) =>
  readFileSync(join(carpetaEjercicio(RUTA(p)), archivo), 'utf8').replace(/\r\n?/g, '\n');

const casos = (p: Programa) => leerMeta(RUTA(p)).casos.map((c) => c.id);

const tokens = (linea: string) => linea.trim().split(/\s+/);

// ---------------------------------------------------------------------------
// Lectura de una salida

/** Lo que respondió el programa a una opción del menú, con el grafo de ese momento. */
interface Tramo {
  readonly texto: string;
  readonly grafo: EntradaGrafo;
}

interface Corrida {
  readonly grafo: EntradaGrafo;
  readonly tramos: readonly Tramo[];
  /** Cuántas veces dijo «Ya hay 20 aristas: es el tope.». */
  readonly topes: number;
}

/**
 * Sigue la salida: la cabecera dice los vértices, las flechas y los pesos; cada
 * «Arista …: listo» agrega una arista; cada otra respuesta queda con una copia
 * del grafo de ese momento.
 */
function leerCorrida(salida: string): Corrida {
  const cabecera = /Grafo (no dirigido|dirigido) (con|sin) pesos, vertices de A a ([A-H])\./.exec(
    salida,
  );
  if (cabecera === null) throw new Error('Sin cabecera del grafo.');
  const n = (cabecera[3] ?? 'A').charCodeAt(0) - 64;
  const dirigido = cabecera[1] === 'dirigido';
  const ponderado = cabecera[2] === 'con';
  const vertices = Array.from({ length: n }, (_, i) => String.fromCharCode(65 + i));
  const aristas: EntradaArista[] = [];
  const foto = (): EntradaGrafo => ({ vertices, aristas: [...aristas], dirigido, ponderado });
  const tramos: Tramo[] = [];
  let topes = 0;
  // La primera parte es la cabecera; cada otra empieza tras un «Opcion: ».
  for (const texto of salida.split(/(?:^|\n)Opcion: /).slice(1)) {
    const agregada = /Arista ([A-H])(->|-)([A-H])(?: con peso (\d+))?: listo\./.exec(texto);
    if (agregada !== null) {
      const [, desde = '', flecha, hacia = '', peso] = agregada;
      expect(flecha === '->').toBe(dirigido);
      expect(peso !== undefined).toBe(ponderado);
      aristas.push(peso === undefined ? { desde, hacia } : { desde, hacia, peso: Number(peso) });
    } else {
      if (texto.includes('Ya hay 20 aristas: es el tope.')) topes++;
      tramos.push({ texto, grafo: foto() });
    }
  }
  return { grafo: foto(), tramos, topes };
}

/** Las aristas sin orden ni sentido (sin flechas): para comparar con un ejemplo del motor. */
const juego = (g: EntradaGrafo) =>
  g.aristas
    .map((a) => {
      const [x, y] = g.dirigido || a.desde < a.hacia ? [a.desde, a.hacia] : [a.hacia, a.desde];
      return `${x}${y}${String(a.peso ?? '')}`;
    })
    .sort();

const letra = (g: EntradaGrafo, i: number | null) => (i === null ? '-' : (g.vertices[i] ?? '?'));

// ---------------------------------------------------------------------------
// Cada consulta contra su motor

/** Qué se comprobó en los casos de un programa (para exigir que todo se cubra). */
type Visto = Set<string>;

function revisarMatriz(texto: string, g: EntradaGrafo, visto: Visto) {
  const filas = texto.split('\n').filter((x) => /^[A-H] \| /.test(x));
  expect(filas.map((x) => tokens(x.slice(4)).map(Number))).toEqual(representar(g).matriz);
  visto.add('matriz');
}

function revisarGrados(texto: string, g: EntradaGrafo, visto: Visto) {
  const { matriz } = representar(g);
  const sale = matriz.map((f) => f.filter((x) => x !== 0).length);
  const entra = g.vertices.map((_, j) => matriz.filter((f) => f[j] !== 0).length);
  const lineas = texto.split('\n');
  if (g.dirigido) {
    expect(lineas.filter((x) => /^[A-H]: sale /.test(x))).toEqual(
      g.vertices.map((v, i) => `${v}: sale ${String(sale[i])}, entra ${String(entra[i])}`),
    );
    expect(texto).toContain(`Aristas = ${String(g.aristas.length)} = suma de las salidas`);
  } else {
    expect(lineas.filter((x) => x.startsWith('grado('))).toEqual(
      g.vertices.map((v, i) => `grado(${v}) = ${String(sale[i])}`),
    );
    expect(texto).toContain(`= 2 x ${String(g.aristas.length)} aristas`);
  }
  visto.add(g.dirigido ? 'grados con flechas' : 'grados sin flechas');
}

function revisarDijkstra(texto: string, g: EntradaGrafo, visto: Visto) {
  const origen = /Dijkstra desde ([A-H]) /.exec(texto)?.[1] ?? '';
  const pasos = pasosDijkstra(g, origen);
  const fin = pasos.at(-1);
  if (fin === undefined) throw new Error('Dijkstra sin pasos');
  const lineas = texto.split('\n');
  // La tabla a mano: «inicio» y una fila por elegido; cada celda «d,pi», «*» o «-».
  const filasC = lineas
    .filter((x) => /^ {2}(inicio|elige [A-H])/.test(x))
    .map((x) => {
      const t = tokens(x);
      return t[0] === 'inicio' ? t : [`elige ${t[1] ?? ''}`, ...t.slice(2)];
    });
  const filasM = fin.tabla.map((f) => [
    f.elige === null ? 'inicio' : `elige ${letra(g, f.elige)}`,
    ...f.celdas.map((c) =>
      c.marca === 'yaDefinitiva'
        ? '-'
        : c.d === null
          ? 'INF'
          : `${String(c.d)}${c.pi === null ? '' : `,${letra(g, c.pi)}`}${c.marca === 'definitiva' ? '*' : ''}`,
    ),
  ]);
  expect(filasC).toEqual(filasM);
  const corta = pasos.some((p) => p.linea === 'dijkstra.corta');
  expect(texto.includes('Los que faltan tienen d = INF')).toBe(corta);
  // Los caminos mínimos, siguiendo pi hacia atrás.
  expect(lineas.filter((x) => /^ {2}[A-H]: (costo|inalcanzable)/.test(x))).toEqual(
    g.vertices.map((v, i) => {
      const d = fin.d[i] ?? null;
      if (d === null) return `  ${v}: inalcanzable`;
      const camino = caminoMinimo(fin.pi, fin.d, i).map((x) => letra(g, x));
      return `  ${v}: costo ${String(d)}, camino ${camino.join(' -> ')}`;
    }),
  );
  visto.add('dijkstra');
  if (corta) visto.add('dijkstra corta');
  if (fin.tabla.some((f) => f.celdas.some((c) => c.marca === 'yaDefinitiva')))
    visto.add('dijkstra ya definitiva');
}

function revisarBipartito(texto: string, g: EntradaGrafo, visto: Visto) {
  const ult = pasosBipartito(g).at(-1);
  if (ult === undefined) throw new Error('Bipartito sin pasos');
  const lineas = texto.split('\n');
  const veredicto = lineas.find((x) => x.includes('bipartito')) ?? '';
  if (ult.bipartito === true) {
    const grupo = (k: number) => g.vertices.filter((_, i) => ult.grupo[i] === k).join(' ');
    expect(veredicto).toBe(
      `Es bipartito: grupo 1 = ${grupo(0)}; grupo 2 = ${grupo(1) === '' ? '(vacio)' : grupo(1)}`,
    );
    visto.add('bipartito sí');
  } else {
    const c = ult.conflicto;
    if (c === null) throw new Error('Choque sin conflicto');
    const u = String(ult.variables['u']);
    const v = String(ult.variables['v']);
    const iu = g.vertices.indexOf(u);
    expect(veredicto).toBe(
      `No es bipartito: ${u} y ${v} son vecinos y los dos estan en el grupo ${String((ult.grupo[iu] ?? 0) + 1)}.`,
    );
    const ciclo = [...c.ciclo, iu].map((x) => letra(g, x)).join(' -> ');
    expect(lineas.find((x) => x.startsWith('Ciclo impar'))).toBe(
      `Ciclo impar: ${ciclo} (${String(c.aristasCiclo.length)} aristas)`,
    );
    visto.add('bipartito no');
  }
}

function revisarListas(texto: string, g: EntradaGrafo, visto: Visto) {
  const { listas } = representar(g);
  expect(texto.split('\n').filter((x) => /^[A-H] ->/.test(x))).toEqual(
    listas.map(
      (l, i) =>
        `${letra(g, i)} ->` +
        (l.length === 0
          ? ' (sin vecinos)'
          : l
              .map((x) => ` ${letra(g, x.vertice)}${g.ponderado ? `(${String(x.peso)})` : ''}`)
              .join('')),
    ),
  );
  visto.add('listas');
}

function revisarBfs(texto: string, g: EntradaGrafo, visto: Visto) {
  const origen = /Orden BFS desde ([A-H]):/.exec(texto)?.[1] ?? '';
  const fin = pasosBfs(g, origen).at(-1);
  if (fin === undefined) throw new Error('BFS sin pasos');
  const desde = texto.slice(texto.indexOf('Orden BFS desde')).split('\n');
  expect(desde.slice(0, g.vertices.length + 1)).toEqual([
    `Orden BFS desde ${origen}: ${fin.orden.map((x) => letra(g, x)).join(' ')}`,
    ...g.vertices.map((v, i) => {
      const nivel = fin.nivel[i] ?? null;
      return nivel === null
        ? `  ${v}: no se llega desde ${origen}`
        : `  ${v}: nivel ${String(nivel)}, padre ${letra(g, fin.padre[i] ?? null)}`;
    }),
  ]);
  visto.add('bfs');
  if (fin.nivel.includes(null)) visto.add('bfs no llega');
}

function revisarDfs(texto: string, g: EntradaGrafo, visto: Visto) {
  const origen = /DFS desde ([A-H]) \(/.exec(texto)?.[1] ?? '';
  const pasos = pasosDfs(g, origen);
  const fin = pasos.at(-1);
  if (fin === undefined) throw new Error('DFS sin pasos');
  const tramo = texto.slice(texto.indexOf('DFS desde')).split('\n');
  const corte = tramo.findIndex((x) => x.startsWith('Orden DFS:'));
  // Cada arista que mira, en el mismo orden y con el mismo tipo, y cada reinicio.
  const flecha = g.dirigido ? '->' : '-';
  const eventos: string[] = [];
  for (const p of pasos) {
    const u = String(p.variables['u']);
    if (p.linea === 'dfsVisitar.baja') {
      eventos.push(`  ${u}${flecha}${String(p.variables['v'])}: arbol`);
      visto.add('dfs arbol');
    } else if (p.linea === 'dfsVisitar.mira') {
      const k = Number(Object.entries(p.aristas).find(([, e]) => e === 'mira')?.[0]);
      const tipo = p.tipos[k] ?? '?';
      eventos.push(`  ${u}${flecha}${String(p.variables['v'])}: ${tipo}`);
      visto.add(`dfs ${tipo}`);
    } else if (p.linea === 'dfs.reinicia') {
      eventos.push(`  ${u} sigue sin descubrir: empieza otro arbol desde ese vertice`);
      visto.add('dfs reinicia');
    }
  }
  expect(tramo.slice(1, corte)).toEqual(eventos);
  expect(tramo.slice(corte, corte + g.vertices.length + 1)).toEqual([
    `Orden DFS: ${fin.orden.map((x) => letra(g, x)).join(' ')}`,
    ...g.vertices.map(
      (v, i) =>
        `  ${v}: d=${String(fin.d[i])} f=${String(fin.f[i])}, padre ${letra(g, fin.padre[i] ?? null)}`,
    ),
  ]);
  visto.add('dfs');
}

/**
 * Las respuestas que no consultan nada: un error al agregar una arista (sin
 * «listo»), una opción o una entrada inválida, el tope, salir o el fin de datos.
 */
const SIN_CONSULTA =
  /^(Desde \(|Opcion invalida|Entrada invalida|Ya hay 20 aristas: es el tope\.|Fin\.)|\nNo hay mas datos\.\n/;

/**
 * Cada tramo con su revisión. Un tramo que no se reconoce como consulta tiene que
 * ser una respuesta sin consulta; si no, falla (un formato cambiado no se salta).
 */
function revisar(programa: Programa, tramo: Tramo, visto: Visto) {
  const { texto, grafo } = tramo;
  if (programa === 'grafo-matriz') {
    if (/^ {4}A/.test(texto)) revisarMatriz(texto, grafo, visto);
    else if (/^(grado\(|A: sale )/.test(texto)) revisarGrados(texto, grafo, visto);
    else if (/^Origen \([^)]*\): Dijkstra desde/.test(texto)) revisarDijkstra(texto, grafo, visto);
    else if (/^(Es|No es) bipartito/.test(texto)) revisarBipartito(texto, grafo, visto);
    else return sinConsulta(texto);
  } else {
    if (texto.startsWith('A ->')) revisarListas(texto, grafo, visto);
    else if (/^Origen \([^)]*\): Orden BFS/.test(texto)) revisarBfs(texto, grafo, visto);
    else if (/^Origen \([^)]*\): DFS desde/.test(texto)) revisarDfs(texto, grafo, visto);
    else return sinConsulta(texto);
  }
  return true;
}

function sinConsulta(texto: string): false {
  expect(SIN_CONSULTA.test(texto), `respuesta sin reconocer:\n${texto.slice(0, 200)}`).toBe(true);
  return false;
}

/** Revisa todos los casos de un programa y devuelve lo que se vio en ellos. */
function revisarCasos(p: Programa): Visto {
  const visto: Visto = new Set();
  for (const id of casos(p)) {
    for (const t of leerCorrida(leer(p, `casos/${id}.salida.txt`)).tramos) revisar(p, t, visto);
  }
  return visto;
}

// ---------------------------------------------------------------------------

const PROGRAMAS: readonly Programa[] = ['grafo-matriz', 'grafo-lista'];

const QUE_SE_CUBRE: Readonly<Record<Programa, readonly string[]>> = {
  'grafo-matriz': [
    'matriz',
    'grados con flechas',
    'grados sin flechas',
    'dijkstra',
    'dijkstra corta',
    'dijkstra ya definitiva',
    'bipartito sí',
    'bipartito no',
  ],
  'grafo-lista': [
    'listas',
    'bfs',
    'bfs no llega',
    'dfs',
    'dfs arbol',
    'dfs retroceso',
    'dfs avance',
    'dfs cruce',
    'dfs reinicia',
  ],
};

describe.each(PROGRAMAS)('%s: cada consulta de cada caso publicado, contra el motor', (p) => {
  it.each(casos(p))('caso %s', (id) => {
    const corrida = leerCorrida(leer(p, `casos/${id}.salida.txt`));
    const revisados = corrida.tramos.filter((t) => revisar(p, t, new Set())).length;
    expect(revisados).toBeGreaterThan(0);
    expect(corrida.grafo.aristas.length).toBeLessThanOrEqual(TOPES_GRAFO.maxAristas);
  });

  it('entre todos los casos se ve cada consulta y cada caso borde', () => {
    const visto = revisarCasos(p);
    expect([...QUE_SE_CUBRE[p]].filter((x) => !visto.has(x))).toEqual([]);
  });

  it('una respuesta con otro formato no se salta: falla', () => {
    const tramo = { texto: 'Origen (A a F): Distancias desde A\n', grafo: EJEMPLO_CLASE.grafo };
    expect(() => revisar(p, tramo, new Set())).toThrow(/respuesta sin reconocer/);
  });
});

describe('los ejemplos de clase y los topes son los del simulador', () => {
  it('el caso 1 de los dos programas es el ejemplo de clase', () => {
    for (const p of PROGRAMAS) {
      const { grafo } = leerCorrida(leer(p, 'casos/1.salida.txt'));
      expect(grafo.vertices).toEqual(EJEMPLO_CLASE.grafo.vertices);
      expect(grafo.dirigido).toBe(false);
      expect(grafo.ponderado).toBe(true);
      expect(juego(grafo)).toEqual(juego(EJEMPLO_CLASE.grafo));
    }
  });

  it('el caso 2 de la matriz es el ejemplo de clase con flechas', () => {
    const { grafo } = leerCorrida(leer('grafo-matriz', 'casos/2.salida.txt'));
    expect(grafo.dirigido).toBe(true);
    expect(juego(grafo)).toEqual(juego(EJEMPLO_CLASE_DIRIGIDO.grafo));
  });

  it('vértices, aristas y pesos con los mismos topes', () => {
    const { minVertices, maxVertices, maxAristas, pesoMin, pesoMax } = TOPES_GRAFO;
    for (const p of PROGRAMAS) {
      const todas = casos(p).map((id) => leer(p, `casos/${id}.salida.txt`));
      expect(
        todas.every((s) =>
          s.startsWith(`Vertices (${String(minVertices)} a ${String(maxVertices)}): `),
        ),
      ).toBe(true);
      expect(
        todas.some((s) => s.includes(`Peso (${String(pesoMin)} a ${String(pesoMax)}): `)),
      ).toBe(true);
      // Un caso llega al tope: 20 aristas y la 21.ª rechazada.
      const alTope = todas.map(leerCorrida).filter((c) => c.topes > 0);
      expect(alTope.length).toBeGreaterThan(0);
      for (const c of alTope) expect(c.grafo.aristas).toHaveLength(maxAristas);
    }
  });
});
