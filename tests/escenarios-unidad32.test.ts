// Escenario «contar-ciclos» de la 3.2 (lineal, cuadratica y mitades): corre en
// el motor de memoria con todo n de su rango, la cuenta que devuelve es n, n · n
// y ⌊log₂ n⌋, cabe en los topes del motor y rechaza las entradas hostiles (con
// líneas de prueba); después, atado a Conteo.cpp y main.cpp reales y registrado
// en ESCENARIOS_MEMORIA.

import { describe, expect, it } from 'vitest';
import { ErrorEscenario, TOPES, generarPasos, type Paso } from '../src/engines/memoria.ts';
import { ESCENARIOS_MEMORIA, type Variante } from '../src/engines/escenarios/index.ts';

/** Las variantes de contar-ciclos con su tipo común (la trampa no trae datos). */
const VARIANTES: readonly Variante[] = ESCENARIOS_MEMORIA['contar-ciclos'].variantes;
import { leerArchivo } from '../src/lib/ejercicios-cpp.ts';
import {
  CODIGO_SECUENCIA,
  EJERCICIO_CONTEO,
  N_SECUENCIA,
  FORMAS_CONTEO,
  LINEAS_CONTEO,
  codigoConteo,
  TEXTO_CONTEO,
  TOPES_CONTEO,
  datosConteo,
  escenarioConteo,
  vueltasConteo,
  type FormaConteo,
  type LineasConteo,
} from '../src/engines/escenarios/conteo.ts';
import { comprobarDatosVariante } from '../src/lib/tus-datos.ts';

const LINEAS: LineasConteo = {
  total: 9,
  cabecera: 1,
  contador: 2,
  externo: 3,
  interno: 4,
  cuerpo: 5,
  retorno: 8,
  llamadaMain: 30,
  variable: 'r',
};

/** El int que guarda `nombre` en el marco de main al final. */
function enMain(pasos: readonly Paso[], nombre: string): number | undefined {
  const v = pasos.at(-1)?.pila[0]?.variables.find((x) => x.nombre === nombre);
  return v?.forma === 'simple' && v.valor.tipo === 'entero' ? v.valor.n : undefined;
}

const todos = FORMAS_CONTEO.flatMap((forma) => {
  const { min, max } = TOPES_CONTEO[forma];
  return Array.from({ length: max - min + 1 }, (_, i): [FormaConteo, number] => [forma, min + i]);
});

