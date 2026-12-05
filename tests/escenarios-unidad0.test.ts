// Escenarios del simulador de memoria de la Unidad 0: intercambio (tres formas de
// pasar parámetros) y arreglo-copia (copia profunda, operator= y destructores; y
// la trampa de la copia superficial). Cada escenario coincide línea a línea con su
// archivo de cpp/, y lo que «imprime» arreglo-copia coincide con la salida esperada.

import { readFileSync } from 'node:fs';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { beforeAll, describe, expect, it } from 'vitest';
import SimuladorMemoria from '../src/components/SimuladorMemoria.astro';
import { generarPasos, type Paso, type Variable } from '../src/engines/memoria.ts';
import { ESCENARIOS_MEMORIA, esIdEscenarioMemoria } from '../src/engines/escenarios/index.ts';
import {
  DATOS_INTERCAMBIO,
  EJERCICIO_INTERCAMBIO,
  FORMAS_INTERCAMBIO,
  LINEAS_INTERCAMBIO,
  LINEAS_MAIN_INTERCAMBIO,
  escenarioIntercambio,
  type FormaIntercambio,
} from '../src/engines/escenarios/intercambio.ts';
import {
  CAMBIO_EN_COPIA,
  CODIGO_ARREGLO_COPIA,
  CODIGO_COPIA_SUPERFICIAL,
  DATOS_ARREGLO_COPIA,
  LINEAS_ARREGLO_COPIA,
  escenarioArregloCopia,
  escenarioCopiaSuperficial,
} from '../src/engines/escenarios/arreglo-copia.ts';
import {
  CODIGO_ARITMETICA,
  CODIGO_MEMORIA_BASICA,
  DATOS_MEMORIA_BASICA,
  EJERCICIO_MEMORIA_BASICA,
  LINEAS_ARITMETICA,
  LINEAS_MAIN_ARITMETICA,
  LINEAS_MEMORIA_BASICA,
  TAM,
  escenarioAritmetica,
  escenarioMemoriaBasica,
} from '../src/engines/escenarios/memoria-basica.ts';
import { leerArchivo } from '../src/lib/ejercicios-cpp.ts';

const ultimo = (pasos: readonly Paso[]): Paso => {
  const p = pasos.at(-1);
  if (p === undefined) throw new Error('sin pasos');
  return p;
};
const enMain = (p: Paso, nombre: string): Variable | undefined =>
  p.pila[0]?.variables.find((v) => v.nombre === nombre);
const valorEnMain = (p: Paso, nombre: string): number | undefined => {
  const v = enMain(p, nombre);
  return v?.forma === 'simple' && v.valor.tipo === 'entero' ? v.valor.n : undefined;
};
const lineasDe = (ejercicio: string, archivo: string): string[] =>
  leerArchivo(ejercicio, archivo).split('\n');
/** La línea contiene lo esperado; una llave sola debe ser exactamente la línea. */
const coincide = (linea: string | undefined, texto: string, donde: string): void => {
  if (texto === '}') expect(linea?.trim(), donde).toBe('}');
  else expect(linea, donde).toContain(texto);
};
const FORMAS: readonly FormaIntercambio[] = ['valor', 'referencia', 'puntero'];

