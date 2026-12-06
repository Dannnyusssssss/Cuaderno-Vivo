// Escenarios del simulador de memoria de la Unidad 1.2 (pila-recursion):
// factorial y potencia atados a FactorialPotencia.cpp y main.cpp reales (cada
// línea usada contiene lo esperado y el resultado es el del caso 1), la trampa
// sin caso base, la figura de la pila y «tus datos» con un rango por valor.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ErrorEscenario, generarPasos, type Paso } from '../src/engines/memoria.ts';
import {
  ESCENARIOS_MEMORIA,
  type DatosVariante,
  type Variante,
} from '../src/engines/escenarios/index.ts';
import { FIGURAS } from '../src/engines/escenarios/figuras.ts';
import {
  CODIGO_FACTORIAL,
  CODIGO_POTENCIA,
  CODIGO_SIN_CASO_BASE,
  DATOS_FACTORIAL,
  DATOS_POTENCIA,
  EJERCICIO_FACTORIAL_POTENCIA,
  LINEAS_FACTORIAL,
  LINEAS_POTENCIA,
  LLAMADAS_SIN_CASO_BASE,
  TEXTO_LINEAS_RECURSION,
  escenarioSinCasoBase,
  type LineasRecursion,
} from '../src/engines/escenarios/recursion.ts';
import { leerArchivo } from '../src/lib/ejercicios-cpp.ts';
import { validarPausas } from '../src/lib/pausas.ts';
import { comprobarDatosVariante, rotuloTusDatos, validarTusDatos } from '../src/lib/tus-datos.ts';
import { prepararTraza } from '../src/engines/trazas/index.ts';

const variante = (id: string): Variante => {
  const variantes: readonly Variante[] = ESCENARIOS_MEMORIA['pila-recursion'].variantes;
  const v = variantes.find((x) => x.id === id);
  if (v === undefined) throw new Error(`falta la variante ${id}`);
  return v;
};

const lineasDe = (archivo: string): string[] =>
  leerArchivo(EJERCICIO_FACTORIAL_POTENCIA, archivo).split('\n');

const valorDe = (paso: Paso | undefined, nombre: string): number | undefined => {
  const v = paso?.pila[0]?.variables.find((x) => x.nombre === nombre);
  return v?.forma === 'simple' && v.valor.tipo === 'entero' ? v.valor.n : undefined;
};

