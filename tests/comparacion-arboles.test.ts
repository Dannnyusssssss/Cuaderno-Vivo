// Teoría de la Unidad 2.4 (publicada en B3): las tablas
// («Las palabras del árbol», los cuatro casos del AVL, el «Ejemplo de clase» del
// AVL, del árbol B y del B+, «Para eliminar», «Con eliminaciones», los
// recorridos y «Los cuatro con la misma entrada»), las cifras del texto y los
// enlaces de las recetas al Estudio. El MDX es estático, así que todo se
// recalcula aquí con los motores de árboles: si cambia un motor o alguien toca
// un número a mano, este test falla. Al final, las guardas de los tres
// «Encuentra el bug»: nada fuera de ellos apunta a sus líneas culpables.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { TRAZAS, prepararTraza } from '../src/engines/trazas/index.ts';
import { bugDe } from '../src/lib/encuentra-bug.ts';
import { EJEMPLOS_ABB, pasosAbb, type NodoBinario } from '../src/engines/abb.ts';
import { EJEMPLOS_AVL, pasosAvl } from '../src/engines/avl.ts';
import {
  EJEMPLOS_ARBOL_B,
  EJEMPLOS_ARBOL_B_MAS,
  pasosArbolB,
  pasosArbolBMas,
  type NodoMulti,
  type PasoArbolM,
} from '../src/engines/arbol-b.ts';
import type { OperacionBinaria, OperacionClave } from '../src/engines/arbol-comun.ts';
import type { DefinicionEstudioCodigo } from '../src/lib/estudio.ts';
import { ESTUDIO_ABB_CPP } from '../src/explicaciones/estudio/abb-cpp.ts';
import { ESTUDIO_AVL_CPP } from '../src/explicaciones/estudio/avl-cpp.ts';
import { ESTUDIO_ARBOL_B_CPP } from '../src/explicaciones/estudio/arbol-b-cpp.ts';

const ARCHIVO = 'src/content/unidades/estructura-de-datos/2-4-arboles.mdx';
const MDX = readFileSync(ARCHIVO, 'utf8');
const [, FRENTE_MDX = '', ...RESTO] = MDX.split(/^---\s*$/m);
/** Cada grupo de espacios y saltos como un espacio: reajustar líneas no rompe nada. */
const plano = (t: string) => t.replace(/\s+/g, ' ');
const FRENTE = plano(FRENTE_MDX);
const CUERPO = plano(RESTO.join('---'));

type Binario = NodoBinario | null;
type PasoB = PasoArbolM<string>;

const ultimo = <T>(pasos: readonly T[]): T => {
  const p = pasos.at(-1);
  if (p === undefined) throw new Error('el motor no dio pasos');
  return p;
};
const ejemplo = <T extends { nombre: string }>(lista: readonly T[], nombre: string): T => {
  const e = lista.find((x) => x.nombre === nombre);
  if (e === undefined) throw new Error(`falta el ejemplo «${nombre}»`);
  return e;
};

/** raíz(izquierdo, derecho), con – para un hijo vacío; una hoja es solo su clave. */
function notacion(n: Binario): string {
  if (n === null) return '–';
  if (n.izq === null && n.der === null) return String(n.clave);
  return `${String(n.clave)}(${notacion(n.izq)}, ${notacion(n.der)})`;
}
/** Por niveles: cada nodo [claves], los niveles separados por « / ». */
function niveles(raiz: NodoMulti): string {
  const filas: string[] = [];
  let nivel: readonly NodoMulti[] = [raiz];
  while (nivel.length > 0) {
    filas.push(nivel.map((n) => `[${n.claves.join(' ')}]`).join(' '));
    nivel = nivel.flatMap((n) => n.hijos ?? []);
  }
  return filas.join(' / ');
}
const cuentaNodos = (n: NodoMulti): number =>
  1 + (n.hijos ?? []).reduce((s, h) => s + cuentaNodos(h), 0);
const alturaM = (n: NodoMulti): number => 1 + (n.hijos?.[0] ? alturaM(n.hijos[0]) : 0);
function hojas(n: NodoMulti): NodoMulti[] {
  return n.hijos ? n.hijos.flatMap(hojas) : [n];
}
function hallar(n: Binario, id: number): NodoBinario | null {
  if (n === null || n.id === id) return n;
  return hallar(n.izq, id) ?? hallar(n.der, id);
}
function buscarId(n: Binario, id: number): NodoBinario {
  const hallado = hallar(n, id);
  if (hallado === null) throw new Error(`no está el nodo ${String(id)}`);
  return hallado;
}
/** El árbol al terminar cada operación (las inserciones de la construcción cuentan). */
function finales<P extends { operacion: number }>(pasos: readonly P[]): P[] {
  const fin = new Map<number, P>();
  for (const p of pasos) if (p.operacion >= 0) fin.set(p.operacion, p);
  return [...fin.entries()].sort(([a], [b]) => a - b).map(([, p]) => p);
}

