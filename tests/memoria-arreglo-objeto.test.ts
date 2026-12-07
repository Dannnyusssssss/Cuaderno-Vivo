// Arreglo estático dentro de un objeto de la pila (Hito 5 A, G1 y G2): celdas de
// 4 bytes dentro del objeto, escribir y leer con índice, marcadores (tope,
// frente, fin), celdas fuera y notas calculadas por el motor, desbordamiento y
// topes. Más el dibujo del build y la geometría de las flechas (variante C).
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { beforeAll, describe, expect, it } from 'vitest';
import DibujoMemoria from '../src/components/DibujoMemoria.astro';
import {
  DIRECCIONES,
  ErrorEscenario,
  TOPES,
  esCampoArreglo,
  generarPasos,
  type CampoArreglo,
  type Operacion,
  type Paso,
  type VistaArreglo,
} from '../src/engines/memoria.ts';
import {
  esHeapQueSube,
  errorDeArreglo,
  filasDeMarcas,
  MARGEN_FLECHA_FUERA,
  trazoDeFlecha,
} from '../src/lib/dibujo-memoria.ts';

const pasos = (operaciones: readonly Operacion[]): Paso[] =>
  generarPasos({ lineas: 40, funcion: 'main', operaciones });

const ultimo = (ops: readonly Operacion[]): Paso => {
  const p = pasos(ops).at(-1);
  if (p === undefined) throw new Error('sin pasos');
  return p;
};

/** El arreglo `nombre` del objeto `objeto` en el paso. */
const arreglo = (p: Paso, objeto = 'pila', nombre = 'datos'): CampoArreglo => {
  const v = p.pila[0]?.variables.find((x) => x.nombre === objeto);
  if (v?.forma !== 'objeto') throw new Error(`sin objeto ${objeto}`);
  const c = v.campos.find((x) => x.nombre === nombre);
  if (c === undefined || !esCampoArreglo(c)) throw new Error(`sin arreglo ${nombre}`);
  return c;
};

const pilaEstatica = (n = 5, valores?: (number | null)[]): Operacion => ({
  op: 'objeto',
  linea: 1,
  nombre: 'pila',
  tipo: 'PilaEstatica',
  campos: [
    { nombre: 'datos', tipo: 'int', arreglo: n, vista: 'pila', ...(valores ? { valores } : {}) },
    { nombre: 'tope', tipo: 'int', valor: { entero: -1 } },
  ],
});

/** apilar(x): datos[++tope] = x, como en el ejercicio (dos operaciones, un paso). */
const apilar = (tope: number, x: number): Operacion[] => [
  { op: 'asignar', linea: 2, nombre: 'pila.tope', valor: { entero: tope }, agrupar: true },
  { op: 'escribir', linea: 2, puntero: 'pila.datos', indice: tope, valor: x },
];

const cola = (vista: VistaArreglo, campos: Record<string, number>, n = 5): Operacion => ({
  op: 'objeto',
  linea: 1,
  nombre: 'cola',
  tipo: vista === 'cola' ? 'ColaLineal' : 'ColaCircular',
  campos: [
    { nombre: 'datos', tipo: 'int', arreglo: n, vista, valores: [4, 7, 2, 9, 1, 6].slice(0, n) },
    ...Object.entries(campos).map(([nombre, v]) => ({
      nombre,
      tipo: 'int',
      valor: { entero: v },
    })),
  ],
});

