// Explorador de distribuciones: entradas, probabilidades (valores conocidos y
// propiedades), textos, gráfico y errores. La comparación con R está en check:r.
import { describe, expect, it } from 'vitest';
import {
  BARRAS_MAXIMAS,
  CATALOGO,
  DISTRIBUCIONES,
  ErrorDeCampo,
  parametrosValidos,
  puntosDeGrafico,
} from '../../src/lib/estadistica/distribuciones.ts';
import {
  EVENTOS,
  calcular,
  codigoExplorador,
  descripcionExplorador,
  leerNumero,
  planExplorador,
  textoMedida,
  textoProbabilidad,
  textosDeMarcas,
  textosExplorador,
  type Consulta,
} from '../../src/lib/estadistica/explorador.ts';
import type { NodoSvg } from '../../src/lib/estadistica/nodo-svg.ts';

const ejemplo = (d: (typeof DISTRIBUCIONES)[number], evento: Consulta['evento']): Consulta => ({
  distribucion: d,
  parametros: CATALOGO[d].parametros.map((p) => p.inicial),
  evento,
  a: CATALOGO[d].a,
  b: CATALOGO[d].b,
});

const aplanar = (n: NodoSvg): NodoSvg[] => [n, ...(n.hijos ?? []).flatMap(aplanar)];

describe('leerNumero', () => {
  it('acepta coma o punto y signos', () => {
    expect(leerNumero(' 0,25 ')).toBe(0.25);
    expect(leerNumero('0.25')).toBe(0.25);
    expect(leerNumero('−3')).toBe(-3);
  });
  it.each(['', ' ', '1e5', '0x10', 'Infinity', 'NaN', '1,2,3', '1 2', '5/2', '9'.repeat(50)])(
    'rechaza «%s»',
    (texto) => {
      expect(leerNumero(texto)).toBeNull();
    },
  );
  it('rechaza lo que no es texto', () => {
    expect(leerNumero(5)).toBeNull();
    expect(leerNumero(null)).toBeNull();
  });
});