describe('intercambio', () => {
  it('cada línea usada contiene lo esperado en Intercambio.cpp, y las citas de main.cpp también', () => {
    const fuente = lineasDe(EJERCICIO_INTERCAMBIO, 'Intercambio.cpp');
    for (const [n, texto] of Object.entries(LINEAS_INTERCAMBIO)) {
      coincide(fuente[Number(n) - 1], texto, `línea ${n}`);
    }
    const main = lineasDe(EJERCICIO_INTERCAMBIO, 'main.cpp');
    for (const [n, texto] of Object.entries(LINEAS_MAIN_INTERCAMBIO)) {
      expect(main[Number(n) - 1], `main.cpp línea ${n}`).toContain(texto);
    }
    for (const forma of FORMAS) {
      const f = FORMAS_INTERCAMBIO[forma];
      for (const n of f.lineasMain) expect(LINEAS_MAIN_INTERCAMBIO[n]).toBeDefined();
      for (const p of generarPasos(escenarioIntercambio(forma, [3, 8]))) {
        expect(LINEAS_INTERCAMBIO[p.linea], `${forma}: línea ${String(p.linea)}`).toBeDefined();
        expect(p.linea).toBeGreaterThanOrEqual(f.desde);
        expect(p.linea).toBeLessThanOrEqual(f.hasta);
      }
    }
  });

  it.each([
    [3, 8],
    [-5, 7],
    [4, 4],
    [DATOS_INTERCAMBIO.min, DATOS_INTERCAMBIO.max],
  ])(
    'con %i y %i: por valor no cambia nada; por referencia y por puntero se intercambian',
    (x, y) => {
      const fin = (forma: FormaIntercambio) =>
        ultimo(generarPasos(escenarioIntercambio(forma, [x, y])));
      const v = fin('valor');
      expect([valorEnMain(v, 'xv'), valorEnMain(v, 'yv')]).toEqual([x, y]);
      const r = fin('referencia');
      expect([valorEnMain(r, 'xr'), valorEnMain(r, 'yr')]).toEqual([y, x]);
      const p = fin('puntero');
      expect([valorEnMain(p, 'xp'), valorEnMain(p, 'yp')]).toEqual([y, x]);
      for (const final of [v, r, p]) expect(final.pila).toHaveLength(1);
    },
  );

  it('el primer paso ya muestra a main con sus dos variables; cada paso, sin avisos', () => {
    for (const forma of FORMAS) {
      const pasos = generarPasos(escenarioIntercambio(forma, [3, 8]));
      const primero = pasos[0];
      if (primero === undefined) throw new Error('sin pasos');
      const f = FORMAS_INTERCAMBIO[forma];
      expect(primero.pila[0]?.variables.map((v) => v.nombre)).toEqual([f.x, f.y]);
      expect(primero.cambios).toEqual([`main@0.${f.x}`, `main@0.${f.y}`]);
      for (const p of pasos) expect(p.avisos).toEqual([]);
    }
  });

  it('por referencia, a y b son las de main y no ocupan pila; por puntero, guardan sus direcciones', () => {
    const r = generarPasos(escenarioIntercambio('referencia', [3, 8]))[1];
    const a = r?.pila[1]?.variables.find((v) => v.nombre === 'a');
    expect(a?.forma === 'referencia' ? a.de.nombre : undefined).toBe('xr');
    expect(r?.pila[1]?.variables.every((v) => v.forma === 'referencia')).toBe(true);
    const p = generarPasos(escenarioIntercambio('puntero', [3, 8]))[1];
    const pa = p?.pila[1]?.variables.find((v) => v.nombre === 'a');
    const xp = p === undefined ? undefined : enMain(p, 'xp');
    expect(pa?.forma === 'simple' ? pa.valor : undefined).toMatchObject({
      tipo: 'puntero',
      dir: xp?.forma === 'simple' ? xp.dir : -1,
    });
  });

  it('exige exactamente dos datos', () => {
    expect(() => escenarioIntercambio('valor', [1])).toThrow(/dos datos/);
    expect(() => escenarioIntercambio('valor', [1, 2, 3])).toThrow(/dos datos/);
  });
});