describe('arreglo dentro de un objeto: memoria', () => {
  it('ocupa 4 bytes por celda dentro del objeto; datos es su primer campo', () => {
    const p = ultimo([pilaEstatica(5)]);
    const v = p.pila[0]?.variables[0];
    if (v?.forma !== 'objeto') throw new Error('sin objeto');
    // 5 celdas = 20 bytes → 24 (tres huecos) + tope (un hueco): el objeto ocupa 32 bytes.
    expect(v.dir).toBe(DIRECCIONES.pilaInicio - 3 * DIRECCIONES.pilaPaso);
    expect(arreglo(p).tipo).toBe('int[5]');
    expect(arreglo(p).celdas.map((c) => c.valor)).toEqual(
      Array(5).fill({ tipo: 'entero', n: 0, sinIniciar: true }),
    );
    expect(p.mensaje).toContain('datos = {?, ?, ?, ?, ?}');
    // La variable siguiente queda debajo del objeto entero.
    const q = ultimo([
      pilaEstatica(5),
      { op: 'declarar', linea: 2, nombre: 'x', tipo: 'int', valor: { entero: 1 } },
    ]);
    const x = q.pila[0]?.variables[1];
    expect(x?.forma === 'simple' ? x.dir : 0).toBe(v.dir - DIRECCIONES.pilaPaso);
  });

  it('escribe y lee una celda con su dirección (4 bytes por celda)', () => {
    const todos = pasos([
      pilaEstatica(5),
      ...apilar(0, 4),
      ...apilar(1, 7),
      { op: 'leer', linea: 3, puntero: 'pila.datos', indice: 1 },
    ]);
    const base = DIRECCIONES.pilaInicio - 3 * DIRECCIONES.pilaPaso;
    expect(todos[1]?.mensaje).toBe(`pila.datos[0], en 0x${base.toString(16)}, ahora vale 4.`);
    expect(todos[1]?.cambios).toEqual(['main@0.pila.tope', 'main@0.pila.datos[0]']);
    const leido = todos.at(-1);
    expect(leido?.mensaje).toBe(
      `pila.datos[1] está en 0x${(base + 4).toString(16)}, 4 bytes después de pila.datos[0]: vale 7.`,
    );
    expect(leido?.cambios).toEqual(['main@0.pila.datos[1]']);
  });

  it('una celda se lee como fuente: int x = datos[tope]', () => {
    const p = ultimo([
      pilaEstatica(3),
      ...apilar(0, 8),
      {
        op: 'declarar',
        linea: 3,
        nombre: 'x',
        tipo: 'int',
        valor: { apuntado: 'pila.datos', indice: 0 },
      },
    ]);
    const x = p.pila[0]?.variables.find((v) => v.nombre === 'x');
    expect(x?.forma === 'simple' ? x.valor : undefined).toEqual({ tipo: 'entero', n: 8 });
  });

  it('leer una celda sin iniciar o fuera del arreglo es un error del escenario', () => {
    expect(() =>
      pasos([pilaEstatica(3), { op: 'leer', linea: 2, puntero: 'pila.datos', indice: 0 }]),
    ).toThrow(/sin inicializar/);
    expect(() =>
      pasos([
        pilaEstatica(3, [1, 2, 3]),
        { op: 'leer', linea: 2, puntero: 'pila.datos', indice: 3 },
      ]),
    ).toThrow(/fuera del arreglo/);
  });

  it('el arreglo no se nombra entero como un valor (se nombra una celda)', () => {
    expect(() =>
      pasos([
        pilaEstatica(3),
        { op: 'declarar', linea: 2, nombre: 'x', tipo: 'int', valor: { variable: 'pila.datos' } },
      ]),
    ).toThrow(/es un arreglo/);
    expect(() =>
      pasos([
        pilaEstatica(3),
        { op: 'asignar', linea: 2, nombre: 'pila.datos', valor: { entero: 1 } },
      ]),
    ).toThrow(/es un arreglo/);
  });

  it('la copia de un objeto copia sus celdas (copia profunda del arreglo estático)', () => {
    const p = ultimo([
      pilaEstatica(3),
      ...apilar(0, 5),
      {
        op: 'declarar',
        linea: 3,
        nombre: 'otra',
        tipo: 'PilaEstatica',
        valor: { variable: 'pila' },
      },
      { op: 'escribir', linea: 4, puntero: 'pila.datos', indice: 0, valor: 9 },
    ]);
    expect(arreglo(p).celdas[0]?.valor).toEqual({ tipo: 'entero', n: 9 });
    expect(arreglo(p, 'otra').celdas[0]?.valor).toEqual({ tipo: 'entero', n: 5 });
    expect(arreglo(p, 'otra').celdas[0]?.id).toBe('main@0.otra.datos[0]');
  });

  it('topes: de 1 a 6 celdas, valores de −99 a 99, un arreglo por objeto, vista con sus campos', () => {
    const conCampos = (campos: unknown): Operacion =>
      ({ op: 'objeto', linea: 1, nombre: 'pila', tipo: 'PilaEstatica', campos }) as Operacion;
    const tope = { nombre: 'tope', tipo: 'int', valor: { entero: -1 } };
    for (const n of [0, TOPES.celdasObjeto + 1, 2.5, '3', Number.NaN]) {
      expect(() =>
        pasos([conCampos([{ nombre: 'datos', tipo: 'int', arreglo: n }, tope])]),
      ).toThrow(ErrorEscenario);
    }
    expect(() =>
      pasos([conCampos([{ nombre: 'datos', tipo: 'int', arreglo: 2, valores: [100, 0] }, tope])]),
    ).toThrow(/de -99 a 99/);
    expect(() =>
      pasos([conCampos([{ nombre: 'datos', tipo: 'int', arreglo: 2, valores: [1] }, tope])]),
    ).toThrow(/hacen falta 2 valores/);
    expect(() => pasos([conCampos([{ nombre: 'datos', tipo: 'int*', arreglo: 2 }, tope])])).toThrow(
      ErrorEscenario,
    );
    expect(() =>
      pasos([
        conCampos([
          { nombre: 'datos', tipo: 'int', arreglo: 2 },
          { nombre: 'otros', tipo: 'int', arreglo: 2 },
        ]),
      ]),
    ).toThrow(/como mucho un arreglo/);
    expect(() =>
      pasos([conCampos([{ nombre: 'datos', tipo: 'int', arreglo: 2, vista: 'pila' }])]),
    ).toThrow(/necesita el campo int «tope»/);
    expect(() =>
      pasos([conCampos([{ nombre: 'datos', tipo: 'int', arreglo: 2, vista: 'arbol' }, tope])]),
    ).toThrow(/vista de arreglo desconocida/);
    expect(() =>
      pasos([
        pilaEstatica(3),
        { op: 'escribir', linea: 2, puntero: 'pila.datos', indice: 0, valor: -100 },
      ]),
    ).toThrow(/de -99 a 99/);
    expect(() =>
      pasos([
        pilaEstatica(3),
        {
          op: 'escribir',
          linea: 2,
          puntero: 'pila.datos',
          indice: TOPES.elementosArreglo,
          valor: 1,
        },
      ]),
    ).toThrow(/índice fuera de rango/);
  });
});