describe('escenarioConteo', () => {
  it.each(todos)('%s(%i): corre en el motor y devuelve sus vueltas a main', (forma, n) => {
    const e = escenarioConteo(forma, n, LINEAS);
    expect(e.operaciones.length).toBeLessThanOrEqual(TOPES.operaciones);
    const pasos = generarPasos(e);
    expect(enMain(pasos, 'r')).toBe(vueltasConteo(forma, n));
    // ops sube de 1 en 1 y solo en la línea del cuerpo.
    const cuentas = pasos
      .filter((p) => p.mensaje.startsWith('ops ahora guarda'))
      .map((p) => {
        expect(p.linea).toBe(LINEAS.cuerpo);
        return Number(/guarda (\d+)/u.exec(p.mensaje)?.[1]);
      });
    expect(cuentas).toEqual(Array.from({ length: vueltasConteo(forma, n) }, (_, i) => i + 1));
    // Al volver solo queda r en main: i, j, k y ops murieron con su ámbito o su marco.
    expect(pasos.at(-1)?.pila).toHaveLength(1);
  });

  it('las vueltas: n, n · n y log₂ n redondeado hacia abajo', () => {
    expect([1, 2, 3, 4, 5].map((n) => vueltasConteo('lineal', n))).toEqual([1, 2, 3, 4, 5]);
    expect([1, 2, 3, 4, 5].map((n) => vueltasConteo('cuadratica', n))).toEqual([1, 4, 9, 16, 25]);
    expect([1, 2, 3, 4, 7, 8, 16, 63, 64].map((n) => vueltasConteo('mitades', n))).toEqual([
      0, 1, 1, 2, 2, 3, 4, 5, 6,
    ]);
  });

  it('la condición del for se mira n + 1 veces (la convención de conteo)', () => {
    const pasos = generarPasos(escenarioConteo('lineal', 4, LINEAS));
    const condiciones = pasos.filter((p) => p.linea === LINEAS.externo && p.mensaje.includes('¿'));
    expect(condiciones).toHaveLength(5);
    expect(condiciones.at(-1)?.mensaje).toMatch(/la condición se miró 5/u);
  });

  it('cuadratica(5), el caso más largo, deja margen en el tope de operaciones', () => {
    expect(escenarioConteo('cuadratica', 5, LINEAS).operaciones.length).toBeLessThanOrEqual(
      TOPES.operaciones * 0.6,
    );
  });

  it('mitades(1): el cuerpo no corre y devuelve 0', () => {
    const pasos = generarPasos(escenarioConteo('mitades', 1, LINEAS));
    expect(enMain(pasos, 'r')).toBe(0);
    expect(pasos.some((p) => p.mensaje.includes('no corre ni una vez'))).toBe(true);
  });

  it('mitades avisa que la división entre enteros descarta el resto solo cuando k es impar', () => {
    const avisos = (n: number) =>
      generarPasos(escenarioConteo('mitades', n, LINEAS)).filter((p) =>
        p.mensaje.includes('descarta el resto'),
      );
    // 5 → 2 (impar) → 1 (par): un aviso, en el paso que deja k en 2.
    expect(avisos(5).map((p) => p.mensaje)).toEqual([
      'k = k / 2 deja k en 2 (la división entre enteros descarta el resto). ¿2 > 1? Sí: otra vuelta.',
    ]);
    expect(avisos(16)).toHaveLength(0);
    // 63 → 31 → 15 → 7 → 3 → 1: todos impares.
    expect(avisos(63)).toHaveLength(5);
  });

  it.each([
    ['lineal', 0],
    ['lineal', 6],
    ['cuadratica', 6],
    ['mitades', 0],
    ['mitades', 65],
    ['lineal', 2.5],
    ['lineal', Number.NaN],
    ['lineal', Number.POSITIVE_INFINITY],
    ['mitades', -1],
  ] as const)('rechaza %s con n = %p', (forma, n) => {
    expect(() => escenarioConteo(forma, n, LINEAS)).toThrow(ErrorEscenario);
    expect(() => vueltasConteo(forma, n)).toThrow(ErrorEscenario);
  });

  it('cuadratica sin la línea del for de dentro se rechaza', () => {
    const sinInterno: LineasConteo = {
      total: LINEAS.total,
      cabecera: LINEAS.cabecera,
      contador: LINEAS.contador,
      externo: LINEAS.externo,
      cuerpo: LINEAS.cuerpo,
      retorno: LINEAS.retorno,
      llamadaMain: LINEAS.llamadaMain,
      variable: LINEAS.variable,
    };
    expect(() => escenarioConteo('cuadratica', 2, sinInterno)).toThrow(ErrorEscenario);
  });

  it('una línea fuera del código que se muestra la rechaza el motor', () => {
    expect(() => generarPasos(escenarioConteo('lineal', 2, { ...LINEAS, total: 4 }))).toThrow();
  });
});