describe('arreglo-copia', () => {
  const pasos = generarPasos(escenarioArregloCopia(DATOS_ARREGLO_COPIA.porDefecto));

  it('cada línea usada contiene lo esperado en el main.cpp real', () => {
    const lineas = lineasDe(CODIGO_ARREGLO_COPIA.ejercicio, CODIGO_ARREGLO_COPIA.archivo);
    for (const [n, texto] of Object.entries(LINEAS_ARREGLO_COPIA)) {
      coincide(lineas[Number(n) - 1], texto, `línea ${n}`);
    }
    for (const p of pasos) {
      expect(LINEAS_ARREGLO_COPIA[p.linea], `línea ${String(p.linea)} sin comprobar`).toBeDefined();
      expect(p.linea).toBeGreaterThanOrEqual(CODIGO_ARREGLO_COPIA.desde);
      expect(p.linea).toBeLessThanOrEqual(CODIGO_ARREGLO_COPIA.hasta);
    }
  });

  it('lo que imprime es la salida esperada del primer caso de prueba', () => {
    const base = `cpp/${CODIGO_ARREGLO_COPIA.ejercicio}/casos/1`;
    const entrada = readFileSync(`${base}.entrada.txt`, 'utf8').trim().split(/\s+/).map(Number);
    // Entrada: tamaño, los valores, la posición y el valor nuevo.
    expect(entrada).toEqual([
      DATOS_ARREGLO_COPIA.cantidad,
      ...DATOS_ARREGLO_COPIA.porDefecto,
      CAMBIO_EN_COPIA.posicion,
      CAMBIO_EN_COPIA.nuevo,
    ]);
    const salida = readFileSync(`${base}.salida.txt`, 'utf8').replace(/\r\n/g, '\n');
    const impresos = pasos
      .map((p) => /^Imprime «(.*)»/.exec(p.mensaje)?.[1])
      .filter((t): t is string => t !== undefined);
    expect(impresos).toHaveLength(7);
    // En el mismo orden que la salida real.
    let desde = 0;
    for (const texto of impresos) {
      const donde = salida.indexOf(texto, desde);
      expect(donde, texto).toBeGreaterThanOrEqual(0);
      desde = donde + texto.length;
    }
  });

  it('sin avisos en ningún paso: copia profunda, operator= sin fuga y tres destructores', () => {
    for (const p of pasos) expect(p.avisos, `línea ${String(p.linea)}`).toEqual([]);
    const fin = ultimo(pasos);
    expect(fin.heap).toHaveLength(4);
    expect(fin.heap.every((b) => b.liberado)).toBe(true);
    const destructores = pasos.filter((p) => p.mensaje.includes('su destructor (~Arreglo)'));
    expect(destructores.map((p) => /se destruye (\w+)/.exec(p.mensaje)?.[1])).toEqual([
      'otro',
      'copia',
      'original',
    ]);
  });

  it('copia tiene su propio bloque y cambiarla no toca a original', () => {
    const trasCambio = pasos.find((p) => p.linea === 71);
    if (trasCambio === undefined) throw new Error('sin paso 71');
    const [bOriginal, bCopia] = trasCambio.heap;
    expect(bOriginal?.dir).not.toBe(bCopia?.dir);
    expect(bOriginal?.campos.map((c) => (c.valor.tipo === 'entero' ? c.valor.n : NaN))).toEqual([
      5, 8, 3, 1,
    ]);
    expect(bCopia?.campos.map((c) => (c.valor.tipo === 'entero' ? c.valor.n : NaN))).toEqual([
      5, 8, 9, 1,
    ]);
  });

  it('el constructor de copia copia los valores de ese momento (el 9 llega recién en la línea 71)', () => {
    const valores = (p: Paso | undefined, i: number) =>
      p?.heap[i]?.campos.map((c) => (c.valor.tipo === 'entero' ? c.valor.n : NaN));
    const tras53 = pasos.filter((p) => p.linea === 53).at(-1);
    expect(valores(tras53, 1)).toEqual([5, 8, 3, 1]);
    const en71 = pasos.find((p) => p.linea === 71);
    expect(en71?.cambios.length).toBeGreaterThan(0);
    expect(valores(en71, 1)).toEqual([5, 8, 9, 1]);
  });

  it('mismo es una referencia a otro (sin pila propia)', () => {
    const p = pasos.find((x) => x.linea === 88);
    const mismo = p === undefined ? undefined : enMain(p, 'mismo');
    expect(mismo?.forma === 'referencia' ? mismo.de.nombre : undefined).toBe('otro');
  });

  it('con otros datos válidos sigue sin avisos', () => {
    for (const datos of [
      [-999, 0, 999, 7],
      [1, 1, 1, 1],
    ]) {
      for (const p of generarPasos(escenarioArregloCopia(datos))) expect(p.avisos).toEqual([]);
    }
    expect(() => escenarioArregloCopia([1, 2, 3])).toThrow(/cuatro valores/);
  });

  it('trampa: sin constructor de copia, comparten el bloque y al final se libera dos veces', () => {
    const trampa = generarPasos(escenarioCopiaSuperficial());
    expect(trampa.every((p) => p.linea <= CODIGO_COPIA_SUPERFICIAL.length)).toBe(true);
    expect(ultimo(trampa).heap).toHaveLength(1);
    const tipos = trampa.flatMap((p) => p.avisos.map((a) => a.tipo));
    expect(tipos).toContain('colgante');
    expect(tipos).toContain('doble-liberacion');
    expect(trampa.some((p) => p.mensaje.includes('copia superficial'))).toBe(true);
    // copia.asignar(0, 1) se ve también en original: el bloque es uno solo.
    const trasCambio = trampa.find((p) => p.linea === 5);
    expect(trasCambio?.heap[0]?.campos[0]?.valor).toEqual({ tipo: 'entero', n: 1 });
    // La doble liberación llega solo con el segundo destructor.
    const conDoble = trampa.filter((p) => p.avisos.some((a) => a.tipo === 'doble-liberacion'));
    expect(conDoble).toHaveLength(1);
    expect(conDoble[0]?.mensaje).toContain('doble liberación');
    expect(conDoble[0]?.mensaje).toContain('se destruye original');
  });
});