/** Nodos mirados al buscar x en un ABB o AVL: uno por nivel hasta el que la tiene. */
function miradosBinario(n: Binario, x: number): number {
  if (n === null) return 0;
  if (n.clave === x) return 1;
  return 1 + miradosBinario(x < n.clave ? n.izq : n.der, x);
}
/** En el B, para en el nodo que tiene x; en el B+, siempre baja a una hoja (x ≥ guía va a la derecha). */
function miradosMulti(n: NodoMulti, x: number, bmas: boolean): number {
  let i = 0;
  while (i < n.claves.length && ((n.claves[i] ?? 0) < x || (bmas && n.claves[i] === x))) i++;
  if (!bmas && n.claves[i] === x) return 1;
  const hijo = n.hijos?.[i];
  return hijo ? 1 + miradosMulti(hijo, x, bmas) : 1;
}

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
        .map((c) => c.trim()),
    );
}
const numeros = (t: string) => t.split(/\s+/).map(Number);

describe('teoría de la 2.4: el vocabulario y los recorridos', () => {
  const { claves } = ejemplo(EJEMPLOS_ABB, 'Equilibrado');
  const arbol = ultimo(pasosAbb(claves)).arbol;

  it('«Las palabras del árbol» describe el árbol que deja «Equilibrado»', () => {
    expect(claves).toEqual([50, 30, 70, 20, 40, 60, 80]);
    expect(notacion(arbol)).toBe('50(30(20, 40), 70(60, 80))');
    const tabla = new Map(filas('El árbol de 50 30 70 20 40 60 80').map(([p, , e]) => [p, e]));
    expect(tabla.get('Raíz')).toBe(String(arbol?.clave));
    expect(tabla.get('Hoja')).toBe('20, 40, 60 y 80');
    expect(tabla.get('Nodo interno')).toBe('50, 30 y 70');
    expect(tabla.get('Altura del árbol')).toBe(String(arbol?.altura));
    expect(tabla.get('Nivel (o profundidad)')).toBe('40 está en el 3');
    expect(miradosBinario(arbol, 40)).toBe(3);
  });

  it('la tabla de recorridos coincide con la salida del motor', () => {
    const orden = {
      Preorden: 'preorden',
      Inorden: 'inorden',
      Postorden: 'postorden',
      'Por niveles': 'niveles',
    } as const;
    const tabla = filas('Los cuatro recorridos del árbol de 50 30 70 20 40 60 80');
    expect(tabla.map(([r]) => r)).toEqual(Object.keys(orden));
    for (const [nombre = '', escribe = ''] of tabla) {
      const op: OperacionBinaria = {
        tipo: 'recorrido',
        orden: orden[nombre as keyof typeof orden],
      };
      expect(ultimo(pasosAbb(claves, [op])).salida, nombre).toEqual(numeros(escribe));
    }
    // «Copiar el árbol: insertar en este orden lo rearma igual».
    const pre = numeros(tabla[0]?.[1] ?? '');
    expect(notacion(ultimo(pasosAbb(pre)).arbol)).toBe(notacion(arbol));
  });

  it('«Torcido» tiene 5 niveles y el ABB «Equilibrado», 3', () => {
    const torcido = ultimo(pasosAbb(ejemplo(EJEMPLOS_ABB, 'Torcido').claves)).arbol;
    expect(torcido?.altura).toBe(5);
    expect(torcido?.fe).toBe(-4);
    expect(CUERPO).toContain('la raíz 10 tiene fe 0 − 4 = −4');
    expect(CUERPO).toContain('«Equilibrado» tiene 3 niveles para 7 claves');
    expect(CUERPO).toContain('«Torcido» tiene 5 niveles para 5 claves');
  });
});

