// Escenarios del simulador de memoria de la Unidad 1.1: fraccion-suma (a + b es
// a.operator+(b)) y vector-crece (el bloque que crece, la copia profunda, operator=
// y la trampa de crecer sin delete[]). Cada escenario coincide línea a línea con su
// main.cpp real, y lo que «imprime» coincide con la salida esperada del caso 1.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ErrorEscenario, esCampoArreglo, generarPasos, type Paso } from '../src/engines/memoria.ts';
import { ESCENARIOS_MEMORIA } from '../src/engines/escenarios/index.ts';
import {
  CODIGO_CRECER_SIN_DELETE,
  CODIGO_FRACCION,
  CODIGO_VECTOR,
  DATOS_FRACCION,
  DATOS_VECTOR,
  LINEAS_FRACCION,
  LINEAS_VECTOR,
  escenarioCrecerSinDelete,
  escenarioFraccion,
  escenarioVector,
  simplificada,
} from '../src/engines/escenarios/tda.ts';
import { leerArchivo } from '../src/lib/ejercicios-cpp.ts';
import { validarPausas } from '../src/lib/pausas.ts';

const ultimo = (pasos: readonly Paso[]): Paso => {
  const p = pasos.at(-1);
  if (p === undefined) throw new Error('sin pasos');
  return p;
};

/** La línea contiene lo esperado; una llave sola debe ser exactamente la línea. */
function comprobarLineas(
  codigo: {
    readonly ejercicio: string;
    readonly archivo: string;
    readonly desde: number;
    readonly hasta: number;
  },
  lineasEsperadas: Readonly<Record<number, string>>,
  pasos: readonly Paso[],
): void {
  const lineas = leerArchivo(codigo.ejercicio, codigo.archivo).split('\n');
  for (const [n, texto] of Object.entries(lineasEsperadas)) {
    const linea = lineas[Number(n) - 1];
    if (texto === '}') expect(linea?.trim(), `línea ${n}`).toBe('}');
    else expect(linea, `línea ${n}`).toContain(texto);
  }
  for (const p of pasos) {
    expect(lineasEsperadas[p.linea], `línea ${String(p.linea)} sin comprobar`).toBeDefined();
    expect(p.linea).toBeGreaterThanOrEqual(codigo.desde);
    expect(p.linea).toBeLessThanOrEqual(codigo.hasta);
  }
}

/** Lo que imprimen los pasos aparece, en orden, en la salida del caso 1. */
function comprobarImpresos(ejercicio: string, pasos: readonly Paso[], cuantos: number): void {
  const salida = readFileSync(`cpp/${ejercicio}/casos/1.salida.txt`, 'utf8').replace(/\r\n/g, '\n');
  const impresos = pasos
    .map((p) => /^Imprime «(.*?)»/.exec(p.mensaje)?.[1])
    .filter((t): t is string => t !== undefined);
  expect(impresos).toHaveLength(cuantos);
  let desde = 0;
  for (const texto of impresos) {
    const donde = salida.indexOf(texto, desde);
    expect(donde, texto).toBeGreaterThanOrEqual(0);
    desde = donde + texto.length;
  }
}

const entradaDe = (ejercicio: string): string =>
  readFileSync(`cpp/${ejercicio}/casos/1.entrada.txt`, 'utf8');

