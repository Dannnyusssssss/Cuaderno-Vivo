// Vista de los bloques de grafos de la 2.5 (src/lib/vista-grafo.ts): posiciones
// fijas sin choques en todos los ejemplos, estados de los motores llevados al
// dibujo y a los paneles, escena de cada paso armada solo con las listas
// blancas (html-datos.ts y svg-datos.ts), ids únicos por cara, grafos al azar
// del dominio del editor y los nombres de línea de los motores (sus líneas en
// GrafoMatriz.cpp y GrafoLista.cpp, en lineas-grafos.test.ts).

import { describe, expect, it } from 'vitest';
import { pasosBipartito } from '../src/engines/bipartito.ts';
import { pasosDijkstra } from '../src/engines/dijkstra.ts';
import { TOPES_GRAFO, comprobarGrafo, type EntradaGrafo } from '../src/engines/grafo-comun.ts';
import { pasosBfs, pasosDfs } from '../src/engines/recorridos-grafo.ts';
import { pasosRepresentacion } from '../src/engines/representacion-grafo.ts';
import {
  ATRIBUTOS_HTML,
  ETIQUETAS_HTML,
  esSvg,
  html,
  type ElementoHtml,
  type HijoHtml,
} from '../src/lib/html-datos.ts';
import { lineasDeGrafo } from '../src/lib/lineas-grafos.ts';
import { NOMBRES_LINEA_GRAFO, nombresConLinea } from '../src/lib/nombres-grafo.ts';
import { ATRIBUTOS_SVG, ETIQUETAS_SVG, type ElementoSvg } from '../src/lib/svg-datos.ts';
import {
  CON_ORIGEN,
  EJEMPLOS_GRAFO,
  LEYENDA_GRAFO,
  MEDIDAS_GRAFO,
  POSICIONES_EJEMPLO,
  TIPOS_GRAFO,
  colocar,
  correrEjemplo,
  correrGrafo,
  enCirculo,
  posicionesDe,
  type TipoGrafo,
} from '../src/lib/vista-grafo.ts';

// --- Ayudas para recorrer la escena ----------------------------------------

/** El elemento i (negativo: desde el final); falla en voz alta si no está. */
function en<T>(lista: readonly (T | undefined)[], i: number): T {
  const x = lista.at(i);
  if (x === undefined) throw new Error(`No hay elemento ${String(i)}.`);
  return x;
}

type Nodo = { readonly html: ElementoHtml } | { readonly svg: ElementoSvg };

function* nodos(el: ElementoHtml): Generator<Nodo> {
  yield { html: el };
  for (const h of el.hijos ?? []) {
    if (esSvg(h)) yield* nodosSvg(h.svg);
    else yield* nodos(h);
  }
}

function* nodosSvg(el: ElementoSvg): Generator<Nodo> {
  yield { svg: el };
  for (const h of el.hijos ?? []) yield* nodosSvg(h);
}

const htmls = (el: ElementoHtml) => [...nodos(el)].flatMap((n) => ('html' in n ? [n.html] : []));
const svgs = (el: ElementoHtml) => [...nodos(el)].flatMap((n) => ('svg' in n ? [n.svg] : []));
const conClase = (el: ElementoHtml, clase: string) =>
  htmls(el).filter((e) => (e.atributos['class'] ?? '').split(' ').includes(clase));
const svgConClase = (el: ElementoHtml, clase: string) =>
  svgs(el).filter((e) => (e.atributos['class'] ?? '').split(' ').includes(clase));
const textoDe = (el: ElementoHtml | ElementoSvg): string =>
  (el.texto ?? '') +
  (el.hijos ?? []).map((h: HijoHtml | ElementoSvg) => ('svg' in h ? '' : textoDe(h))).join('');

/** Todos los ejemplos de todos los bloques. */
const CASOS = TIPOS_GRAFO.flatMap((tipo) =>
  EJEMPLOS_GRAFO[tipo].map((ejemplo) => ({ tipo, ejemplo, nombre: `${tipo} · ${ejemplo.nombre}` })),
);

// --- Posiciones y trazado ----------------------------------------------------