describe('«tus datos» y el código esperado', () => {
  it.each(FORMAS_CONTEO)(
    '%s: datos válidos, con el valor por defecto dentro del rango',
    (forma) => {
      const d = datosConteo(forma);
      expect(() => {
        comprobarDatosVariante(d, forma);
      }).not.toThrow();
      expect(d.min).toBe(TOPES_CONTEO[forma].min);
      expect(d.max).toBe(TOPES_CONTEO[forma].max);
    },
  );

  it('el texto de cada línea nombra la función, ops y su ciclo', () => {
    for (const forma of FORMAS_CONTEO) {
      const t = TEXTO_CONTEO[forma];
      expect(t.cabecera).toBe(`int ${forma}(int n) {`);
      expect(t.contador).toBe('int ops = 0;');
      expect(t.cuerpo).toBe('ops++;');
      expect(t.retorno).toBe('return ops;');
      expect(t.externo).toMatch(/^for \(/u);
      expect(t.interno !== undefined).toBe(forma === 'cuadratica');
    }
  });
});

describe('contar-ciclos: atado a Conteo.cpp y main.cpp reales', () => {
  const lineas = (archivo: string) => leerArchivo(EJERCICIO_CONTEO, archivo).split('\n');
  const cpp = lineas('Conteo.cpp');
  const main = lineas('main.cpp');

  it.each(FORMAS_CONTEO)('%s: cada línea citada dice lo esperado', (forma) => {
    const l = LINEAS_CONTEO[forma];
    for (const [rol, texto] of Object.entries(TEXTO_CONTEO[forma])) {
      const n = l[rol as keyof LineasConteo];
      expect(typeof n, `${forma}.${rol}`).toBe('number');
      expect(cpp[Number(n) - 1]?.trim(), `${forma}.${rol}`).toBe(texto);
    }
    // La última línea que se muestra cierra la función y la llamada de main guarda lo que devuelve.
    expect(cpp[l.total - 1]).toBe('}');
    expect(main[l.llamadaMain - 1]?.trim()).toBe(`int ${l.variable} = ${forma}(n);`);
  });

  it('está registrado con sus tres formas, cada una con su tramo y su n, y la trampa', () => {
    const def = ESCENARIOS_MEMORIA['contar-ciclos'];
    expect(def.variantes.map((v) => v.id)).toEqual([...FORMAS_CONTEO, 'secuencia']);
    for (const v of VARIANTES.filter((x) => x.id !== 'secuencia')) {
      const forma = v.id as FormaConteo;
      expect(v.codigo).toEqual(codigoConteo(forma));
      expect(v.datos).toEqual(datosConteo(forma));
      const pasos = generarPasos(v.construir(v.datos?.porDefecto ?? []));
      expect(enMain(pasos, 'vueltas')).toBe(vueltasConteo(forma, v.datos?.porDefecto[0] ?? 0));
      // Cada paso cae dentro del tramo que se muestra.
      for (const p of pasos) {
        expect(p.linea).toBeGreaterThanOrEqual(LINEAS_CONTEO[forma].cabecera);
        expect(p.linea).toBeLessThanOrEqual(LINEAS_CONTEO[forma].total);
      }
    }
  });

  it('la trampa de dos ciclos seguidos suma 2n, no n · n, y no sale de su código', () => {
    const v = VARIANTES.find((x) => x.id === 'secuencia');
    expect(v?.codigo).toEqual({ tipo: 'trampa', lineas: CODIGO_SECUENCIA });
    expect(v?.datos).toBeUndefined();
    const pasos = generarPasos(v?.construir([]) ?? { lineas: 0, funcion: 'main', operaciones: [] });
    expect(enMain(pasos, 'vueltas')).toBe(2 * N_SECUENCIA);
    for (const p of pasos) {
      expect(p.linea).toBeGreaterThanOrEqual(1);
      expect(p.linea).toBeLessThanOrEqual(CODIGO_SECUENCIA.length);
    }
    // Las líneas que nombra el escenario dicen lo que el escenario hace en ellas.
    expect(CODIGO_SECUENCIA[3]).toContain('for (int i = 0; i < n; i++) {');
    expect(CODIGO_SECUENCIA[4]).toContain('ops++;');
    expect(CODIGO_SECUENCIA[6]).toContain('for (int j = 0; j < n; j++) {');
    expect(CODIGO_SECUENCIA[7]).toContain('ops++;');
    expect(CODIGO_SECUENCIA[9]).toContain('return ops;');
    expect(CODIGO_SECUENCIA[11]).toContain(`secuencia(${String(N_SECUENCIA)})`);
    const final = pasos.at(-2)?.mensaje ?? '';
    expect(final).toContain('2n, no n · n = 16');
  });

  it('rechaza «tus datos» fuera de rango desde el registro', () => {
    for (const v of VARIANTES.filter((x) => x.id !== 'secuencia')) {
      const max = v.datos?.max ?? 0;
      expect(() => v.construir([max + 1])).toThrow(ErrorEscenario);
      expect(() => v.construir([])).toThrow(ErrorEscenario);
    }
  });
});