describe('pila-recursion: atado al ejercicio real', () => {
  it('cada línea citada contiene lo esperado en FactorialPotencia.cpp y main.cpp', () => {
    const cpp = lineasDe('FactorialPotencia.cpp');
    for (const [n, texto] of Object.entries(TEXTO_LINEAS_RECURSION.cpp)) {
      const linea = cpp[Number(n) - 1];
      if (texto === '}') expect(linea?.trim(), `línea ${n}`).toBe('}');
      else expect(linea, `línea ${n}`).toContain(texto);
    }
    const main = lineasDe('main.cpp');
    for (const [n, texto] of Object.entries(TEXTO_LINEAS_RECURSION.main)) {
      expect(main[Number(n) - 1], `main.cpp línea ${n}`).toContain(texto);
    }
  });

  it.each<[string, LineasRecursion, { desde: number; hasta: number }]>([
    ['factorial', LINEAS_FACTORIAL, CODIGO_FACTORIAL],
    ['potencia', LINEAS_POTENCIA, CODIGO_POTENCIA],
  ])('%s: el tramo es la función entera y cada paso cae en una línea comprobada', (id, l, c) => {
    expect(c.desde).toBe(l.cabecera);
    expect(c.hasta).toBe(l.total);
    const cpp = lineasDe('FactorialPotencia.cpp');
    expect(cpp[l.total - 1]?.trim()).toBe('}');
    const comprobadas = new Set(Object.keys(TEXTO_LINEAS_RECURSION.cpp).map(Number));
    const main = TEXTO_LINEAS_RECURSION.main as Readonly<Record<number, string>>;
    expect(main[l.llamadaMain]).toContain(`int ${l.variable} = `);
    const v = variante(id);
    const pasos = generarPasos(v.construir(v.datos?.porDefecto ?? []));
    for (const p of pasos) {
      expect(comprobadas.has(p.linea), `línea ${String(p.linea)}`).toBe(true);
      expect(p.linea).toBeGreaterThanOrEqual(c.desde);
      expect(p.linea).toBeLessThanOrEqual(c.hasta);
      for (const m of p.pila.slice(1)) {
        // Cada marco vuelve a la llamada de main o a la línea recursiva.
        expect([l.llamadaMain, l.recursivo]).toContain(m.retorno?.linea);
      }
    }
  });

  it('los datos por defecto son los del caso 1 y el resultado es lo que imprime', () => {
    const base = `cpp/${EJERCICIO_FACTORIAL_POTENCIA}/casos/1`;
    const entrada = readFileSync(`${base}.entrada.txt`, 'utf8').trim().split(/\s+/).map(Number);
    expect(entrada).toEqual([...DATOS_FACTORIAL.porDefecto, ...DATOS_POTENCIA.porDefecto]);
    const salida = readFileSync(`${base}.salida.txt`, 'utf8');
    const f = generarPasos(variante('factorial').construir(DATOS_FACTORIAL.porDefecto)).at(-1);
    const p = generarPasos(variante('potencia').construir(DATOS_POTENCIA.porDefecto)).at(-1);
    const [n] = DATOS_FACTORIAL.porDefecto;
    const [b, e] = DATOS_POTENCIA.porDefecto;
    expect(salida).toContain(`${String(n)}! = ${String(valorDe(f, 'r'))}`);
    expect(salida).toContain(`${String(b)} elevado a ${String(e)} = ${String(valorDe(p, 'p'))}`);
    expect(f?.pila).toHaveLength(1);
    expect(p?.pila).toHaveLength(1);
  });

  it('las pausas de factorial caen en líneas con paso', () => {
    const v = variante('factorial');
    const pasos = generarPasos(v.construir(DATOS_FACTORIAL.porDefecto));
    expect(() => {
      validarPausas(
        v.pausas,
        {
          desde: CODIGO_FACTORIAL.desde,
          hasta: CODIGO_FACTORIAL.hasta,
          lineasDePasos: pasos.map((x) => x.linea),
        },
        'pila-recursion',
      );
    }).not.toThrow();
    // Las dos líneas que se ejecutan con cualquier n (con 0 o 1 no hay vuelta por la 9).
    expect(v.pausas?.map((x) => x.linea)).toEqual([
      LINEAS_FACTORIAL.condicion,
      LINEAS_FACTORIAL.base,
    ]);
  });

  it('con datos fuera de rango, la variante lanza ErrorEscenario (la isla lo muestra)', () => {
    for (const malos of [[9], [-1], [Number.NaN], []]) {
      expect(() => variante('factorial').construir(malos), String(malos)).toThrow(ErrorEscenario);
    }
    for (const malos of [[6, 2], [2, 9], [2, -1], [2]]) {
      expect(() => variante('potencia').construir(malos), String(malos)).toThrow(ErrorEscenario);
    }
  });

  it('todos los datos válidos generan sus pasos sin avisos', () => {
    for (let n = 0; n <= 8; n++) {
      for (const p of generarPasos(variante('factorial').construir([n]))) {
        expect(p.avisos).toEqual([]);
      }
    }
    for (const [b, e] of [
      [-5, 8],
      [5, 8],
      [0, 0],
      [-1, 7],
    ]) {
      const fin = generarPasos(variante('potencia').construir([b ?? 0, e ?? 0])).at(-1);
      expect(valorDe(fin, 'p')).toBe((b ?? 0) ** (e ?? 0));
    }
  });
});