describe('calcular', () => {
  it('da los valores conocidos', () => {
    const p = (c: Consulta) => calcular(c).probabilidad;
    expect(
      p({ distribucion: 'binomial', parametros: [4, 0.5], evento: 'igual', a: 2, b: 0 }),
    ).toBeCloseTo(0.375, 12);
    expect(
      p({ distribucion: 'geometrica', parametros: [0.25], evento: 'menor', a: 0, b: 1 }),
    ).toBeCloseTo(0.4375, 12);
    expect(
      p({ distribucion: 'hipergeometrica', parametros: [10, 4, 2], evento: 'igual', a: 0, b: 0 }),
    ).toBeCloseTo(1 / 3, 12);
    expect(
      p({ distribucion: 'poisson', parametros: [2], evento: 'mayor', a: 1, b: 0 }),
    ).toBeCloseTo(1 - Math.exp(-2), 12);
    expect(
      p({ distribucion: 'uniforme', parametros: [0, 12], evento: 'entre', a: 3, b: 9 }),
    ).toBeCloseTo(0.5, 12);
    expect(
      p({ distribucion: 'normal', parametros: [0, 1], evento: 'menor', a: 0, b: 1.96 }),
    ).toBeCloseTo(0.9750021, 6);
    expect(
      p({ distribucion: 'exponencial', parametros: [0.1], evento: 'mayor', a: 10, b: 0 }),
    ).toBeCloseTo(Math.exp(-1), 12);
  });

  it.each(DISTRIBUCIONES)('%s: P(X ≤ b) y P(X ≥ siguiente) suman 1', (d) => {
    const menor = ejemplo(d, 'menor');
    const paso = CATALOGO[d].tipo === 'discreta' ? 1 : 0;
    const abajo = calcular({ ...menor, a: 0 }).probabilidad;
    const arriba = calcular({ ...menor, evento: 'mayor', a: menor.b + paso }).probabilidad;
    expect(abajo + arriba).toBeCloseTo(1, 12);
  });

  it('en una discreta incluye P(X = a); en una continua el punto vale 0', () => {
    const c = calcular(ejemplo('binomial', 'mayor'));
    expect(c.expresionR).toBe('1 - pbinom(1, 8, 0.35)');
    expect(calcular({ ...ejemplo('poisson', 'mayor'), a: 0 }).probabilidad).toBe(1);
    const punto = calcular(ejemplo('normal', 'igual'));
    expect(punto.probabilidad).toBe(0);
    expect(codigoExplorador(punto)).toMatch(/^#.*\n0$/);
  });

  it('rechaza parámetros y extremos fuera de la lista blanca', () => {
    const base = ejemplo('binomial', 'entre');
    expect(() => calcular({ ...base, parametros: [8, 1.5] })).toThrow(RangeError);
    expect(() => calcular({ ...base, parametros: [2.5, 0.5] })).toThrow(RangeError);
    expect(() => calcular({ ...base, parametros: [8] })).toThrow(RangeError);
    expect(() => calcular({ ...base, parametros: [Number.NaN, 0.5] })).toThrow(RangeError);
    expect(() => calcular({ ...base, a: 1.5 })).toThrow(/entero/);
    expect(() => calcular({ ...base, a: 5, b: 2 })).toThrow(/mayor/);
    expect(() => calcular({ ...ejemplo('normal', 'menor'), b: 1e9 })).toThrow(RangeError);
    expect(() =>
      calcular({ ...ejemplo('hipergeometrica', 'igual'), parametros: [10, 12, 3] }),
    ).toThrow(/N/);
    expect(() => calcular({ ...ejemplo('uniforme', 'menor'), parametros: [5, 5] })).toThrow(
      RangeError,
    );
  });
});

describe('textos y gráfico', () => {
  it('no muestra 0 ni 1 cuando la probabilidad no lo es', () => {
    expect(textoProbabilidad(0.00001)).toBe('menor que 0,0001');
    expect(textoProbabilidad(0.999999)).toBe('mayor que 0,9999');
    expect(textoProbabilidad(0)).toBe('0');
    expect(textoProbabilidad(1)).toBe('1');
    const cola = calcular({ ...ejemplo('normal', 'mayor'), a: 600 });
    expect(textosExplorador(cola)['probabilidad']).toBe('P(X ≥ 600): menor que 0,0001');
  });

  it.each(DISTRIBUCIONES)('%s: todos los eventos se dibujan con números finitos', (d) => {
    for (const evento of EVENTOS) {
      const c = calcular(ejemplo(d, evento));
      const nodos = aplanar(planExplorador(c));
      const atributos = nodos.flatMap((n) => Object.values(n.atributos).map(String));
      expect(atributos.some((v) => /NaN|Infinity|undefined/.test(v))).toBe(false);
      expect(descripcionExplorador(c)).toContain('Resaltado: P(');
    }
  });

  it('resalta solo las barras del evento', () => {
    const nodos = aplanar(planExplorador(calcular(ejemplo('binomial', 'entre'))));
    const deClase = (clase: string) => nodos.filter((n) => n.atributos.class === clase);
    expect(deClase('grafico-vivo__caja')).toHaveLength(3);
    expect(deClase('grafico-vivo__hueco')).toHaveLength(6);
  });

  it('las barras de una discreta suman casi 1 y no pasan del tope', () => {
    for (const [d, p] of [
      ['binomial', [100, 0.5]],
      ['geometrica', [0.05]],
      ['geometrica', [0.25]],
      ['hipergeometrica', [1000, 500, 60]],
      ['poisson', [50]],
      ['hipergeometrica', [20, 6, 5]],
      ['poisson', [2]],
    ] as const) {
      const { x, y } = puntosDeGrafico(d, parametrosValidos(d, p));
      expect(x.length).toBeLessThanOrEqual(BARRAS_MAXIMAS);
      expect(y.reduce((s, v) => s + v, 0)).toBeGreaterThan(0.99);
    }
  });
});

// Cada distribución con sus parámetros en los topes que admite el explorador.
const EN_LOS_TOPES: readonly [(typeof DISTRIBUCIONES)[number], number[]][] = [
  ['binomial', [1, 0.01]],
  ['binomial', [100, 0.99]],
  ['geometrica', [0.05]],
  ['geometrica', [0.99]],
  ['hipergeometrica', [2, 0, 1]],
  ['hipergeometrica', [1000, 1000, 60]],
  ['poisson', [0.1]],
  ['poisson', [50]],
  ['uniforme', [1, 1.001]],
  ['uniforme', [99999.999, 100000]],
  ['uniforme', [-100000, 100000]],
  ['normal', [0, 0.001]],
  ['normal', [100000, 0.001]],
  ['normal', [0, 100000]],
  ['exponencial', [0.001]],
  ['exponencial', [1000]],
];

describe('en los topes', () => {
  it.each(EN_LOS_TOPES)('%s(%j): textos y ejes con sentido', (distribucion, parametros) => {
    const { a, b } = CATALOGO[distribucion];
    for (const evento of EVENTOS) {
      for (const [desde, hasta] of [
        [a, b],
        [0, 0],
        [0, 1000],
        [1000, 1000],
      ] as const) {
        const c = calcular({ distribucion, parametros, evento, a: desde, b: hasta });
        const textos = textosExplorador(c);
        // Una medida que no es 0 no se muestra como 0.
        for (const [clave, valor] of [
          ['media', c.media],
          ['varianza', c.varianza],
          ['desviacion', c.desviacion],
        ] as const) {
          expect(textos[clave] === '0', clave).toBe(valor === 0);
          expect(textos[clave]).toMatch(/^−?\d+(,\d+)?$/);
        }
        const nodos = aplanar(planExplorador(c));
        expect(nodos.some((n) => /NaN|Infinity/.test(JSON.stringify(n.atributos)))).toBe(false);
        for (const [eje, ancla] of [
          ['x', 'middle'],
          ['y', 'end'],
        ] as const) {
          const marcas = nodos
            .filter((n) => n.etiqueta === 'text' && n.atributos['text-anchor'] === ancla)
            .map((n) => n.texto);
          // Si X solo puede tomar un valor, el eje x lleva una sola marca.
          const [primero, ultimo] = CATALOGO[distribucion].soporte(parametros);
          const minimo = eje === 'x' && primero === ultimo ? 1 : 2;
          expect(marcas.length, `eje ${eje}`).toBeGreaterThanOrEqual(minimo);
          expect(new Set(marcas).size, `eje ${eje}: ${marcas.join(' | ')}`).toBe(marcas.length);
          // Los rótulos del eje y caben a la izquierda del dibujo.
          if (eje === 'y') expect(Math.max(...marcas.map((m) => m?.length ?? 0))).toBeLessThan(8);
        }
        // Los del eje x no se salen del lienzo ni se pisan (8,5 por cifra).
        const cajas = nodos
          .filter((n) => n.etiqueta === 'text' && n.atributos['text-anchor'] === 'middle')
          .map((n) => {
            const mitad = ((n.texto?.length ?? 0) * 8.5) / 2;
            const centro = Number(n.atributos.x);
            return [centro - mitad, centro + mitad] as const;
          });
        cajas.forEach(([izquierda, derecha], i) => {
          expect(izquierda).toBeGreaterThanOrEqual(-0.1);
          expect(derecha).toBeLessThanOrEqual(360.1);
          if (i > 0) expect(izquierda).toBeGreaterThan(cajas[i - 1]?.[1] ?? 0);
        });
        expect(descripcionExplorador(c)).not.toMatch(/de (\S+) a \1\. /);
      }
    }
  });

  it('solo dice 0 o 1 cuando el evento es imposible o seguro', () => {
    const texto = (consulta: Consulta) => textosExplorador(calcular(consulta))['probabilidad'];
    const normal = { distribucion: 'normal', parametros: [500, 8] } as const;
    expect(texto({ ...normal, evento: 'entre', a: 600, b: 700 })).toMatch(/menor que 0,0001$/);
    expect(texto({ ...normal, evento: 'menor', a: 0, b: 900 })).toMatch(/mayor que 0,9999$/);
    expect(texto({ ...normal, evento: 'entre', a: 500, b: 500 })).toMatch(/= 0 /);
    const binomial = { distribucion: 'binomial', parametros: [8, 0.35] } as const;
    expect(texto({ ...binomial, evento: 'mayor', a: 0, b: 0 })).toMatch(/= 1 /);
    expect(texto({ ...binomial, evento: 'mayor', a: 9, b: 0 })).toMatch(/= 0 /);
    const uniforme = { distribucion: 'uniforme', parametros: [0, 12] } as const;
    expect(texto({ ...uniforme, evento: 'menor', a: 0, b: 12 })).toMatch(/= 1 /);
    expect(texto({ ...uniforme, evento: 'mayor', a: 12, b: 0 })).toMatch(/= 0 /);
  });

  it('una cola pequeña no se pierde al restar', () => {
    const { probabilidad } = calcular({
      distribucion: 'exponencial',
      parametros: [1],
      evento: 'entre',
      a: 40,
      b: 50,
    });
    expect(probabilidad / (Math.exp(-40) - Math.exp(-50))).toBeCloseTo(1, 9);
  });

  it('el error dice qué campo corregir', () => {
    const campoDe = (consulta: Consulta): string | undefined => {
      try {
        calcular(consulta);
      } catch (e: unknown) {
        if (e instanceof ErrorDeCampo) return e.campo;
      }
      return undefined;
    };
    const base = ejemplo('binomial', 'entre');
    expect(campoDe({ ...base, parametros: [8, 2] })).toBe('p');
    expect(campoDe({ ...base, a: 5, b: 2 })).toBe('a');
    expect(campoDe({ ...base, b: 2.5 })).toBe('b');
    const hiper = ejemplo('hipergeometrica', 'igual');
    expect(campoDe({ ...hiper, parametros: [10, 12, 3] })).toBe('exitos');
    expect(campoDe({ ...hiper, parametros: [10, 4, 11] })).toBe('muestra');
    expect(campoDe({ ...ejemplo('uniforme', 'menor'), parametros: [5, 5] })).toBe('max');
  });

  it('escribe las medidas y las marcas pequeñas sin perderlas', () => {
    expect(textoMedida(2.8)).toBe('2,8');
    expect(textoMedida(0)).toBe('0');
    expect(textoMedida(1e-6)).toBe('0,000001');
    expect(textoMedida(-1234.56789)).toBe('−1234,5679');
    expect(textosDeMarcas([0, 0.1, 0.2])).toEqual(['0', '0,1', '0,2']);
    expect(textosDeMarcas([0, 0.000002, 0.000004])).toEqual(['0', '2·10⁻⁶', '4·10⁻⁶']);
  });
});