describe('fraccion-suma', () => {
  const pasos = generarPasos(escenarioFraccion(DATOS_FRACCION.porDefecto));

  it('cada línea usada contiene lo esperado en el main.cpp real', () => {
    comprobarLineas(CODIGO_FRACCION, LINEAS_FRACCION, pasos);
  });

  it('los datos por defecto son los del caso 1 y lo impreso es su salida', () => {
    const [an, ad, bn, bd] = DATOS_FRACCION.porDefecto;
    expect(entradaDe(CODIGO_FRACCION.ejercicio).trim().split(/\s+/)).toEqual([
      `${String(an)}/${String(ad)}`,
      `${String(bn)}/${String(bd)}`,
    ]);
    comprobarImpresos(CODIGO_FRACCION.ejercicio, pasos, 5);
  });

  it('a + b apila operator+ con this apuntando a a y otra como otro nombre de b', () => {
    const llamada = pasos.find((p) => p.pila.length === 2);
    const marco = llamada?.pila[1];
    expect(marco?.funcion).toBe('operator+');
    const a = llamada?.pila[0]?.variables.find((v) => v.nombre === 'a');
    const self = marco?.variables.find((v) => v.nombre === 'this');
    expect(self?.tipo).toBe('const Fraccion*');
    expect(self?.forma === 'simple' ? self.valor : undefined).toMatchObject({
      tipo: 'puntero',
      dir: a?.forma === 'objeto' ? a.dir : -1,
    });
    const otra = marco?.variables.find((v) => v.nombre === 'otra');
    expect(otra?.forma === 'referencia' ? otra.de.nombre : undefined).toBe('b');
  });

  it('suma queda en main con la fracción simplificada; sin heap ni avisos', () => {
    const conSuma = pasos.find((p) => p.pila[0]?.variables.some((v) => v.nombre === 'suma'));
    const suma = conSuma?.pila[0]?.variables.find((v) => v.nombre === 'suma');
    const campos =
      suma?.forma === 'objeto'
        ? suma.campos.map((c) => (esCampoArreglo(c) ? undefined : c.valor))
        : [];
    expect(campos).toEqual([
      { tipo: 'entero', n: 5 },
      { tipo: 'entero', n: 4 },
    ]);
    for (const p of pasos) {
      expect(p.heap).toEqual([]);
      expect(p.avisos).toEqual([]);
    }
    expect(ultimo(pasos).pila[0]?.variables).toEqual([]);
  });

  it.each([
    [1, 1, 1, 1],
    [9, 9, 1, 9],
    [2, 4, 6, 8],
    [9, 1, 9, 1],
  ])('con %i/%i y %i/%i genera sus pasos sin errores', (an, ad, bn, bd) => {
    expect(() => generarPasos(escenarioFraccion([an, ad, bn, bd]))).not.toThrow();
  });

  it('simplificada deja el signo en el numerador y 0 como 0/1', () => {
    expect(simplificada(6, -8)).toEqual({ num: -3, den: 4 });
    expect(simplificada(0, 5)).toEqual({ num: 0, den: 1 });
    expect(simplificada(10, 8)).toEqual({ num: 5, den: 4 });
  });

  it('simplificada nunca se cuelga: denominador 0 o NaN lanzan (regresión del mcd(0, 0))', () => {
    expect(() => simplificada(0, 0)).toThrow(ErrorEscenario);
    expect(() => simplificada(3, 0)).toThrow(/denominador no puede ser 0/);
    expect(() => simplificada(Number.NaN, 4)).toThrow(ErrorEscenario);
    expect(() => simplificada(3, Number.NaN)).toThrow(ErrorEscenario);
  });

  it('exige exactamente cuatro números, cada uno de 1 a 9 (nunca se cuelga con un 0)', () => {
    expect(() => escenarioFraccion([1, 2, 3])).toThrow(/cuatro/);
    for (const malos of [
      [0, 0, 0, 0],
      [1, 0, 1, 1],
      [1, 2, 3, 10],
      [1, 2, 3, Number.NaN],
      [1.5, 2, 3, 4],
    ]) {
      expect(() => escenarioFraccion(malos), malos.join(',')).toThrow(/de 1 a 9/);
    }
  });
});