describe('teoría de la 2.4: el AVL', () => {
  /** Caso, z, y, x y los fe en el primer paso con roles de la operación `op`. */
  function rotacion(pasos: ReturnType<typeof pasosAvl>, op: number) {
    const p = pasos.find((s) => s.operacion === op && s.roles !== null);
    if (p?.roles == null) return null;
    const z = buscarId(p.arbol, p.roles.z);
    const y = buscarId(p.arbol, p.roles.y);
    const x = buscarId(p.arbol, p.roles.x);
    const lado = (padre: NodoBinario, hijo: NodoBinario) => {
      if (padre.izq?.id === hijo.id) return 'L';
      if (padre.der?.id === hijo.id) return 'R';
      throw new Error(`${String(hijo.clave)} no es hijo de ${String(padre.clave)}`);
    };
    return { caso: lado(z, y) + lado(y, x), z, y, x };
  }
  const signo = (n: number) => (n > 0 ? `+${String(n)}` : n < 0 ? `−${String(-n)}` : '0');

  it('los cuatro casos: z, y, x, los fe y el árbol final, como en el motor', () => {
    const tabla = filas('Los cuatro casos del AVL con tres claves');
    expect(tabla.map(([c]) => c)).toEqual(['LL', 'RR', 'LR', 'RL']);
    for (const [caso = '', inserta = '', zyx, fes, rota] of tabla) {
      const claves = numeros(inserta);
      expect(
        EJEMPLOS_AVL.some((e) => e.nombre === `${caso}: ${inserta}`),
        caso,
      ).toBe(true);
      const pasos = pasosAvl(claves);
      const r = rotacion(pasos, 2);
      expect(r?.caso, caso).toBe(caso);
      expect(zyx, caso).toBe([r?.z.clave, r?.y.clave, r?.x.clave].join(', '));
      expect(fes, caso).toBe(`${signo(r?.z.fe ?? 0)}, ${signo(r?.y.fe ?? 0)}`);
      const lado = (l: string | undefined) => (l === 'L' ? 'derecha' : 'izquierda');
      const simple = `${lado(caso[0])} sobre z`;
      expect(rota?.toLowerCase(), caso).toBe(
        ['LL', 'RR'].includes(caso) ? simple : `${lado(caso[1])} sobre y, ${simple}`,
      );
      expect(notacion(ultimo(pasos).arbol), caso).toBe('20(10, 30)');
    }
  });

  it('«Ejemplo de clase»: cada inserción, su rotación y cómo queda', () => {
    const { claves } = ejemplo(EJEMPLOS_AVL, 'Ejemplo de clase');
    const pasos = pasosAvl(claves);
    const tabla = filas('«Ejemplo de clase» del AVL');
    expect(tabla.map(([k]) => Number(k))).toEqual(claves);
    finales(pasos).forEach((p, i) => {
      const [, rota = '', queda] = tabla[i] ?? [];
      const r = rotacion(pasos, i);
      const esperado =
        r === null
          ? 'No'
          : `${r.caso}: z = ${String(r.z.clave)}, y = ${String(r.y.clave)}, x = ${String(r.x.clave)}`;
      expect(rota, `inserta ${String(claves[i])}`).toBe(esperado);
      expect(queda, `inserta ${String(claves[i])}`).toBe(notacion(p.arbol));
    });
    // El texto del 25: fe(20) = 1 − 3 = −2 en el paso que lo detecta.
    const r = rotacion(pasos, 5);
    expect(r?.z.clave).toBe(20);
    expect([r?.z.izq?.altura, r?.z.der?.altura]).toEqual([1, 3]);
    expect(CUERPO).toContain('fe(20) = 1 − 3 = −2');
  });

  it('«Eliminar con rotación»: fe(30) = 2 − 0 = +2, LL, y queda 20(10, 30)', () => {
    const e = ejemplo(EJEMPLOS_AVL, 'Eliminar con rotación');
    expect(e.claves).toEqual([30, 20, 40, 10]);
    expect(e.operaciones).toEqual([{ tipo: 'eliminar', clave: 40 }]);
    const pasos = pasosAvl(e.claves, e.operaciones);
    const r = rotacion(pasos, 4);
    expect(r?.caso).toBe('LL');
    expect([r?.z.clave, r?.z.izq?.altura, r?.z.der?.altura ?? 0, r?.y.fe]).toEqual([30, 2, 0, 1]);
    expect(notacion(ultimo(pasos).arbol)).toBe('20(10, 30)');
    expect(CUERPO).toContain('fe(30) = 2 − 0 = +2');
    expect(CUERPO).toContain('Queda 20(10, 30).');
  });

  it('el margen de las dos rotaciones al eliminar el 88 es cierto', () => {
    const claves = [64, 40, 88, 24, 56, 80, 96, 16, 32, 48, 72, 8];
    expect(CUERPO).toContain(
      `Con ${claves.join(' ')} (insertadas en ese orden, sin que el AVL rote)`,
    );
    const pasos = pasosAvl(claves, [{ tipo: 'eliminar', clave: 88 }]);
    expect(pasos.some((p) => p.operacion < claves.length && p.roles !== null)).toBe(false);
    const zs: number[] = [];
    const casos: string[] = [];
    let previo = '';
    for (const p of pasos.filter((s) => s.operacion === claves.length && s.roles !== null)) {
      const clave = String(p.roles?.z);
      if (clave === previo) continue;
      previo = clave;
      const r = rotacion([p], claves.length);
      if (r) {
        zs.push(r.z.clave);
        casos.push(r.caso);
      }
    }
    expect(zs).toEqual([96, 64]);
    expect(casos).toEqual(['LL', 'LL']);
  });
});