describe('posiciones fijas', () => {
  it('cada ejemplo con posiciones las tiene para todos sus vértices', () => {
    for (const { ejemplo } of CASOS) {
      const pos = posicionesDe(ejemplo.nombre);
      if (pos === null) continue;
      expect(
        ejemplo.grafo.vertices.every((v) => Object.hasOwn(pos, v)),
        ejemplo.nombre,
      ).toBe(true);
    }
    // Ningún nombre de POSICIONES_EJEMPLO sobra: todos son de un ejemplo.
    const nombres = new Set(CASOS.map((c) => c.ejemplo.nombre));
    for (const n of Object.keys(POSICIONES_EJEMPLO)) expect(nombres.has(n), n).toBe(true);
  });

  it('solo propiedades propias: un nombre heredado no da posiciones', () => {
    expect(posicionesDe('toString')).toBeNull();
    expect(posicionesDe('__proto__')).toBeNull();
    expect(posicionesDe('Ciclo de 5 vértices')).toBeNull();
  });

  it('si falta la posición de un vértice (el lector agregó uno), todos van en círculo', () => {
    const pos = posicionesDe('Ejemplo de clase');
    const conNuevo = colocar(['A', 'B', 'C', 'D', 'E', 'F', 'G'], pos);
    const circulo = colocar(['A', 'B', 'C', 'D', 'E', 'F', 'G'], null);
    expect(conNuevo).toEqual(circulo);
    // Si quita uno, los demás siguen donde estaban.
    expect(colocar(['A', 'B', 'C'], pos)).toEqual(
      colocar(['A', 'B', 'C', 'D', 'E', 'F'], pos).slice(0, 3),
    );
  });

  it('en círculo: uno solo va al centro; n puntos distintos dentro del área', () => {
    expect(enCirculo(1)).toEqual([[0.5, 0.5]]);
    for (let n = 2; n <= TOPES_GRAFO.maxVertices; n++) {
      const p = enCirculo(n);
      expect(new Set(p.map(([x, y]) => `${x.toFixed(3)},${y.toFixed(3)}`)).size).toBe(n);
      for (const [x, y] of p) {
        expect(x).toBeGreaterThanOrEqual(0);
        expect(x).toBeLessThanOrEqual(1);
        expect(y).toBeGreaterThanOrEqual(0);
        expect(y).toBeLessThanOrEqual(1);
      }
    }
  });
});