describe('vector-crece', () => {
  const pasos = generarPasos(escenarioVector(DATOS_VECTOR.porDefecto));

  it('cada línea usada contiene lo esperado en el main.cpp real', () => {
    comprobarLineas(CODIGO_VECTOR, LINEAS_VECTOR, pasos);
  });

  it('los datos por defecto son los del caso 1 y lo impreso es su salida', () => {
    const entrada = entradaDe(CODIGO_VECTOR.ejercicio).trim().split(/\s+/).map(Number);
    expect(entrada).toEqual([DATOS_VECTOR.cantidad, ...DATOS_VECTOR.porDefecto]);
    // Al crear, cinco «Agregado», el vector, la copia, el original, otro y la autoasignación.
    comprobarImpresos(CODIGO_VECTOR.ejercicio, pasos, 11);
  });

  it('crece dos veces (2 → 4 → 8) y cada bloque viejo se libera: sin fugas ni avisos', () => {
    for (const p of pasos) expect(p.avisos, `línea ${String(p.linea)}`).toEqual([]);
    const crecimientos = pasos.filter((p) => p.mensaje.includes('crecer() pide un bloque de'));
    expect(crecimientos.map((p) => /bloque de (\d+)/.exec(p.mensaje)?.[1])).toEqual(['4', '8']);
    const fin = ultimo(pasos);
    // v: 2, 4 y 8; copia: 8; otro: 2 y 8.
    expect(fin.heap.map((b) => b.campos.length)).toEqual([2, 4, 8, 8, 2, 8]);
    expect(fin.heap.every((b) => b.liberado)).toBe(true);
  });

  it('justo después de crecer, el bloque nuevo tiene la copia y el viejo está liberado', () => {
    const paso = pasos.find((p) => p.mensaje.includes('crecer() pide un bloque de 4'));
    const [viejo, nuevo] = paso?.heap ?? [];
    expect(viejo?.liberado).toBe(true);
    expect(nuevo?.liberado).toBe(false);
    expect(nuevo?.campos.map((c) => (c.valor.tipo === 'entero' ? c.valor.n : null))).toEqual([
      3, 8, 0, 0,
    ]);
    // Los dos lugares nuevos todavía no tienen valor (new[] no limpia el bloque).
    expect(
      nuevo?.campos.slice(2).every((c) => c.valor.tipo === 'entero' && c.valor.sinIniciar === true),
    ).toBe(true);
  });

  it('las pausas caen en líneas con paso y no en el relleno', () => {
    const variante = ESCENARIOS_MEMORIA['vector-crece'].variantes[0];
    expect(() => {
      validarPausas(
        variante.pausas,
        {
          desde: CODIGO_VECTOR.desde,
          hasta: CODIGO_VECTOR.hasta,
          relleno: CODIGO_VECTOR.relleno,
          lineasDePasos: pasos.map((p) => p.linea),
        },
        'vector-crece',
      );
    }).not.toThrow();
  });

  it.each([[[-999, 999, 0, 1, -1]], [[1, 1, 1, 1, 1]]])(
    'con %j genera sus pasos sin avisos',
    (datos) => {
      for (const p of generarPasos(escenarioVector(datos))) expect(p.avisos).toEqual([]);
    },
  );

  it('exige exactamente cinco valores, enteros y en su rango (ErrorEscenario, que la isla muestra)', () => {
    expect(() => escenarioVector([1, 2])).toThrow(/cinco/);
    for (const malos of [
      [1, 2, 3, 4, 1000],
      [1, 2, 3, 4, -1000],
      [1, 2, 3, 4, 1.5],
      [1, 2, 3, 4, Number.NaN],
    ]) {
      expect(() => escenarioVector(malos), malos.join(',')).toThrow(ErrorEscenario);
    }
  });

  it('lo que dan por correcto las pausas es lo que muestra el motor', () => {
    const vivosAntesDe = (linea: number): number => {
      const i = pasos.findIndex((p) => p.linea === linea);
      const anterior = pasos[i - 1];
      return anterior?.heap.filter((b) => !b.liberado).length ?? -1;
    };
    const vivosDespuesDe = (linea: number): number => {
      const ultimoDeLaLinea = pasos.filter((p) => p.linea === linea).at(-1);
      return ultimoDeLaLinea?.heap.filter((b) => !b.liberado).length ?? -1;
    };
    // Línea 55: después de copia = v, dos bloques vivos (v y copia).
    expect(vivosDespuesDe(55)).toBe(2);
    // Línea 64: el bloque de 2 de otro queda liberado y otro tiene uno de la capacidad de copia.
    const tras64 = pasos.filter((p) => p.linea === 64).at(-1);
    const deDos = tras64?.heap.filter((b) => b.campos.length === 2) ?? [];
    expect(deDos.length).toBeGreaterThan(0);
    expect(deDos.every((b) => b.liberado)).toBe(true);
    // Línea 77: antes de los destructores hay tres bloques vivos, uno por Vector (mismo no tiene).
    expect(vivosAntesDe(77)).toBe(3);
    const destructores = pasos.filter((p) => p.linea === 77 && p.mensaje.includes('delete[]'));
    expect(destructores).toHaveLength(3);
    const variante = ESCENARIOS_MEMORIA['vector-crece'].variantes[0];
    expect(variante.pausas.map((p) => [p.linea, p.correcta])).toEqual([
      [55, 1],
      [64, 2],
      [77, 0],
    ]);
  });
});

describe('vector-crece: ¿y si crecer no libera el bloque viejo?', () => {
  const pasos = generarPasos(escenarioCrecerSinDelete());

  it('el bloque de 2 queda como fuga desde que crece hasta el final', () => {
    expect(pasos.every((p) => p.linea >= 1 && p.linea <= CODIGO_CRECER_SIN_DELETE.length)).toBe(
      true,
    );
    const primeraFuga = pasos.findIndex((p) => p.avisos.some((a) => a.tipo === 'fuga'));
    expect(pasos[primeraFuga]?.linea).toBe(5);
    expect(pasos.slice(0, primeraFuga).every((p) => p.avisos.length === 0)).toBe(true);
    const fin = ultimo(pasos);
    expect(fin.avisos.map((a) => a.tipo)).toEqual(['fuga']);
    expect(fin.heap.map((b) => [b.campos.length, b.liberado])).toEqual([
      [2, false],
      [4, true],
    ]);
  });
});