describe('teoría de la 2.4: el ABB al eliminar', () => {
  it('«Para eliminar»: los tres casos y cómo queda cada vez', () => {
    const e = ejemplo(EJEMPLOS_ABB, 'Para eliminar');
    const pasos = pasosAbb(e.claves, e.operaciones);
    const fin = finales(pasos);
    const tabla = filas('«Para eliminar» en el ABB');
    const quitadas = e.operaciones.map((o) => (o as OperacionClave).clave);
    expect(tabla.map(([k]) => k)).toEqual(['—', ...quitadas.map(String)]);
    const esperado = [fin[e.claves.length - 1], ...fin.slice(e.claves.length)].map((p) =>
      notacion(p?.arbol ?? null),
    );
    expect(tabla.map(([, , q]) => q)).toEqual(esperado);
    // La columna «Caso»: los hijos del nodo en el árbol de antes de cada eliminación.
    quitadas.forEach((x, k) => {
      const antes = fin[e.claves.length - 1 + k]?.arbol ?? null;
      let n = antes;
      while (n !== null && n.clave !== x) n = x < n.clave ? n.izq : n.der;
      if (n === null) throw new Error(`no está ${String(x)}`);
      const hijos = Number(n.izq !== null) + Number(n.der !== null);
      const caso = tabla[k + 1]?.[1] ?? '';
      expect(caso, `elimina ${String(x)}`).toMatch(
        hijos === 0 ? /^1, hoja/ : hijos === 1 ? /^2, un hijo/ : /^3, dos hijos/,
      );
      if (hijos === 1) {
        const sube = (n.izq ?? n.der)?.clave;
        expect(caso).toContain(`sube el ${String(sube)}`);
      }
      if (hijos === 2) {
        let s = n.der;
        while (s?.izq) s = s.izq;
        expect(caso).toContain(`el sucesor es el ${String(s?.clave)}`);
      }
    });
    // El sucesor del 50: un paso a la derecha (70) y a la izquierda (60), sin hijo izquierdo.
    const antes = fin[e.claves.length + 1]?.arbol ?? null;
    expect(antes?.der?.clave).toBe(70);
    expect(antes?.der?.izq?.clave).toBe(60);
    expect(antes?.der?.izq?.izq).toBeNull();
    expect(antes?.der?.izq?.der?.clave).toBe(65);
  });
});

describe('teoría de la 2.4: árbol B y B+', () => {
  it('«Ejemplo de clase» del B: qué pasa y cómo queda en cada inserción', () => {
    const e = ejemplo(EJEMPLOS_ARBOL_B, 'Ejemplo de clase');
    const pasos = pasosArbolB(e.m, e.claves, e.operaciones);
    const tabla = filas('«Ejemplo de clase» del árbol B con m = 3');
    expect(tabla.map(([k]) => Number(k))).toEqual(e.claves);
    finales(pasos).forEach((p, i) => {
      const [k = '', pasa = '', queda] = tabla[i] ?? [];
      expect(queda, `inserta ${k}`).toBe(niveles(p.arbol));
      const suben = pasos
        .filter((s) => s.operacion === i && /^insertar\.(divide|nuevaRaiz)$/.test(s.linea ?? ''))
        .map((s) => Number(/sube (\d+)/.exec(s.mensaje)?.[1]));
      if (suben.length === 0) expect(pasa, `inserta ${k}`).toBe('Cabe');
      else if (suben.length === 1)
        expect(pasa, `inserta ${k}`).toContain(`sube ${String(suben[0])}`);
      else expect(pasa, `inserta ${k}`).toContain(`suben ${suben.join(' y ')}`);
    });
  });

  it('el mismo ejemplo en B y B+: niveles, nodos y las hojas enlazadas', () => {
    const tabla = new Map(
      filas('«Ejemplo de clase» con m = 3 en los dos árboles').map(([a = '', ...r]) => [a, r]),
    );
    for (const [nombre, f] of [
      ['B', pasosArbolB],
      ['B+', pasosArbolBMas],
    ] as const) {
      const e = ejemplo(
        nombre === 'B' ? EJEMPLOS_ARBOL_B : EJEMPLOS_ARBOL_B_MAS,
        'Ejemplo de clase',
      );
      const arbol = ultimo(f(e.m, e.claves, e.operaciones)).arbol;
      expect(tabla.get(nombre)).toEqual([
        niveles(arbol),
        String(alturaM(arbol)),
        String(cuentaNodos(arbol)),
      ]);
      if (nombre === 'B+') {
        const enOrden = hojas(arbol).flatMap((h) => h.claves);
        expect(CUERPO).toContain(`da ${enOrden.join(' ')}: todas, en orden`);
        expect(CUERPO).toContain(`las ${numerales(hojas(arbol).length)} hojas`);
      }
    }
  });

  it('al insertar el 5 en el B+, el 10 se copia arriba y se queda en la hoja', () => {
    const e = ejemplo(EJEMPLOS_ARBOL_B_MAS, 'Ejemplo de clase');
    const p = finales(pasosArbolBMas(e.m, e.claves.slice(0, 3)))[2];
    expect(niveles(p?.arbol ?? { id: 0, claves: [], hijos: null, siguiente: null })).toBe(
      '[10] / [5] [10 20]',
    );
    expect(CUERPO).toContain(
      'la raíz [10, 20] se divide en [5] y [10, 20], y el 10 se copia arriba',
    );
  });

  it('«Con eliminaciones» del B: cómo queda después de cada eliminación', () => {
    const e = ejemplo(EJEMPLOS_ARBOL_B, 'Con eliminaciones');
    const pasos = pasosArbolB(e.m, e.claves, e.operaciones);
    const fin = finales(pasos);
    const tabla = filas('«Con eliminaciones» en el árbol B con m = 3');
    const quitadas = e.operaciones.map((o) => String(o.clave));
    expect(tabla.map(([k]) => k)).toEqual(['—', ...quitadas]);
    const esperado = [fin[e.claves.length - 1], ...fin.slice(e.claves.length)].map((p) =>
      niveles(p?.arbol ?? { id: 0, claves: [], hijos: null, siguiente: null }),
    );
    expect(tabla.map(([, , q]) => q)).toEqual(esperado);
    // La columna «Qué pasa», contra las líneas del motor de cada eliminación.
    const lineas = (op: number) =>
      pasos.filter((s: PasoB) => s.operacion === op).map((s: PasoB) => s.linea ?? '');
    e.operaciones.forEach((o, k) => {
      const l = lineas(e.claves.length + k);
      const pasa = tabla[k + 1]?.[1] ?? '';
      const donde = `elimina ${String(o.clave)}`;
      const fusiones = l.filter((x) => x.startsWith('eliminar.fusion')).length;
      expect((pasa.match(/fusión/g) ?? []).length, donde).toBe(fusiones);
      expect(pasa.includes('hermano izquierdo presta'), donde).toBe(
        l.includes('eliminar.prestaIzq'),
      );
      expect(/(?<!nadie )presta/.test(pasa), donde).toBe(
        l.some((x) => x.startsWith('eliminar.presta')),
      );
      expect(pasa.includes('la raíz vacía se va'), donde).toBe(l.includes('eliminar.raizVacia'));
      expect(/la reemplaza|lo reemplaza/.test(pasa), donde).toBe(l.includes('eliminar.sucesor'));
    });
  });

  it('B+: eliminar el 6 lo deja como guía; eliminar el 20 actualiza la guía a 17', () => {
    const e = ejemplo(EJEMPLOS_ARBOL_B_MAS, 'Con eliminaciones');
    const tras6 = finales(pasosArbolBMas(e.m, e.claves, e.operaciones.slice(0, 2))).at(-1)?.arbol;
    if (tras6 === undefined) throw new Error('sin árbol');
    expect(hojas(tras6).some((h) => h.claves.includes(6))).toBe(false);
    expect(tras6.hijos?.[0]?.claves).toContain(6);
    expect(CUERPO).toContain('el 6 se quita de su hoja y sigue arriba como guía');
    const tras20 = ultimo(pasosArbolBMas(e.m, e.claves, [{ tipo: 'eliminar', clave: 20 }])).arbol;
    expect(niveles(tras20)).toBe('[12] / [6 10] [17 25] / [3 5] [6 7] [10] [12] [17] [25 30]');
    expect(CUERPO).toContain('le presta el 17 y la guía 20 pasa a ser 17');
  });
});