describe('arreglo dentro de un objeto: marcadores, celdas fuera y notas', () => {
  it('pila: tope bajo su celda; por encima de tope, fuera (lo escrito sigue ahí)', () => {
    const lleno = ultimo([pilaEstatica(5), ...apilar(0, 4), ...apilar(1, 7), ...apilar(2, 2)]);
    expect(arreglo(lleno).marcas).toEqual([{ nombre: 'tope', indice: 2 }]);
    expect(arreglo(lleno).fuera).toEqual([3, 4]);
    expect(arreglo(lleno).notas).toEqual(['Fuera de la pila: [3] y [4].']);
    const desapilado = ultimo([
      pilaEstatica(5),
      ...apilar(0, 4),
      ...apilar(1, 7),
      ...apilar(2, 2),
      { op: 'asignar', linea: 3, nombre: 'pila.tope', valor: { entero: 1 } },
    ]);
    expect(arreglo(desapilado).fuera).toEqual([2, 3, 4]);
    expect(arreglo(desapilado).notas).toEqual([
      'Fuera de la pila: [2] a [4] (el 2 sigue escrito; ya no cuenta).',
    ]);
  });

  it('pila vacía: sin marcador y todas fuera; llena: sin nota', () => {
    const vacia = ultimo([pilaEstatica(3)]);
    expect(arreglo(vacia).marcas).toEqual([]);
    expect(arreglo(vacia).notas).toEqual(['Fuera de la pila: todas, está vacía.']);
    const llena = ultimo([pilaEstatica(2), ...apilar(0, 1), ...apilar(1, 2)]);
    expect(arreglo(llena).fuera).toEqual([]);
    expect(arreglo(llena).notas).toEqual([]);
  });

  it('cola lineal: frente y fin (los dos incluidos) y lo de fuera', () => {
    const c = arreglo(ultimo([cola('cola', { frente: 3, fin: 4 })]), 'cola');
    expect(c.marcas).toEqual([
      { nombre: 'frente', indice: 3 },
      { nombre: 'fin', indice: 4 },
    ]);
    expect(c.fuera).toEqual([0, 1, 2]);
    expect(c.notas).toEqual([
      'Fuera de la cola: [0] a [2] (el 4, el 7 y el 2 siguen escritos; ya no cuentan).',
    ]);
    const vacia = arreglo(ultimo([cola('cola', { frente: 0, fin: -1 })]), 'cola');
    expect(vacia.marcas).toEqual([{ nombre: 'frente', indice: 0 }]);
    expect(vacia.fuera).toEqual([0, 1, 2, 3, 4]);
  });

  it('cola circular: la vuelta escrita y las celdas de frente a frente + cantidad (módulo)', () => {
    const c = arreglo(ultimo([cola('circular', { frente: 3, fin: 0, cantidad: 3 })]), 'cola');
    expect(c.fuera).toEqual([1, 2]);
    expect(c.marcas).toEqual([
      { nombre: 'frente', indice: 3 },
      { nombre: 'fin', indice: 0 },
    ]);
    expect(c.notas).toEqual([
      'Circular: después de [4] sigue [0].',
      'Fuera de la cola: [1] y [2] (el 7 y el 2 siguen escritos; ya no cuentan).',
    ]);
    const seis = arreglo(ultimo([cola('circular', { frente: 3, fin: 3, cantidad: 1 }, 6)]), 'cola');
    expect(seis.fuera).toEqual([0, 1, 2, 4, 5]);
    expect(seis.notas[1]).toMatch(/^Fuera de la cola: \[0\] a \[2\], \[4\] y \[5\] /);
  });

  it('las filas de marcadores salen de la vista (no cambian de alto si fin sale del arreglo)', () => {
    expect(filasDeMarcas(arreglo(ultimo([pilaEstatica(3)])))).toEqual(['tope']);
    expect(
      filasDeMarcas(
        arreglo(ultimo([cola('circular', { frente: 0, fin: -1, cantidad: 0 })]), 'cola'),
      ),
    ).toEqual(['frente', 'fin']);
  });

  it('sin vista: ni marcadores ni notas', () => {
    const p = ultimo([
      {
        op: 'objeto',
        linea: 1,
        nombre: 'pila',
        tipo: 'Caja',
        campos: [{ nombre: 'datos', tipo: 'int', arreglo: 2, valores: [1, 2] }],
      },
    ]);
    expect(arreglo(p)).toMatchObject({ marcas: [], fuera: [], notas: [] });
    expect('vista' in arreglo(p)).toBe(false);
  });
});