describe('pila-recursion: ¿y si olvido el caso base?', () => {
  const pasos = generarPasos(escenarioSinCasoBase());

  it('la pila solo crece: ningún marco vuelve y n pasa de 3 a negativos', () => {
    const alto = pasos.map((p) => p.pila.length);
    for (let i = 1; i < alto.length; i++) {
      expect(alto[i] ?? 0).toBeGreaterThanOrEqual(alto[i - 1] ?? 0);
    }
    const fin = pasos.at(-1);
    expect(fin?.pila).toHaveLength(LLAMADAS_SIN_CASO_BASE + 1);
    expect(fin?.pila.at(-1)?.etiqueta).toBe(`factorial(${String(3 - LLAMADAS_SIN_CASO_BASE + 1)})`);
    expect(pasos.every((p) => p.pila.every((m) => m.devuelve === undefined))).toBe(true);
    expect(fin?.mensaje).toMatch(/desbordamiento de pila/);
  });

  it('cada paso cae en el código de la trampa', () => {
    for (const p of pasos) {
      expect(p.linea).toBeGreaterThanOrEqual(1);
      expect(p.linea).toBeLessThanOrEqual(CODIGO_SIN_CASO_BASE.length);
    }
    expect(CODIGO_SIN_CASO_BASE[2]).toContain('return n * factorial(n - 1);');
  });

  it('las líneas que usa son exactamente la cabecera, el return y la llamada de main', () => {
    expect(CODIGO_SIN_CASO_BASE[1]).toBe('int factorial(int n) {');
    expect(CODIGO_SIN_CASO_BASE[4]).toContain('int r = factorial(3);');
    expect(new Set(pasos.map((p) => p.linea))).toEqual(new Set([2, 3, 5]));
    const fin = pasos.at(-1);
    expect(fin?.pila[1]?.retorno?.linea).toBe(5);
    expect(fin?.pila.slice(2).every((m) => m.retorno?.linea === 3)).toBe(true);
  });
});

describe('figura y traza de la pila', () => {
  it('la figura pila-factorial tiene main y tres marcos de factorial, sin avisos', () => {
    const fin = generarPasos(FIGURAS['pila-factorial']).at(-1);
    expect(fin?.pila.map((m) => m.etiqueta ?? m.funcion)).toEqual([
      'main',
      'factorial(3)',
      'factorial(2)',
      'factorial(1)',
    ]);
    expect(fin?.avisos).toEqual([]);
    // Vuelven a la llamada de main y a la línea recursiva del archivo real.
    expect(fin?.pila.slice(1).map((m) => m.retorno?.linea)).toEqual([
      LINEAS_FACTORIAL.llamadaMain,
      LINEAS_FACTORIAL.recursivo,
      LINEAS_FACTORIAL.recursivo,
    ]);
  });

  it('la traza de factorial(4) calcula sus respuestas con el motor', () => {
    const t = prepararTraza('factorial-pila');
    expect(t.preguntas.map((p) => p.esperada)).toEqual(['2', '2', '24']);
  });
});