/** Distancia de p al segmento ab. */
function distanciaSegmento(p: readonly number[], a: readonly number[], b: readonly number[]) {
  const [px = 0, py = 0] = p;
  const [ax = 0, ay = 0] = a;
  const [bx = 0, by = 0] = b;
  const dx = bx - ax;
  const dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

describe.each(CASOS)('$nombre: el dibujo', ({ tipo, ejemplo }) => {
  const corrida = correrEjemplo(tipo, ejemplo);
  const { puntos, aristas, insignias, choques } = corrida.trazado;
  const R = MEDIDAS_GRAFO.radio;

  it('ningún peso pisa un vértice, otro peso ni una insignia (0 choques)', () => {
    expect(choques).toBe(0);
  });

  it('vértices dentro del dibujo y sin tocarse', () => {
    for (const [x, y] of puntos) {
      expect(x - R).toBeGreaterThanOrEqual(0);
      expect(x + R).toBeLessThanOrEqual(MEDIDAS_GRAFO.ancho);
      expect(y - R).toBeGreaterThanOrEqual(0);
      expect(y + R).toBeLessThanOrEqual(MEDIDAS_GRAFO.alto);
    }
    for (let i = 0; i < puntos.length; i++) {
      for (let j = i + 1; j < puntos.length; j++) {
        const [a = 0, b = 0] = puntos[i] ?? [];
        const [c = 0, d = 0] = puntos[j] ?? [];
        expect(Math.hypot(a - c, b - d)).toBeGreaterThan(2 * R + 8);
      }
    }
  });

  it('ninguna arista recta pasa por un vértice que no es suyo', () => {
    const g = corrida.grafo;
    g.aristas.forEach((a, k) => {
      if (aristas[k]?.d.includes('Q')) return;
      const pa = puntos[a.desde] ?? [];
      const pb = puntos[a.hacia] ?? [];
      puntos.forEach((p, i) => {
        if (i === a.desde || i === a.hacia) return;
        expect(
          distanciaSegmento(p, pa, pb),
          `${g.vertices[i] ?? ''} en la arista ${String(k)}`,
        ).toBeGreaterThan(R + 2);
      });
    });
  });

  it('pesos e insignias dentro del dibujo', () => {
    for (const a of aristas) {
      if (a.peso === null) continue;
      expect(a.peso.x).toBeGreaterThanOrEqual(0);
      expect(a.peso.y).toBeGreaterThanOrEqual(0);
      expect(a.peso.x + a.peso.w).toBeLessThanOrEqual(MEDIDAS_GRAFO.ancho);
      expect(a.peso.y + a.peso.h).toBeLessThanOrEqual(MEDIDAS_GRAFO.alto);
    }
    for (const r of insignias) {
      expect(r.y).toBeGreaterThanOrEqual(0);
      expect(r.x).toBeGreaterThanOrEqual(-4);
      expect(r.x + r.w).toBeLessThanOrEqual(MEDIDAS_GRAFO.ancho + 4);
    }
  });

  it('sin pesos, ninguna pastilla de peso', () => {
    expect(aristas.every((a) => (a.peso === null) === !ejemplo.grafo.ponderado)).toBe(true);
  });
});

// --- Escena de cada paso ----------------------------------------------------

function comprobarListas(el: ElementoHtml): void {
  for (const n of nodos(el)) {
    if ('html' in n) {
      expect(ETIQUETAS_HTML).toContain(n.html.etiqueta);
      for (const a of Object.keys(n.html.atributos)) expect(ATRIBUTOS_HTML.has(a), a).toBe(true);
    } else {
      expect(ETIQUETAS_SVG).toContain(n.svg.etiqueta);
      for (const a of Object.keys(n.svg.atributos)) expect(ATRIBUTOS_SVG.has(a), a).toBe(true);
    }
  }
}

const ids = (el: ElementoHtml) =>
  [...nodos(el)].flatMap((n) => {
    const id = ('html' in n ? n.html : n.svg).atributos['id'];
    return id === undefined ? [] : [id];
  });

describe.each(CASOS)('$nombre: la escena de cada paso', ({ tipo, ejemplo }) => {
  const corrida = correrEjemplo(tipo, ejemplo);
  const pasos = Array.from({ length: corrida.total + 1 }, (_, k) => k);

  it('solo etiquetas y atributos de las listas blancas; ids con el prefijo de la cara y sin repetirse', () => {
    for (const k of pasos) {
      const e = corrida.escena(k, 'b-vivo');
      comprobarListas(e);
      const todos = ids(e);
      expect(new Set(todos).size).toBe(todos.length);
      for (const id of todos) expect(id.startsWith('b-vivo-')).toBe(true);
      // Las dos caras no comparten ningún id.
      const otra = ids(corrida.escena(k, 'b-final'));
      expect(otra.some((x) => todos.includes(x))).toBe(false);
    }
  });

  it('un dibujo por paso, con su descripción y una punta de flecha por estado si es dirigido', () => {
    for (const k of [0, corrida.total]) {
      const e = corrida.escena(k, 'x');
      const [dibujo] = svgConClase(e, 'grafos__dibujo');
      expect(dibujo?.atributos['role']).toBe('img');
      expect(dibujo?.atributos['aria-label']).toMatch(/^Grafo (no )?dirigido/);
      expect(svgConClase(e, 'grafos__vertice')).toHaveLength(ejemplo.grafo.vertices.length);
      expect(svgConClase(e, 'grafos__arista')).toHaveLength(ejemplo.grafo.aristas.length);
      expect(svgConClase(e, 'grafos__punta')).toHaveLength(ejemplo.grafo.dirigido ? 3 : 0);
      for (const a of svgConClase(e, 'grafos__arista')) {
        if (ejemplo.grafo.dirigido) expect(a.atributos['marker-end']).toMatch(/^url\(#x-punta-/);
        else expect(a.atributos['marker-end']).toBeUndefined();
      }
    }
  });

  it('el paso y sus variables salen del motor; la leyenda existe', () => {
    for (const k of pasos) {
      const p = corrida.paso(k);
      expect(p.mensaje.length).toBeGreaterThan(10);
      if (p.linea !== null) expect(NOMBRES_LINEA_GRAFO[tipo]).toContain(p.linea);
    }
    expect(() => corrida.paso(corrida.total + 1)).toThrow();
    expect(LEYENDA_GRAFO[tipo].length).toBeGreaterThan(2);
  });
});

const ejemplo = (tipo: TipoGrafo, nombre: string) => {
  const e = EJEMPLOS_GRAFO[tipo].find((x) => x.nombre === nombre);
  if (e === undefined) throw new Error(nombre);
  return e;
};

const estados = (el: ElementoHtml, clase: string) =>
  svgConClase(el, clase).map((x) => x.atributos['data-estado'] ?? '');

describe('representación: la arista marcada a la vez en las tres vistas', () => {
  const e = ejemplo('representacion', 'Ejemplo de clase');
  const pasos = pasosRepresentacion(e.grafo);
  const corrida = correrEjemplo('representacion', e);
  it.each(pasos.map((p, k) => ({ p, k })))('paso $k', ({ p, k }) => {
    const escena = corrida.escena(k, 'r');
    const g = comprobarGrafo(e.grafo);
    const aristas = estados(escena, 'grafos__arista');
    const vertices = estados(escena, 'grafos__vertice');
    if (p.arista === null) {
      expect(aristas.every((x) => x === '')).toBe(true);
    } else {
      expect(aristas.filter((x) => x === 'elegida')).toHaveLength(1);
      expect(aristas[p.arista]).toBe('elegida');
      const a = g.aristas[p.arista];
      expect(vertices[a?.desde ?? -1]).toBe('actual');
      expect(vertices[a?.hacia ?? -1]).toBe('actual');
      // El peso de la arista, resaltado.
      const pesos = svgConClase(escena, 'grafos__peso');
      expect(pesos.filter((x) => 'data-marcada' in x.atributos)).toHaveLength(1);
    }
    const celdas = htmls(escena).filter(
      (x) => x.etiqueta === 'td' && 'data-elegida' in x.atributos,
    );
    expect(celdas).toHaveLength(p.celdas.length);
    expect(
      conClase(escena, 'grafos__ady').filter((x) => 'data-elegida' in x.atributos),
    ).toHaveLength(p.nodos.length);
    // La matriz del paso, celda por celda (0 en gris).
    const tds = htmls(escena).filter((x) => x.etiqueta === 'td' && x.texto !== undefined);
    expect(tds.map((x) => Number(x.texto))).toEqual(p.matriz.flat());
    expect(tds.filter((x) => 'data-cero' in x.atributos)).toHaveLength(
      p.matriz.flat().filter((w) => w === 0).length,
    );
  });

  it('sin pesos, la lista no lleva el peso y la matriz escribe 1', () => {
    const sin = ejemplo('representacion', 'Dirigido sin pesos');
    const c = correrEjemplo('representacion', sin);
    const fin = c.escena(c.total, 'r');
    expect(htmls(fin).filter((x) => x.etiqueta === 'i' && /^\d+$/.test(x.texto ?? ''))).toEqual([]);
    expect(textoDe(fin)).toContain('Lista de adyacencia (vecinos; solo las que salen)');
  });
});

describe('BFS y DFS: la cola y la pila del motor', () => {
  it.each(EJEMPLOS_GRAFO.bfs.map((e) => ({ e, nombre: e.nombre })))('BFS · $nombre', ({ e }) => {
    const pasos = pasosBfs(e.grafo, e.origen);
    const corrida = correrEjemplo('bfs', e);
    const g = comprobarGrafo(e.grafo);
    pasos.forEach((p, k) => {
      const escena = corrida.escena(k, 'q');
      const celdas = conClase(escena, 'grafos__celda');
      expect(celdas.map((c) => textoDe(c).replace(/↑.*$/, ''))).toEqual(
        p.cola.map((v) => g.vertices[v]),
      );
      const nuevas = celdas.filter((c) => c.atributos['data-estado'] === 'nuevo');
      expect(nuevas).toHaveLength(p.entra === null ? 0 : 1);
      if (p.cola.length > 1) {
        expect(textoDe(en(celdas, 0))).toContain('↑ frente');
        expect(textoDe(en(celdas, -1))).toContain('↑ fin');
      }
      const [orden] = conClase(escena, 'grafos__orden').map(textoDe);
      expect(orden).toBe(p.orden.length === 0 ? '—' : p.orden.map((v) => g.vertices[v]).join(' '));
      // Los estados de los vértices son los del motor.
      const vs = estados(escena, 'grafos__vertice');
      g.vertices.forEach((_, i) => {
        expect(vs[i]).toBe(p.vertices[i] ?? '');
      });
    });
  });

  it.each(EJEMPLOS_GRAFO.dfs.map((e) => ({ e, nombre: e.nombre })))('DFS · $nombre', ({ e }) => {
    const pasos = pasosDfs(e.grafo, e.origen);
    const corrida = correrEjemplo('dfs', e);
    const g = comprobarGrafo(e.grafo);
    pasos.forEach((p, k) => {
      const escena = corrida.escena(k, 'q');
      const celdas = conClase(escena, 'grafos__celda');
      expect(celdas.map((c) => textoDe(c).replace(/↑.*$/, ''))).toEqual(
        p.pila.map((v) => g.vertices[v]),
      );
      if (p.pila.length > 0) expect(textoDe(en(celdas, -1))).toContain('↑ cima');
      // La que acaba de entrar: la pila creció.
      const antes = pasos[k - 1];
      const crecio = antes !== undefined && p.pila.length > antes.pila.length;
      expect(celdas.filter((c) => c.atributos['data-estado'] === 'nuevo')).toHaveLength(
        crecio ? 1 : 0,
      );
      // Las aristas de retroceso, avance y cruce conservan su tipo en el dibujo.
      const as = estados(escena, 'grafos__arista');
      for (const [i, x] of Object.entries(p.aristas)) expect(as[Number(i)]).toBe(x);
    });
  });
});

describe('Dijkstra: insignias, tabla de estado y tabla a mano', () => {
  it.each(EJEMPLOS_GRAFO.dijkstra.map((e) => ({ e, nombre: e.nombre })))('$nombre', ({ e }) => {
    const pasos = pasosDijkstra(e.grafo, e.origen);
    const corrida = correrEjemplo('dijkstra', e);
    const g = comprobarGrafo(e.grafo);
    pasos.forEach((p, k) => {
      const escena = corrida.escena(k, 'd');
      const insignias = svgConClase(escena, 'grafos__insignia').map(textoDe);
      expect(insignias).toEqual(p.d.map((x) => (x === null ? '∞' : String(x))));
      const [estado, mano] = conClase(escena, 'grafos__tabla');
      const filas = htmls(en([estado], 0))
        .filter((x) => x.etiqueta === 'tr')
        .slice(1);
      expect(filas).toHaveLength(g.vertices.length);
      filas.forEach((f, i) => {
        expect('data-actual' in f.atributos).toBe(p.elegido === i);
        expect('data-cambio' in f.atributos).toBe(p.bajaron.includes(i));
        expect(textoDe(f)).toContain(p.definitivo[i] ? '✓ sí' : 'no');
      });
      const filasMano = htmls(en([mano], 0))
        .filter((x) => x.etiqueta === 'tr')
        .slice(1);
      expect(filasMano).toHaveLength(p.tabla.length);
      p.tabla.forEach((fila, r) => {
        const tds = htmls(en(filasMano, r)).filter((x) => x.etiqueta === 'td');
        fila.celdas.forEach((c, i) => {
          const td = en(tds, i);
          const marca = {
            igual: undefined,
            bajo: 'bajo',
            definitiva: 'definitiva',
            yaDefinitiva: 'ya',
          }[c.marca];
          expect(td.atributos['data-marca']).toBe(marca);
          expect(
            textoDe(td).startsWith(
              c.marca === 'yaDefinitiva' ? '—' : c.d === null ? '∞' : String(c.d),
            ),
          ).toBe(true);
        });
      });
      // La caja de la tabla a mano: enfocable y con nombre.
      const [caja] = conClase(escena, 'grafos__mano-caja');
      expect(caja?.atributos['tabindex']).toBe('0');
      expect(caja?.atributos['role']).toBe('region');
      expect(caja?.atributos['aria-labelledby']).toBe('d-mano');
    });
  });
});

describe('bipartito: grupos, choque y ciclo impar', () => {
  it('K₃,₃: al terminar, A B C en el grupo 1 y X Y Z en el 2, sin choque', () => {
    const e = ejemplo('bipartito', 'K₃,₃ (sí)');
    const c = correrEjemplo('bipartito', e);
    const fin = c.escena(c.total, 'b');
    expect(estados(fin, 'grafos__vertice')).toEqual([
      'grupo1',
      'grupo1',
      'grupo1',
      'grupo2',
      'grupo2',
      'grupo2',
    ]);
    expect(svgConClase(fin, 'grafos__insignia').map(textoDe)).toEqual([
      '1',
      '1',
      '1',
      '2',
      '2',
      '2',
    ]);
    expect(estados(fin, 'grafos__arista').filter((x) => x === 'choque' || x === 'ciclo')).toEqual(
      [],
    );
    expect(textoDe(fin)).toContain('1: A, B, C · 2: X, Y, Z');
  });

  it.each(['Ciclo de 5 (no)', 'Ejemplo de clase (no)'])(
    '%s: una arista de choque y el resto del ciclo impar',
    (nombre) => {
      const e = ejemplo('bipartito', nombre);
      const pasos = pasosBipartito(e.grafo);
      const ultimo = pasos.at(-1);
      const c = correrEjemplo('bipartito', e);
      const fin = c.escena(c.total, 'b');
      const as = estados(fin, 'grafos__arista');
      expect(ultimo?.conflicto).not.toBeNull();
      expect(as.filter((x) => x === 'choque')).toHaveLength(1);
      expect(as[ultimo?.conflicto?.arista ?? -1]).toBe('choque');
      expect(as.filter((x) => x === 'ciclo')).toHaveLength(
        (ultimo?.conflicto?.aristasCiclo.length ?? 0) - 1,
      );
      // El ciclo es impar.
      expect((ultimo?.conflicto?.aristasCiclo.length ?? 0) % 2).toBe(1);
    },
  );

  it('cada vértice con grupo lleva su número; el del paso, resaltado', () => {
    const e = ejemplo('bipartito', 'Ciclo de 4 (sí)');
    const pasos = pasosBipartito(e.grafo);
    const c = correrEjemplo('bipartito', e);
    pasos.forEach((p, k) => {
      const escena = c.escena(k, 'b');
      const vs = estados(escena, 'grafos__vertice');
      expect(svgConClase(escena, 'grafos__insignia')).toHaveLength(
        p.grupo.filter((x) => x !== null).length,
      );
      p.grupo.forEach((gr, i) => {
        if (p.vertices[i] === 'actual') expect(vs[i]).toBe('actual');
        else expect(vs[i]).toBe(gr === null ? '' : gr === 0 ? 'grupo1' : 'grupo2');
      });
    });
  });
});

// --- Grafos al azar del dominio del editor -----------------------------------

/** Generador determinista (sin Math.random: los fallos se reproducen). */
function azar(semilla: number) {
  let s = semilla >>> 0;
  return (n: number) => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s % n;
  };
}

const LETRAS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

function grafoAlAzar(r: (n: number) => number): EntradaGrafo {
  const n = 1 + r(TOPES_GRAFO.maxVertices);
  const vertices = new Set<string>();
  while (vertices.size < n) {
    const largo = 1 + r(3);
    vertices.add(Array.from({ length: largo }, () => LETRAS[r(26)]).join(''));
  }
  const vs = [...vertices];
  const dirigido = r(2) === 0;
  const ponderado = r(2) === 0;
  const aristas: { desde: string; hacia: string; peso?: number }[] = [];
  const vistas = new Set<string>();
  for (let intento = 0; intento < 60 && aristas.length < TOPES_GRAFO.maxAristas; intento++) {
    const u = vs[r(n)] ?? 'A';
    const v = vs[r(n)] ?? 'A';
    const clave = dirigido || u < v ? `${u}>${v}` : `${v}>${u}`;
    if (u === v || vistas.has(clave)) continue;
    vistas.add(clave);
    aristas.push(ponderado ? { desde: u, hacia: v, peso: 1 + r(99) } : { desde: u, hacia: v });
  }
  return { vertices: vs, aristas, dirigido, ponderado };
}

describe('grafos al azar del editor (posiciones en círculo)', () => {
  it('cada bloque arma con las listas blancas la escena de una muestra de pasos', () => {
    const r = azar(20261214);
    for (let caso = 0; caso < 80; caso++) {
      const g = grafoAlAzar(r);
      for (const tipo of TIPOS_GRAFO) {
        const origen = CON_ORIGEN[tipo] ? g.vertices[r(g.vertices.length)] : g.vertices[0];
        const c = correrGrafo(tipo, g, origen, null);
        // Una muestra de pasos (armar y revisar cada escena entera es lo caro):
        // el primero, el segundo, el del medio, el último y uno al azar.
        const muestra = new Set([0, Math.min(1, c.total), c.total >> 1, c.total, r(c.total + 1)]);
        for (const k of muestra) {
          const e = c.escena(k, 'z');
          comprobarListas(e);
          const todos = ids(e);
          expect(new Set(todos).size).toBe(todos.length);
        }
      }
    }
  });

  it('el motor sigue siendo la segunda barrera: un grafo inválido lanza', () => {
    expect(() =>
      correrGrafo(
        'bfs',
        {
          vertices: ['A'],
          aristas: [{ desde: 'A', hacia: 'A' }],
          dirigido: false,
          ponderado: false,
        },
        'A',
        null,
      ),
    ).toThrow();
    expect(() =>
      correrGrafo(
        'dijkstra',
        { vertices: ['a'], aristas: [], dirigido: false, ponderado: true },
        'a',
        null,
      ),
    ).toThrow();
    expect(() =>
      correrGrafo(
        'bfs',
        { vertices: ['A'], aristas: [], dirigido: false, ponderado: false },
        'Z',
        null,
      ),
    ).toThrow();
  });
});

// --- Listas blancas -----------------------------------------------------------

describe('html(): listas blancas', () => {
  it('rechaza etiquetas y atributos fuera de la lista', () => {
    expect(() => html('script' as 'div', {})).toThrow();
    expect(() => html('div', { onclick: 'x' })).toThrow();
    expect(() => html('div', { style: 'x' })).toThrow();
    expect(() => html('div', { href: 'x' })).toThrow();
  });

  it('ninguna etiqueta o atributo peligroso en las listas', () => {
    for (const a of ATRIBUTOS_HTML) expect(a).not.toMatch(/^on|^style$|href|src|srcdoc|action/i);
    for (const t of ETIQUETAS_HTML)
      expect(['script', 'style', 'iframe', 'a', 'form', 'img', 'object']).not.toContain(t);
  });

  it('quita los atributos undefined y los hijos null', () => {
    expect(html('p', { class: undefined }, [null], 'x')).toEqual({
      etiqueta: 'p',
      atributos: {},
      texto: 'x',
    });
  });
});

// --- Nombres de línea ----------------------------------------------------------

describe('nombres de línea de los motores', () => {
  it('cada línea que nombran los motores en los ejemplos está en la lista de su bloque', () => {
    const usadas = (tipo: TipoGrafo): Set<string> => {
      const s = new Set<string>();
      for (const e of EJEMPLOS_GRAFO[tipo]) {
        const ps =
          tipo === 'representacion'
            ? pasosRepresentacion(e.grafo)
            : tipo === 'bfs'
              ? pasosBfs(e.grafo, e.origen)
              : tipo === 'dfs'
                ? pasosDfs(e.grafo, e.origen)
                : tipo === 'dijkstra'
                  ? pasosDijkstra(e.grafo, e.origen)
                  : pasosBipartito(e.grafo);
        for (const p of ps) if (p.linea !== null) s.add(p.linea);
      }
      return s;
    };
    for (const tipo of TIPOS_GRAFO) {
      const lista = NOMBRES_LINEA_GRAFO[tipo];
      expect(new Set(lista).size).toBe(lista.length);
      for (const n of usadas(tipo)) expect(lista, `${tipo}: ${n}`).toContain(n);
      for (const n of lista) expect(n).toMatch(/^[A-Za-z0-9]+\.[A-Za-z0-9]+$/);
    }
  });

  it('cada bloque busca en la plantilla todos los nombres de su motor', () => {
    for (const tipo of TIPOS_GRAFO) {
      expect(nombresConLinea(tipo)).toEqual(NOMBRES_LINEA_GRAFO[tipo]);
      expect(lineasDeGrafo(tipo).lineas.map((l) => l.nombre)).toEqual([
        ...NOMBRES_LINEA_GRAFO[tipo],
      ]);
    }
  });
});