/** Las palabras de los números chicos que usa el texto. */
function numerales(n: number): string {
  const p = ['cero', 'una', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho'];
  return p[n] ?? String(n);
}

describe('teoría de la 2.4: «Los cuatro con la misma entrada»', () => {
  const ENTRADAS = {
    orden: { claves: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], x: 12 },
    clase: { claves: [10, 20, 5, 6, 12, 30, 7, 17, 3, 25], x: 25 },
  } as const;

  it('las entradas son las que dice el texto y el «Ejemplo de clase» del árbol B', () => {
    expect(ejemplo(EJEMPLOS_ARBOL_B, 'Ejemplo de clase').claves).toEqual(ENTRADAS.clase.claves);
    expect(CUERPO).toContain(`«Ejemplo de clase» del árbol B, ${ENTRADAS.clase.claves.join(' ')}.`);
  });

  it('niveles y nodos mirados salen de los árboles que dejan los motores', () => {
    const calcular = (arbol: string, claves: readonly number[], x: number): [number, number] => {
      if (arbol === 'ABB' || arbol === 'AVL') {
        const raiz =
          arbol === 'ABB'
            ? ultimo(pasosAbb([...claves])).arbol
            : ultimo(pasosAvl([...claves])).arbol;
        return [raiz?.altura ?? 0, miradosBinario(raiz, x)];
      }
      const bmas = arbol.startsWith('B+');
      const raiz = ultimo((bmas ? pasosArbolBMas : pasosArbolB)(3, [...claves])).arbol;
      return [alturaM(raiz), miradosMulti(raiz, x, bmas)];
    };
    const tabla = filas('Niveles y nodos mirados al buscar');
    expect(tabla.map(([a]) => a)).toEqual(['ABB', 'AVL', 'B (m = 3)', 'B+ (m = 3)']);
    for (const [arbol = '', ...celdas] of tabla) {
      const nombre = arbol.replace(' (m = 3)', '');
      expect(celdas.map(Number), arbol).toEqual([
        ...calcular(nombre, ENTRADAS.orden.claves, ENTRADAS.orden.x),
        ...calcular(nombre, ENTRADAS.clase.claves, ENTRADAS.clase.x),
      ]);
    }
    // «lo mínimo posible para un árbol binario (⌈log₂ 13⌉ = 4)».
    expect(Math.ceil(Math.log2(ENTRADAS.orden.claves.length + 1))).toBe(4);
    expect(CUERPO).toContain('(⌈log₂ 13⌉ = 4)');
  });
});