describe('«tus datos» con un rango por valor', () => {
  it('rótulo con los límites visibles', () => {
    expect(rotuloTusDatos(DATOS_FACTORIAL)).toBe('Tus datos: n de 0 a 8');
    expect(rotuloTusDatos(DATOS_POTENCIA)).toBe('Tus datos: base de -5 a 5 y exponente de 0 a 8');
    expect(rotuloTusDatos({ cantidad: 3, min: 1, max: 9, porDefecto: [1, 2, 3] })).toBe(
      'Tus datos: 3 enteros de 1 a 9',
    );
    expect(rotuloTusDatos({ cantidad: 1, min: 1, max: 9, porDefecto: [1] })).toBe(
      'Tus datos: un entero de 1 a 9',
    );
  });

  it('valida cada valor con su propio rango', () => {
    expect(validarTusDatos('2, 5', DATOS_POTENCIA)).toEqual({ ok: true, valor: [2, 5] });
    expect(validarTusDatos(' -5 8 ', DATOS_POTENCIA)).toEqual({ ok: true, valor: [-5, 8] });
    const exponente = validarTusDatos('2, 9', DATOS_POTENCIA);
    expect(exponente.ok ? '' : exponente.error).toBe('exponente va de 0 a 8; escribiste 9.');
    const base = validarTusDatos('6 2', DATOS_POTENCIA);
    expect(base.ok ? '' : base.error).toBe('base va de -5 a 5; escribiste 6.');
    expect(validarTusDatos('2, -1', DATOS_POTENCIA).ok).toBe(false);
    expect(validarTusDatos('2', DATOS_POTENCIA).ok).toBe(false);
    expect(validarTusDatos('2 3 4', DATOS_POTENCIA).ok).toBe(false);
    expect(validarTusDatos('9', DATOS_FACTORIAL).ok).toBe(false);
    expect(validarTusDatos('-1', DATOS_FACTORIAL).ok).toBe(false);
    expect(validarTusDatos('<img src=x>', DATOS_FACTORIAL).ok).toBe(false);
    expect(validarTusDatos('1'.repeat(300), DATOS_FACTORIAL).ok).toBe(false);
    expect(validarTusDatos(undefined, DATOS_FACTORIAL).ok).toBe(false);
  });

  it.each<[string, DatosVariante, string]>([
    ['0', DATOS_FACTORIAL, ''],
    ['8', DATOS_FACTORIAL, ''],
    ['9', DATOS_FACTORIAL, 'n va de 0 a 8; escribiste 9.'],
    ['-1', DATOS_FACTORIAL, 'Sin signo menos: n de 0 a 8.'],
    ['1234567', DATOS_FACTORIAL, '«1234567» no es un número entero válido.'],
    ['1 2', DATOS_FACTORIAL, 'Son demasiados números: el máximo es 1.'],
    ['', DATOS_FACTORIAL, 'Escribe al menos un número.'],
    ['1'.repeat(201), DATOS_FACTORIAL, 'El texto es demasiado largo: escribe un solo número.'],
    ['-5 0', DATOS_POTENCIA, ''],
    ['5 8', DATOS_POTENCIA, ''],
    ['-6 2', DATOS_POTENCIA, 'base va de -5 a 5; escribiste -6.'],
    ['5 9', DATOS_POTENCIA, 'exponente va de 0 a 8; escribiste 9.'],
    ['2 -1', DATOS_POTENCIA, 'exponente va de 0 a 8; escribiste -1.'],
    ['+5 2', DATOS_POTENCIA, 'Solo se aceptan números enteros separados por comas o espacios.'],
    ['2;3', DATOS_POTENCIA, 'Solo se aceptan números enteros separados por comas o espacios.'],
    ['2.5 3', DATOS_POTENCIA, 'Solo se aceptan números enteros separados por comas o espacios.'],
    ['2 1234567', DATOS_POTENCIA, '«1234567» no es un número entero válido.'],
    ['2', DATOS_POTENCIA, 'Escribe al menos 2 números.'],
  ])('«%s» → «%s»', (texto, datos, esperado) => {
    const r = validarTusDatos(texto, datos);
    expect(r.ok ? '' : r.error).toBe(esperado);
  });

  it('las definiciones incoherentes detienen el build', () => {
    const malo = (d: DatosVariante) => () => {
      comprobarDatosVariante(d, 'prueba');
    };
    expect(malo(DATOS_POTENCIA)).not.toThrow();
    expect(malo({ ...DATOS_POTENCIA, porValor: [{ nombre: 'base', min: -5, max: 5 }] })).toThrow(
      /rango de menos/,
    );
    expect(
      malo({
        ...DATOS_POTENCIA,
        porValor: [
          { nombre: 'base', min: -9, max: 5 },
          { nombre: 'exponente', min: 0, max: 8 },
        ],
      }),
    ).toThrow(/fuera del rango general/);
    expect(malo({ ...DATOS_POTENCIA, porDefecto: [2, 9] })).toThrow(/por defecto/);
    expect(malo({ cantidad: 2, min: 1, max: 9, porDefecto: [1, 10] })).toThrow(/por defecto/);
    expect(malo({ cantidad: 1, min: 5, max: 1, porDefecto: [3] })).toThrow(/rango general/);
    expect(
      malo({
        ...DATOS_FACTORIAL,
        porValor: [{ nombre: '<b>', min: 0, max: 8 }],
      }),
    ).toThrow(/nombre inválido/);
    // Todas las variantes publicadas son coherentes.
    for (const [id, def] of Object.entries(ESCENARIOS_MEMORIA)) {
      for (const v of def.variantes) {
        if ('datos' in v) expect(malo(v.datos), `${id}/${v.id}`).not.toThrow();
      }
    }
  });
});