describe('arreglo dentro de un objeto: desbordamiento', () => {
  it('escribir en datos[n] no escribe: el paso lo dice y avisa (tope + 1 en una pila)', () => {
    const ops: Operacion[] = [pilaEstatica(2), ...apilar(0, 1), ...apilar(1, 2)];
    const p = ultimo([
      ...ops,
      { op: 'escribir', linea: 5, puntero: 'pila.datos', indice: 2, valor: 3 },
    ]);
    expect(p.mensaje).toContain('pila.datos[2] no existe: datos tiene 2 celdas, de [0] a [1].');
    expect(p.avisos).toEqual([
      {
        tipo: 'desbordamiento',
        objetivo: 'main@0.pila.datos',
        texto: 'desbordamiento: tope + 1 = 2 y datos solo llega hasta [1].',
      },
    ]);
    expect(errorDeArreglo(p, 'main@0.pila.datos')).toBe(
      '✗ desbordamiento: tope + 1 = 2 y datos solo llega hasta [1].',
    );
    expect(arreglo(p).celdas.map((c) => c.valor)).toEqual([
      { tipo: 'entero', n: 1 },
      { tipo: 'entero', n: 2 },
    ]);
  });

  it('fuera de una pila (o lejos del tope), el texto nombra la celda', () => {
    const p = ultimo([
      pilaEstatica(2),
      { op: 'escribir', linea: 2, puntero: 'pila.datos', indice: 4, valor: 3 },
    ]);
    expect(p.avisos[0]?.texto).toBe(
      'desbordamiento: datos[4] no existe; datos solo llega hasta [1].',
    );
  });

  it('el valor se valida aunque la celda no exista', () => {
    expect(() =>
      pasos([
        pilaEstatica(1),
        { op: 'escribir', linea: 2, puntero: 'pila.datos', indice: 3, valor: 500 },
      ]),
    ).toThrow(/de -99 a 99/);
  });

  it('el aviso es solo de ese paso (no queda en el estado)', () => {
    const todos = pasos([
      pilaEstatica(1),
      { op: 'escribir', linea: 2, puntero: 'pila.datos', indice: 1, valor: 3 },
      { op: 'nota', linea: 3, mensaje: 'Sigue.' },
    ]);
    expect(todos.at(-1)?.avisos).toEqual([]);
  });
});