describe('memoria-basica y aritmetica', () => {
  const basica = generarPasos(escenarioMemoriaBasica(DATOS_MEMORIA_BASICA.porDefecto));
  const aritmetica = generarPasos(escenarioAritmetica(DATOS_MEMORIA_BASICA.porDefecto));
  const salida1 = readFileSync(
    `cpp/${EJERCICIO_MEMORIA_BASICA}/casos/1.salida.txt`,
    'utf8',
  ).replace(/\r\n/g, '\n');
  const impresos = (pasos: readonly Paso[]) =>
    pasos
      .map((p) => /^Imprime «(.*)»/.exec(p.mensaje)?.[1])
      .filter((t): t is string => t !== undefined);

  it('cada línea usada contiene lo esperado en main.cpp y en Memoria.cpp', () => {
    const main = lineasDe(EJERCICIO_MEMORIA_BASICA, 'main.cpp');
    const memoria = lineasDe(EJERCICIO_MEMORIA_BASICA, 'Memoria.cpp');
    for (const [n, texto] of Object.entries(LINEAS_MEMORIA_BASICA)) {
      coincide(main[Number(n) - 1], texto, `main.cpp línea ${n}`);
    }
    for (const [n, texto] of Object.entries(LINEAS_MAIN_ARITMETICA)) {
      coincide(main[Number(n) - 1], texto, `main.cpp línea ${n}`);
    }
    for (const [n, texto] of Object.entries(LINEAS_ARITMETICA)) {
      coincide(memoria[Number(n) - 1], texto, `Memoria.cpp línea ${n}`);
    }
    for (const [pasos, lineas, codigo] of [
      [basica, LINEAS_MEMORIA_BASICA, CODIGO_MEMORIA_BASICA],
      [aritmetica, LINEAS_ARITMETICA, CODIGO_ARITMETICA],
    ] as const) {
      for (const p of pasos) {
        expect(lineas[p.linea], `línea ${String(p.linea)} sin comprobar`).toBeDefined();
        expect(p.linea).toBeGreaterThanOrEqual(codigo.desde);
        expect(p.linea).toBeLessThanOrEqual(codigo.hasta);
      }
    }
    // TAM del escenario = TAM del programa.
    expect(main.some((l) => l.includes(`const int TAM = ${String(TAM)};`))).toBe(true);
  });

  it('lo que imprimen, en orden, está en la salida del caso 1 (x = 5)', () => {
    expect(readFileSync(`cpp/${EJERCICIO_MEMORIA_BASICA}/casos/1.entrada.txt`, 'utf8').trim()).toBe(
      String(DATOS_MEMORIA_BASICA.porDefecto[0]),
    );
    const todos = [...impresos(basica), ...impresos(aritmetica)];
    expect(todos).toHaveLength(1 + TAM);
    let desde = 0;
    for (const texto of todos) {
      const donde = salida1.indexOf(texto, desde);
      expect(donde, texto).toBeGreaterThanOrEqual(0);
      desde = donde + texto.length;
    }
  });

  it('el tramo mostrado empieza y termina donde dicen desde y hasta', () => {
    const main = lineasDe(EJERCICIO_MEMORIA_BASICA, 'main.cpp');
    const memoria = lineasDe(EJERCICIO_MEMORIA_BASICA, 'Memoria.cpp');
    expect(main[CODIGO_MEMORIA_BASICA.desde - 1]).toContain('int main() {');
    expect(main[CODIGO_MEMORIA_BASICA.hasta - 1]?.trim()).toBe('}');
    expect(memoria[CODIGO_ARITMETICA.desde - 1]).toContain('void mostrarArreglo(');
    expect(memoria[CODIGO_ARITMETICA.hasta - 1]?.trim()).toBe('}');
  });

  it.each([
    [1, 5],
    [2, -3],
    [4, 1000],
    [5, -1000],
  ])('caso %i (x = %i): *p, lo impreso y la aritmética coinciden con su salida', (caso, x) => {
    const salida = readFileSync(
      `cpp/${EJERCICIO_MEMORIA_BASICA}/casos/${String(caso)}.salida.txt`,
      'utf8',
    ).replace(/\r\n/g, '\n');
    const pasosB = generarPasos(escenarioMemoriaBasica([x]));
    // La línea 44 imprime «*p = …»: el valor lo lee el motor.
    const lectura = pasosB.find((p) => p.linea === 44);
    const leido = /vale (-?\d+)\.$/.exec(lectura?.mensaje ?? '')?.[1];
    const textos = [
      `*p = ${leido ?? '?'}`,
      ...impresos(pasosB),
      ...impresos(generarPasos(escenarioAritmetica([x]))),
    ];
    let desde = 0;
    for (const texto of textos) {
      const donde = salida.indexOf(texto, desde);
      expect(donde, texto).toBeGreaterThanOrEqual(0);
      desde = donde + texto.length;
    }
  });

  it('memoria-basica: basura hasta llenar, colgantes solo tras cada delete y nada pendiente', () => {
    const trasNew = basica.find((p) => p.linea === 53);
    expect(trasNew?.mensaje).toContain('basura (?)');
    expect(
      trasNew?.heap[1]?.campos.every((c) => c.valor.tipo === 'entero' && c.valor.sinIniciar),
    ).toBe(true);
    const colgantes = basica.filter((p) => p.avisos.length > 0);
    expect(colgantes.map((p) => p.linea)).toEqual([49, 59]);
    const fin = ultimo(basica);
    expect(fin.heap.every((b) => b.liberado)).toBe(true);
    expect(fin.avisos).toEqual([]);
  });

  it('aritmetica: cada vuelta lee y resalta el elemento siguiente, 4 bytes más allá', () => {
    const lecturas = aritmetica.filter((p) => p.linea === 9);
    expect(lecturas.map((p) => p.cambios)).toEqual(
      Array.from({ length: TAM }, (_, i) => [`campo:0x100.${String(i)}`]),
    );
    expect(lecturas[2]?.mensaje).toBe('v + 2 es 0x108, 8 bytes después de v: *(v + 2) vale 7.');
    for (const p of aritmetica) expect(p.avisos).toEqual([]);
  });

  it('con los extremos del rango, sin avisos fuera de los colgantes esperados', () => {
    for (const x of [DATOS_MEMORIA_BASICA.min, DATOS_MEMORIA_BASICA.max]) {
      expect(
        generarPasos(escenarioMemoriaBasica([x])).filter((p) => p.avisos.length > 0),
      ).toHaveLength(2);
      for (const p of generarPasos(escenarioAritmetica([x]))) expect(p.avisos).toEqual([]);
    }
    expect(() => escenarioMemoriaBasica([])).toThrow(/un dato/);
    expect(() => escenarioAritmetica([1, 2])).toThrow(/un dato/);
  });
});