describe('los enlaces de las recetas de la 2.4', () => {
  const ESTUDIOS: Record<string, DefinicionEstudioCodigo> = {
    'abb-cpp': ESTUDIO_ABB_CPP,
    'avl-cpp': ESTUDIO_AVL_CPP,
    'arbol-b-cpp': ESTUDIO_ARBOL_B_CPP,
  };

  it('cada enlace va al principio de un tramo de su Estudio y su rango cierra un tramo', () => {
    const enlaces = [
      ...MDX.matchAll(
        /\[líneas? (\d+)(?:( a | y )(\d+))?\]\(#estudio-(abb-cpp|avl-cpp|arbol-b-cpp)-l(\d+)\)/g,
      ),
    ];
    expect(enlaces.length).toBeGreaterThanOrEqual(60);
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
      ['abb-cpp', 104, 'if (r == NULL)'],
      ['abb-cpp', 106, 'int a = altura(r->getIzq());'],
      ['abb-cpp', 108, 'return 1 + (a > b ? a : b);'],
      ['abb-cpp', 25, 'bool ABB::buscar(NodoArbol* r, int x) const {'],
      ['abb-cpp', 26, 'if (r == NULL)'],
      ['abb-cpp', 28, 'if (x == r->getDato())'],
      ['abb-cpp', 30, 'if (x < r->getDato())'],
      ['abb-cpp', 32, 'return buscar(r->getDer(), x);'],
      ['abb-cpp', 15, 'NodoArbol* ABB::insertar(NodoArbol* r, int x) {'],
      ['abb-cpp', 16, 'if (r == NULL)'],
      ['abb-cpp', 18, 'if (x < r->getDato())'],
      ['abb-cpp', 20, 'else if (x > r->getDato())'],
      ['abb-cpp', 22, 'return r;'],
      ['abb-cpp', 143, 'void ABB::insertar(int x) {'],
      ['avl-cpp', 15, 'int AVL::alt(NodoAVL* n) const {'],
      ['avl-cpp', 19, 'int AVL::fe(NodoAVL* n) const {'],
      ['avl-cpp', 23, 'void AVL::actualizar(NodoAVL* n) {'],
      ['avl-cpp', 29, 'NodoAVL* AVL::rotarDerecha(NodoAVL* z) {'],
      ['avl-cpp', 30, 'NodoAVL* y = z->getIzq();'],
      ['avl-cpp', 31, 'z->setIzq(y->getDer());'],
      ['avl-cpp', 32, 'y->setDer(z);'],
      ['avl-cpp', 33, 'actualizar(z);'],
      ['avl-cpp', 35, 'return y;'],
      ['avl-cpp', 38, 'NodoAVL* AVL::rotarIzquierda(NodoAVL* z) {'],
      ['avl-cpp', 48, 'actualizar(n);'],
      ['avl-cpp', 50, 'if (f > 1) {'],
      ['avl-cpp', 51, 'if (fe(n->getIzq()) < 0)'],
      ['avl-cpp', 53, 'return rotarDerecha(n);'],
      ['avl-cpp', 55, 'if (f < -1) {'],
      ['avl-cpp', 60, 'return n;'],
      ['avl-cpp', 72, 'return balancear(r);'],
      ['avl-cpp', 169, 'void AVL::insertar(int x) {'],
      [
        'arbol-b-cpp',
        16,
        'bool ArbolB::insertar(NodoB* p, int x, int& subida, NodoB*& nuevoDer) {',
      ],
      ['arbol-b-cpp', 17, 'int i = 0;'],
      ['arbol-b-cpp', 20, 'if (i < p->getN() && p->getClave(i) == x)'],
      ['arbol-b-cpp', 23, 'if (p->esHoja()) {'],
      ['arbol-b-cpp', 28, '} else {'],
      ['arbol-b-cpp', 42, 'if (p->getN() < m)'],
      ['arbol-b-cpp', 47, 'int medio = m / 2;'],
      ['arbol-b-cpp', 48, 'NodoB* der = new NodoB(m, p->esHoja());'],
      ['arbol-b-cpp', 58, 'subida = p->getClave(medio);'],
      ['arbol-b-cpp', 59, 'p->setN(medio);'],
      ['arbol-b-cpp', 191, 'void ArbolB::insertar(int x) {'],
      ['abb-cpp', 41, 'NodoArbol* ABB::eliminar(NodoArbol* r, int x) {'],
      ['abb-cpp', 42, 'if (r == NULL)'],
      ['abb-cpp', 44, 'if (x < r->getDato()) {'],
      ['abb-cpp', 48, '} else {'],
      ['abb-cpp', 51, 'if (r->getIzq() == NULL) {'],
      ['abb-cpp', 63, 'NodoArbol* suc = minimo(r->getDer());'],
      ['abb-cpp', 64, 'r->setDato(suc->getDato());'],
      ['abb-cpp', 65, 'r->setDer(eliminar(r->getDer(), suc->getDato()));'],
      ['abb-cpp', 66, '}'],
      ['abb-cpp', 151, 'void ABB::eliminar(int x) {'],
      ['avl-cpp', 91, 'NodoAVL* AVL::eliminar(NodoAVL* r, int x) {'],
      ['avl-cpp', 177, 'void AVL::eliminar(int x) {'],
      ['arbol-b-cpp', 75, 'void ArbolB::eliminar(NodoB* p, int x) {'],
      ['arbol-b-cpp', 80, 'if (p->esHoja()) {'],
      ['arbol-b-cpp', 88, 'NodoB* suc = p->getHijo(i + 1);'],
      ['arbol-b-cpp', 91, 'int vs = suc->getClave(0);'],
      ['arbol-b-cpp', 93, 'eliminar(p->getHijo(i + 1), vs);'],
      ['arbol-b-cpp', 94, 'arreglar(p, i + 1);'],
      ['arbol-b-cpp', 99, 'eliminar(p->getHijo(i), x);'],
      ['arbol-b-cpp', 100, 'arreglar(p, i);'],
      ['arbol-b-cpp', 104, 'int minimo = (m + 1) / 2 - 1;'],
      ['arbol-b-cpp', 109, 'if (i > 0 && p->getHijo(i - 1)->getN() > minimo)'],
      ['arbol-b-cpp', 113, 'else if (i > 0)'],
      ['arbol-b-cpp', 124, 'hijo->setClave(0, p->getClave(i - 1));'],
      ['arbol-b-cpp', 132, 'p->setClave(i - 1, izq->getClave(izq->getN() - 1));'],
      ['arbol-b-cpp', 158, 'izq->setClave(base, p->getClave(i));'],
      ['arbol-b-cpp', 167, 'for (int j = i; j < p->getN() - 1; j++) {'],
      ['arbol-b-cpp', 173, 'delete der;'],
      ['arbol-b-cpp', 210, 'if (raiz->getN() == 0 && !raiz->esHoja()) {'],
      ['abb-cpp', 79, 'if (r == NULL)'],
      ['abb-cpp', 81, 'inorden(r->getIzq());'],
      ['abb-cpp', 73, 'cout << r->getDato() << \" \";'],
      ['abb-cpp', 89, 'postorden(r->getIzq());'],
      ['abb-cpp', 94, 'void ABB::imprimirNivel(NodoArbol* r, int nivel) const {'],
      ['abb-cpp', 170, 'void ABB::porNiveles() const {'],
      ['abb-cpp', 135, 'void ABB::liberar(NodoArbol* r) {'],
    ];
    const anclas = [...MDX.matchAll(/#estudio-([a-z-]+-cpp)-l(\d+)/g)].map(
      (m) => [m[1], Number(m[2])] as const,
    );
    expect(anclas).toEqual(esperados.map(([id, n]) => [id, n]));
    const dir = 'cpp/estructura-de-datos/2-4-arboles/';
    const archivos: Record<string, string[]> = {
      'abb-cpp': readFileSync(`${dir}abb/ABB.cpp`, 'utf8').split(/\r?\n/),
      'avl-cpp': readFileSync(`${dir}avl/AVL.cpp`, 'utf8').split(/\r?\n/),
      'arbol-b-cpp': readFileSync(`${dir}arbol-b/ArbolB.cpp`, 'utf8').split(/\r?\n/),
    };
    for (const [id, n, texto] of esperados) {
      const linea = archivos[id]?.[n - 1] ?? '';
      expect(linea.replace(/\s*\/\/.*$/, '').trim(), `${id}:${String(n)}`).toBe(texto);
    }
  });
});

describe('nada fuera de «Encuentra el bug» adelanta sus líneas culpables', () => {
  // Los tres bugs de la 2.4 (aprobados en B3): en ABB::eliminar, quitar el
  // sucesor buscando x (ABB.cpp, línea 65); en AVL::eliminar, devolver r sin
  // balancear (AVL.cpp, línea 115); y en ArbolB::eliminar, arreglar el hijo i en
  // vez del i + 1 tras copiar el sucesor (ArbolB.cpp, línea 94). Ni la teoría,
  // ni el resto del frontmatter (quiz, recordar, tarjetas, Parsons, propuesto),
  // ni los Estudios, ni las trazas pueden explicar qué falla con esas líneas.
  const DIR = 'cpp/estructura-de-datos/2-4-arboles/';
  const CULPABLES = [
    {
      ejercicio: 'abb',
      archivo: 'ABB.cpp',
      linea: 65,
      error: 'r->setDer(eliminar(r->getDer(), x));',
    },
    { ejercicio: 'avl', archivo: 'AVL.cpp', linea: 115, error: 'return r;' },
    { ejercicio: 'arbol-b', archivo: 'ArbolB.cpp', linea: 94, error: 'arreglar(p, i);' },
  ] as const;
  const estudios = [ESTUDIO_ABB_CPP, ESTUDIO_AVL_CPP, ESTUDIO_ARBOL_B_CPP]
    .flatMap((d) => d.tramos)
    .map((t) => [t.corta, ...Object.values(t.mas ?? {})].join(' '))
    .join(' ');
  // El frontmatter sin el bloque de los bugs, que sí los explica (al acertar).
  const sinBugs = plano(FRENTE_MDX.replace(/^ {2}bugs:\n(?: {4}.*\n|\n)*/m, ''));
  const trazas = (['abb-eliminar-casos', 'avl-rotacion-doble', 'arbol-b-division'] as const)
    .map((id) => JSON.stringify(TRAZAS[id]))
    .join(' ');
  const todo = `${sinBugs} ${CUERPO} ${plano(estudios)} ${trazas}`;

  it('el bloque de los bugs se quitó entero y nada más', () => {
    expect(FRENTE).toContain('bugs: - ejercicio:');
    expect(sinBugs).not.toContain('bugs:');
    expect(sinBugs).toContain('propuestos:');
    expect(sinBugs).toContain('trazas: [abb-eliminar-casos');
  });

  it('ningún texto describe la línea cambiada ni su síntoma', () => {
    expect(todo).not.toMatch(/eliminar\(r->getDer\(\), x\)/);
    // arreglar(p, i) es correcto en la línea 100 (bajar al hijo i); el error es usarlo
    // tras copiar el sucesor, que vive en el hijo i + 1.
    expect(todo).not.toMatch(/arreglar\(p, i\)[^.]*sucesor|sucesor[^.]*arreglar\(p, i\)/i);
    expect(todo).not.toMatch(/al eliminar[^.]*sin balancear|sin balancear[^.]*al eliminar/i);
    expect(todo).not.toMatch(
      /no (?:re)?balancea[^.]*elimin|elimin[^.]*no (?:re)?balancea|elimin[^.]*sin (?:rotar|equilibrar)|sin (?:rotar|equilibrar)[^.]*elimin/i,
    );
    expect(todo).not.toMatch(/x ya no está en el subárbol derecho/i);
    // Describir el código correcto está bien (la teoría dice que eliminar termina con
    // return balancear(r);); lo que no puede haber es un aviso de qué pasa sin eso.
    expect(todo).not.toMatch(/olvid\w*[^.]{0,30}balance/i);
    expect(todo).not.toMatch(/(?:hoja|nodo) vac[íi]a?[^.]*arregl|arregl[^.]*(?:hoja|nodo) vac/i);
  });

  it('los tramos de esas líneas en los Estudios no traen «Error que evita»', () => {
    const tramo = (d: DefinicionEstudioCodigo, n: number) =>
      d.tramos.find((t) => t.lineas.some((l) => l.n === n));
    for (const [d, n] of [
      [ESTUDIO_ABB_CPP, 65],
      [ESTUDIO_AVL_CPP, 115],
      [ESTUDIO_ARBOL_B_CPP, 94],
    ] as const) {
      const t = tramo(d, n);
      expect(t, `${d.archivo}:${String(n)}`).toBeDefined();
      expect(t?.mas?.error, `${d.archivo}:${String(n)}`).toBeUndefined();
    }
  });

  it('cada .bug cambia justo la línea aprobada, por el error aprobado', () => {
    for (const c of CULPABLES) {
      const real = readFileSync(`${DIR}${c.ejercicio}/${c.archivo}`, 'utf8');
      const bug = bugDe(readFileSync(`${DIR}${c.ejercicio}/${c.archivo}.bug`, 'utf8'), real);
      expect(bug.linea, c.archivo).toBe(c.linea);
      expect(bug.conFallo.trim(), c.archivo).toBe(c.error);
    }
  });

  it('los huecos no tocan las culpables ni las líneas que las señalan', () => {
    // Vecinas que, con un hueco, dirían dónde mirar: el sucesor del ABB, el
    // cierre de eliminar y el return de insertar del AVL, y el caso del nodo
    // interno del árbol B.
    const vedadas: Record<string, readonly number[]> = {
      'ABB.cpp': [64, 65],
      'AVL.cpp': [72, 109, 110, 111, 115],
      'ArbolB.cpp': [88, 89, 90, 91, 92, 93, 94, 99, 100],
    };
    for (const c of CULPABLES) {
      const lineas = readFileSync(`${DIR}${c.ejercicio}/${c.archivo}.huecos`, 'utf8').split(
        /\r?\n/,
      );
      for (const n of vedadas[c.archivo] ?? []) {
        expect(lineas[n - 1], `${c.archivo}:${String(n)}`).not.toMatch(/[⟦⟪]/);
      }
    }
  });

  it('las trazas no preguntan por una culpable y el Parsons no la contiene', () => {
    const culpable: Record<string, number> = { 'ABB.cpp': 65, 'AVL.cpp': 115, 'ArbolB.cpp': 94 };
    for (const id of ['abb-eliminar-casos', 'avl-rotacion-doble', 'arbol-b-division'] as const) {
      const traza = prepararTraza(id);
      if (traza.codigo.tipo !== 'archivo') throw new Error(`${id}: sin archivo`);
      const n = culpable[traza.codigo.archivo];
      for (const p of traza.preguntas) expect(p.linea, id).not.toBe(n);
    }
    // El Parsons es de rotarDerecha (líneas 29 a 36 de AVL.cpp), lejos de la 115.
    expect(FRENTE).toContain("funcion: 'NodoAVL* AVL::rotarDerecha(NodoAVL* z) {'");
    const avl = readFileSync(`${DIR}avl/AVL.cpp`, 'utf8').split(/\r?\n/);
    expect(avl[28]).toBe('NodoAVL* AVL::rotarDerecha(NodoAVL* z) {');
    expect(avl[35]).toBe('}');
  });
});