describe('arreglo dentro de un objeto: dibujo del build', () => {
  let container: AstroContainer;
  beforeAll(async () => {
    container = await AstroContainer.create();
  });

  it('pinta la tira con índices, marcador, celdas fuera, nota y la celda que cambió', async () => {
    const paso = ultimo([pilaEstatica(3), ...apilar(0, 4)]);
    const html = await container.renderToString(DibujoMemoria, { props: { paso, heap: false } });
    expect(html).toContain('class="campo campo--arreglo"');
    expect(html).toContain('aria-label="datos, 3 celdas"');
    expect(html).toContain('data-n="3"');
    expect(html).toContain('data-filas-marca="1"');
    expect(html.match(/class="arreglo__celda"/g)).toHaveLength(3);
    expect(html).toMatch(/data-id="main@0\.pila\.datos\[0\]"[^>]*data-cambio/);
    expect(html.match(/data-fuera/g)).toHaveLength(2);
    expect(html).toContain('Fuera de la pila: [1] y [2].');
    expect(html).toMatch(/<span class="arreglo__marca" data-fila="1"[^>]*>.*↑.*tope<\/span>/s);
    expect(html).not.toContain('style=');
    // El índice dice qué es para el lector de pantalla.
    expect(html).toMatch(
      /class="arreglo__indice"[^>]*>\s*<span class="visualmente-oculto"[^>]*>índice <\/span>/,
    );
  });

  it('el desbordamiento lleva su etiqueta de error escrita', async () => {
    const paso = ultimo([
      pilaEstatica(1),
      ...apilar(0, 4),
      { op: 'escribir', linea: 3, puntero: 'pila.datos', indice: 1, valor: 5 },
    ]);
    const html = await container.renderToString(DibujoMemoria, { props: { paso, heap: false } });
    expect(html).toContain('✗ desbordamiento: tope + 1 = 1 y datos solo llega hasta [0].');
  });
});

describe('flechas: cuándo es variante C', () => {
  it('solo de un bloque del heap a OTRO bloque que está más arriba', () => {
    expect(esHeapQueSube(true, true, false, 10, 200)).toBe(true);
    // Un bloque que se apunta a sí mismo: su campo está debajo de su cabecera, pero no sube.
    expect(esHeapQueSube(true, true, true, 10, 200)).toBe(false);
    expect(esHeapQueSube(true, true, false, 300, 200)).toBe(false);
    expect(esHeapQueSube(false, true, false, 10, 200)).toBe(false);
    expect(esHeapQueSube(true, false, false, 10, 200)).toBe(false);
  });
});

describe('flechas: geometría (variante C)', () => {
  const caja = (left: number, top: number, ancho = 100, alto = 60) => ({
    left,
    right: left + ancho,
    top,
    height: alto,
  });

  it('sin variante C, el trazo es el de siempre (las publicadas no cambian)', () => {
    // De la pila (a la izquierda) a un bloque del heap a la derecha.
    expect(trazoDeFlecha(caja(10, 50, 80, 20), caja(200, 40), 400, false)).toBe(
      'M94.0,60.0 C147.0,60.0 147.0,54.0 200.0,54.0',
    );
    // Hacia abajo en la misma columna (la pila sobre el heap en celular).
    expect(trazoDeFlecha(caja(10, 50, 80, 20), caja(10, 300), 300, false)).toBe(
      'M94.0,60.0 C139.2,60.0 155.2,314.0 110.0,314.0',
    );
  });

  it('de Heap a Heap hacia arriba: entra 12 px más abajo y por un carril más afuera', () => {
    const d = trazoDeFlecha(caja(20, 200, 80, 20), caja(10, 40), 400, true);
    // y2 = arriba + 26 (las que bajan entran en arriba + 14).
    expect(d.endsWith(' 110.0,66.0')).toBe(true);
    const c1 = Number(/C([0-9.]+),/.exec(d)?.[1]);
    expect(c1 - 104).toBeGreaterThanOrEqual(40);
  });

  it('ninguna curva de la variante C pasa de 12 px fuera del dibujo', () => {
    for (const ancho of [180, 240, 320]) {
      const d = trazoDeFlecha(caja(20, 600, ancho - 40, 20), caja(10, 40, ancho - 20), ancho, true);
      const [x1, , c1, , c2, , x2] = d.match(/-?[0-9.]+/g)?.map(Number) ?? [];
      // Punto más a la derecha de un Bézier con los controles en x + curva: 0,75 · curva.
      const masAfuera =
        Math.max(x1 ?? 0, x2 ?? 0) + 0.75 * Math.max((c1 ?? 0) - (x1 ?? 0), (c2 ?? 0) - (x2 ?? 0));
      expect(masAfuera).toBeLessThanOrEqual(ancho + MARGEN_FLECHA_FUERA + 0.1);
    }
  });
});