describe('registro y simulador del build', () => {
  let contenedor: AstroContainer;
  beforeAll(async () => {
    contenedor = await AstroContainer.create();
  });

  it('el registro conoce los cuatro escenarios de la Unidad 0', () => {
    expect(esIdEscenarioMemoria('memoria-basica')).toBe(true);
    expect(esIdEscenarioMemoria('aritmetica')).toBe(true);
    expect(esIdEscenarioMemoria('intercambio')).toBe(true);
    expect(esIdEscenarioMemoria('arreglo-copia')).toBe(true);
    expect(ESCENARIOS_MEMORIA.intercambio.variantes.map((v) => v.id)).toEqual([
      'valor',
      'referencia',
      'puntero',
    ]);
    expect(ESCENARIOS_MEMORIA['arreglo-copia'].variantes.map((v) => v.id)).toEqual([
      'correcto',
      'copia-superficial',
    ]);
  });

  it.each(['memoria-basica', 'aritmetica', 'intercambio', 'arreglo-copia'] as const)(
    '%s se genera en el build con su versión sin JS',
    async (escenario) => {
      const html = await contenedor.renderToString(SimuladorMemoria, { props: { escenario } });
      expect(html).toContain(ESCENARIOS_MEMORIA[escenario].titulo);
      // Sin JS se ven el estado inicial y el final: al final, los bloques ya liberados.
      if (escenario === 'arreglo-copia') expect(html).toContain('liberado');
      // Sin JS: el estado inicial de aritmetica ya trae el arreglo lleno (x = 5).
      if (escenario === 'aritmetica') expect(html).toContain('<dd>5</dd>');
    },
  );
});
