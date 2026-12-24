// Motor del cambio de monedas (3.1): los cuatro métodos contra la fuerza bruta,
// las cuentas de llamadas, el árbol en sus tres formas (pasos, estados, mensajes y
// dibujo) y los topes ante entradas hostiles.

import { describe, expect, it } from 'vitest';
import {
  CONJUNTOS_CAMBIO,
  FORMAS_CAMBIO,
  MEDIDAS_CAMBIO,
  TOPE_LLAMADAS_CAMBIO,
  arbolDeCambio,
  conjuntoDeCambio,
  descripcionDelCambio,
  esFormaCambio,
  estadoDelCambio,
  lineasDelNodo,
  pinturaDelCambio,
  type ArbolCambio,
  type FormaCambio,
  type Pieza,
} from '../src/engines/arbol-cambio.ts';
import {
  ErrorCambio,
  TOPES_CAMBIO,
  cuentasDeCambio,
  pagoMinimo,
  tablaDeCambio,
  vorazDeCambio,
} from '../src/engines/cambio-monedas.ts';

/** c(m) probando todas las cantidades de cada moneda, sin tabla ni recursión de llamadas. */
function fuerzaBruta(monedas: readonly number[], m: number): number {
  const [moneda, ...resto] = monedas;
  if (m === 0) return 0;
  if (moneda === undefined) return Number.POSITIVE_INFINITY;
  let menor = Number.POSITIVE_INFINITY;
  for (let k = 0; k * moneda <= m; k++) {
    menor = Math.min(menor, k + fuerzaBruta(resto, m - k * moneda));
  }
  return menor;
}
const suma = (l: readonly number[]) => l.reduce((a, b) => a + b, 0);

const CONJUNTOS = [[1, 3, 4], [1, 2, 5], [1, 5, 10, 25], [1, 7, 10], [1]];
const FORMAS = Object.keys(FORMAS_CAMBIO) as FormaCambio[];
const ARBOLES = CONJUNTOS_CAMBIO.flatMap((k) =>
  Array.from({ length: k.montoMax }, (_, i) => i + 1).flatMap((m) =>
    FORMAS.map((forma): [FormaCambio, string, number] => [forma, k.id, m]),
  ),
);
const HOSTILES = [-1, 1.5, Number.NaN, Infinity, '3', null, undefined, {}, [3], 1e9, 3n, true];

describe('los métodos', () => {
  it.each(CONJUNTOS)(
    'con %j %j %j %j: la tabla y el pago mínimo son los de la fuerza bruta',
    (...x) => {
      const monedas = x.filter((c) => typeof c === 'number');
      const dp = tablaDeCambio(monedas, 40);
      expect(dp).toHaveLength(41);
      dp.forEach((v, m) => {
        expect(v, `c(${String(m)})`).toBe(fuerzaBruta(monedas, m));
        const pago = pagoMinimo(monedas, m);
        expect(pago).toHaveLength(v);
        expect(suma(pago)).toBe(m);
        expect(pago.every((c) => monedas.includes(c))).toBe(true);
        expect(pago).toEqual([...pago].sort((a, b) => b - a));
      });
    },
  );

  it('el voraz siempre paga justo, toma la mayor que cabe y nunca gana a la tabla', () => {
    for (const monedas of CONJUNTOS) {
      const dp = tablaDeCambio(monedas, TOPES_CAMBIO.monto);
      for (let m = 0; m <= TOPES_CAMBIO.monto; m++) {
        const tomadas = vorazDeCambio(monedas, m);
        expect(suma(tomadas)).toBe(m);
        expect(tomadas.length).toBeGreaterThanOrEqual(dp[m] ?? Infinity);
        let queda = m;
        for (const t of tomadas) {
          expect(t).toBe(Math.max(...monedas.filter((c) => c <= queda)));
          queda -= t;
        }
      }
    }
  });

  it('las cifras de la teoría', () => {
    expect(tablaDeCambio([1, 3, 4], 6)).toEqual([0, 1, 2, 1, 1, 2, 2]);
    expect(vorazDeCambio([1, 3, 4], 6)).toEqual([4, 1, 1]);
    expect(pagoMinimo([1, 3, 4], 6)).toEqual([3, 3]);
    expect(vorazDeCambio([1, 5, 10, 25], 41)).toEqual([25, 10, 5, 1]);
    expect(cuentasDeCambio([1, 3, 4], 6)).toEqual({ todas: 24, tabla: 14, sinPoda: 15, poda: 8 });
    expect(cuentasDeCambio([1, 2, 5], 5)).toEqual({ todas: 21, tabla: 11, sinPoda: 13, poda: 4 });
    expect([10, 20, 30].map((m) => cuentasDeCambio([1, 3, 4], m).todas)).toEqual([
      168, 20_736, 2_550_408,
    ]);
  });

  it('con 1, 5, 10 y 25 el voraz da lo mínimo en todo el rango', () => {
    const dp = tablaDeCambio([1, 5, 10, 25], 99);
    expect(dp.every((v, m) => vorazDeCambio([1, 5, 10, 25], m).length === v)).toBe(true);
  });

  it('las cuentas no superan los enteros exactos con ningún conjunto ni monto permitidos', () => {
    const { todas } = cuentasDeCambio([1, 2, 3, 4], TOPES_CAMBIO.montoConteo);
    expect(Number.isSafeInteger(todas)).toBe(true);
    expect(cuentasDeCambio([1, 3, 4], 0)).toEqual({ todas: 1, tabla: 1, sinPoda: 1, poda: 1 });
  });

  it('no cambia la lista que recibe', () => {
    const monedas = [1, 3, 4];
    vorazDeCambio(monedas, 6);
    pagoMinimo(monedas, 6);
    cuentasDeCambio(monedas, 6);
    expect(monedas).toEqual([1, 3, 4]);
  });

  const metodos = [vorazDeCambio, tablaDeCambio, pagoMinimo, cuentasDeCambio];
  it.each(HOSTILES)('rechaza el monto %s', (m) => {
    for (const f of metodos) expect(() => f([1, 3, 4], m)).toThrow(ErrorCambio);
  });
  it('los topes del monto son exactos', () => {
    expect(vorazDeCambio([1], 99)).toHaveLength(99);
    for (const f of [vorazDeCambio, tablaDeCambio, pagoMinimo]) {
      expect(() => f([1, 3, 4], 100)).toThrow(ErrorCambio);
    }
    expect(() => cuentasDeCambio([1, 3, 4], 31)).toThrow(ErrorCambio);
  });
  it.each([
    [[]],
    [[3, 4]],
    [[1, 4, 3]],
    [[1, 3, 3]],
    [[1, 0]],
    [[1, -3]],
    [[1, 100]],
    [[1, 2.5]],
    [[1, '3']],
    [[1, 2, 3, 4, 5]],
    ['1,3,4'],
    [null],
    [undefined],
    [{ length: 3 }],
  ])('rechaza el conjunto %j', (monedas) => {
    for (const f of metodos) expect(() => f(monedas, 6)).toThrow(ErrorCambio);
  });
});

describe('arbolDeCambio', () => {
  it.each(ARBOLES)('%s, %s, c(%i): bien formado y con las cuentas del método', (forma, id, m) => {
    const a = arbolDeCambio(forma, id, m);
    const { monedas } = a.conjunto;
    const dp = tablaDeCambio(monedas, m);
    expect(a.nodos).toHaveLength(cuentasDeCambio(monedas, m)[forma]);
    expect(a.nodos.length).toBeLessThanOrEqual(TOPE_LLAMADAS_CAMBIO);
    expect(a.eventos).toHaveLength(2 * a.nodos.length);
    expect(a.nodos.map((n) => n.id)).toEqual(a.nodos.map((_, i) => i));
    const pos = (tipo: 'llamar' | 'volver', nodo: number) =>
      a.eventos.findIndex((e) => e.tipo === tipo && e.id === nodo);
    for (const n of a.nodos) {
      expect(n.valor).toBe(dp[n.m]);
      expect(n.profundidad).toBe(n.usadas);
      const hijos = n.hijos.map((h) => a.nodos[h]);
      for (const h of hijos) {
        expect(h?.padre).toBe(n.id);
        expect(h?.usadas).toBe(n.usadas + 1);
        expect(monedas).toContain(n.m - (h?.m ?? 0));
        expect(pos('llamar', n.id)).toBeLessThan(pos('llamar', h?.id ?? -1));
        expect(pos('volver', h?.id ?? -1)).toBeLessThan(pos('volver', n.id));
      }
      // Quien prueba monedas devuelve el menor de sus hijos más uno.
      if (forma !== 'poda' && hijos.length > 0) {
        expect(n.valor).toBe(1 + Math.min(...hijos.map((h) => h?.valor ?? Infinity)));
        expect(hijos).toHaveLength(monedas.filter((c) => c <= n.m).length);
      }
      if (n.clase !== 'normal') expect(n.hijos).toEqual([]);
    }
  });

  it('con tabla: cada monto se calcula una vez y c(0) es caso base, no «de la tabla»', () => {
    const a = arbolDeCambio('tabla', '1-3-4', 6);
    const calculados = a.nodos.filter((n) => n.clase === 'normal' && n.m > 0).map((n) => n.m);
    expect([...calculados].sort()).toEqual([1, 2, 3, 4, 5, 6]);
    expect(a.nodos.filter((n) => n.clase === 'tabla')).toHaveLength(5);
    expect(a.nodos.filter((n) => n.m === 0).every((n) => n.clase === 'normal')).toBe(true);
  });

  it.each(ARBOLES.filter(([forma]) => forma === 'poda'))(
    '%s, %s, c(%i): cada solución mejora la anterior y solo se poda lo que no puede mejorar',
    (forma, id, m) => {
      const a = arbolDeCambio(forma, id, m);
      let mejor: number | null = null;
      for (const n of a.nodos) {
        expect(n.mejor).toBe(mejor);
        const noMejora: boolean = mejor !== null && n.usadas + 1 >= mejor;
        if (n.m > 0) expect(n.clase).toBe(noMejora ? 'podada' : 'normal');
        else {
          expect(n.clase).toBe('solucion');
          if (mejor !== null) expect(n.usadas).toBeLessThan(mejor);
          mejor = n.usadas;
        }
      }
      expect(mejor).toBe(tablaDeCambio(a.conjunto.monedas, m)[m]);
      // Sin repetir combinaciones: en un camino, ninguna moneda es mayor que la anterior.
      for (const n of a.nodos) {
        const madre = a.nodos[n.padre ?? -1];
        const abuela = a.nodos[madre?.padre ?? -1];
        if (madre === undefined || abuela === undefined) continue;
        expect(madre.m - n.m).toBeLessThanOrEqual(abuela.m - madre.m);
      }
      // De la moneda mayor a la menor: la primera solución es la del voraz.
      const primera = a.nodos.find((n) => n.clase === 'solucion');
      expect(primera?.usadas).toBe(vorazDeCambio(a.conjunto.monedas, m).length);
    },
  );

  it.each([...HOSTILES, 0, 7])('rechaza el monto %s', (m) => {
    expect(() => arbolDeCambio('todas', '1-3-4', m)).toThrow(ErrorCambio);
  });
  it('rechaza el monto 6 con 1, 2 y 5 (37 llamadas) y todo lo que no está en la lista', () => {
    expect(() => arbolDeCambio('todas', '1-2-5', 6)).toThrow(ErrorCambio);
    for (const x of ['__proto__', 'toString', 'constructor', '', null, undefined, 1, ['todas']]) {
      expect(esFormaCambio(x)).toBe(false);
      expect(conjuntoDeCambio(x)).toBeUndefined();
      expect(() => arbolDeCambio(x, '1-3-4', 6)).toThrow(ErrorCambio);
      expect(() => arbolDeCambio('todas', x, 6)).toThrow(ErrorCambio);
    }
  });
});

describe('estadoDelCambio', () => {
  const en = (a: ArbolCambio, tipo: 'llamar' | 'volver', id: number) =>
    estadoDelCambio(a, a.eventos.findIndex((e) => e.tipo === tipo && e.id === id) + 1);

  it('al empezar y al terminar, en las tres formas', () => {
    for (const forma of FORMAS) {
      const a = arbolDeCambio(forma, '1-3-4', 6);
      const inicio = estadoDelCambio(a, 0);
      expect(inicio.estados.every((e) => e === 'pendiente')).toBe(true);
      expect(inicio.pila).toBe('nada todavía.');
      expect(inicio.mensaje).toContain('llamar a c(6)');
      const fin = estadoDelCambio(a, a.eventos.length);
      expect(fin.pila).toBe('nada: ya terminó.');
      expect(fin.mensaje).toBe(
        `c(6) termina: lo mínimo son 2 monedas. Hicieron falta ${String(a.nodos.length)} llamadas.`,
      );
    }
  });

  it('las cuentas del final, por forma', () => {
    const cuenta = (forma: FormaCambio) => {
      const a = arbolDeCambio(forma, '1-3-4', 6);
      return estadoDelCambio(a, a.eventos.length).cuenta;
    };
    expect(cuenta('todas')).toBe('Paso 48 de 48 · 24 llamadas de 24 · 17 repetidas');
    expect(cuenta('tabla')).toBe('Paso 28 de 28 · 14 llamadas de 14 · 5 de la tabla');
    expect(cuenta('poda')).toBe('Paso 16 de 16 · 8 llamadas de 8 · 2 podadas · mejor: 2 monedas');
  });

  it('singular y plural: una llamada, una repetida, una moneda', () => {
    const a = arbolDeCambio('todas', '1-3-4', 1);
    expect(estadoDelCambio(a, 1).cuenta).toContain('1 llamada de 2');
    expect(estadoDelCambio(a, 4).mensaje).toContain('lo mínimo es 1 moneda.');
    const p = arbolDeCambio('poda', '1-3-4', 1);
    expect(estadoDelCambio(p, 1).cuenta).toContain('mejor: ninguna todavía');
    expect(estadoDelCambio(p, 1).mensaje).toBe(
      'Se llama a c(1) con u = 0: falta 1 por pagar. Primero prueba la moneda de 1.',
    );
    expect(estadoDelCambio(p, 2).mensaje).toContain('y se usó 1 moneda.');
  });

  it('todas: la pila, el caso base, la vuelta con su cuenta y la repetida', () => {
    const a = arbolDeCambio('todas', '1-3-4', 3);
    // c(3) → c(2) → c(1) → c(0), y luego c(0) por la moneda de 3.
    const base = en(a, 'llamar', 3);
    expect(base.pila).toBe('c(3) → c(2) → c(1) → c(0)');
    expect(base.estados.slice(0, 4)).toEqual(['en-pila', 'en-pila', 'en-pila', 'activa']);
    expect(base.mensaje).toBe(
      'Se llama a c(0): es el caso base, no falta nada por pagar. Devuelve 0.',
    );
    // El otro c(0), por la moneda de 3, ya es repetido: también lo dice.
    expect(en(a, 'llamar', 4).mensaje).toContain('c(0) ya se había calculado');
    expect(en(a, 'volver', 3).mensaje).toBe(
      'c(0) vuelve con 0 a c(1): con la moneda de 1 sería 0 + 1 = 1.',
    );
    expect(en(a, 'volver', 2).mensaje).toBe(
      'c(1) vuelve con 1 a c(2): con la moneda de 1 serían 1 + 1 = 2.',
    );
    const seis = arbolDeCambio('todas', '1-3-4', 6);
    const repetida = seis.nodos.find((n) => n.vecesAntes > 0 && n.m > 0);
    expect(en(seis, 'llamar', repetida?.id ?? -1).mensaje).toContain('se repite el trabajo');
  });

  it('tabla: lo guardado se dice con su valor', () => {
    const a = arbolDeCambio('tabla', '1-3-4', 6);
    const n = a.nodos.find((x) => x.clase === 'tabla');
    expect(en(a, 'llamar', n?.id ?? -1).mensaje).toBe(
      `Se llama a c(${String(n?.m)}): ya está en la tabla, vale ${String(n?.valor)}. No se vuelve a calcular.`,
    );
  });

  it('poda: la primera solución, la que mejora, la podada y la vuelta', () => {
    const a = arbolDeCambio('poda', '1-3-4', 6);
    const soluciones = a.nodos.filter((n) => n.clase === 'solucion');
    expect(soluciones.map((n) => n.usadas)).toEqual([3, 2]);
    expect(en(a, 'llamar', soluciones[0]?.id ?? -1).mensaje).toContain('Es la primera');
    expect(en(a, 'llamar', soluciones[1]?.id ?? -1).mensaje).toContain('Mejora la anterior, de 3.');
    const podada = a.nodos.find((n) => n.clase === 'podada');
    expect(en(a, 'llamar', podada?.id ?? -1).mensaje).toMatch(
      /ya hay una solución con \d\. No puede mejorarla: se poda\.$/u,
    );
    const raiz = a.nodos[0];
    const [primero = -1] = raiz?.hijos ?? [];
    expect(en(a, 'volver', primero).mensaje).toBe(
      'c(2) vuelve a c(6): se quita la moneda de 4 y se prueba la siguiente.',
    );
    expect(en(a, 'volver', raiz?.hijos.at(-1) ?? -1).mensaje).toContain('ya no queda otra');
  });

  it.each([-5, 999, Number.NaN, 2.5])('recorta un paso fuera de rango (%s)', (p) => {
    const a = arbolDeCambio('todas', '1-3-4', 3);
    const e = estadoDelCambio(a, p);
    expect(e.paso).toBe(p === 999 ? a.eventos.length : 0);
  });

  it('la descripción nombra el monto, las monedas y la forma', () => {
    const a = arbolDeCambio('poda', '1-2-5', 5);
    expect(descripcionDelCambio(a, estadoDelCambio(a, 0))).toMatch(
      /^Árbol de llamadas de c\(5\) con monedas de 1, 2, 5, con poda\. Paso 0 de/u,
    );
  });
});

describe('pinturaDelCambio', () => {
  const num = (p: Pieza, k: string) => Number(p.atributos[k]);
  const cajasDe = (piezas: readonly Pieza[]) =>
    piezas.flatMap((p) =>
      p.etiqueta === 'rect' ? [p] : (p.hijos ?? []).filter((h) => h.etiqueta === 'rect'),
    );

  it('c(6) de lado cabe en los 254 px útiles de una pantalla de 320', () => {
    const anchos = FORMAS.map((forma) => {
      const a = arbolDeCambio(forma, '1-3-4', 6);
      return pinturaDelCambio(a, estadoDelCambio(a, 0), 'lateral').ancho;
    });
    expect(Math.max(...anchos)).toBe(252);
  });

  it.each(ARBOLES)(
    '%s, %s, c(%i): sin solapes, dentro del lienzo y una rama por hijo',
    (f, id, m) => {
      const a = arbolDeCambio(f, id, m);
      for (const o of ['vertical', 'lateral'] as const) {
        for (const paso of [0, a.nodos.length, a.eventos.length]) {
          const e = estadoDelCambio(a, paso);
          const p = pinturaDelCambio(a, e, o);
          const cajas = cajasDe(p.piezas);
          expect(cajas).toHaveLength(a.nodos.length);
          cajas.forEach((x, i) => {
            expect(num(x, 'x')).toBeGreaterThanOrEqual(MEDIDAS_CAMBIO.margen);
            expect(num(x, 'x') + num(x, 'width')).toBeLessThanOrEqual(
              p.ancho - MEDIDAS_CAMBIO.margen,
            );
            expect(num(x, 'y') + num(x, 'height')).toBeLessThanOrEqual(
              p.alto - MEDIDAS_CAMBIO.margen,
            );
            for (const y of cajas.slice(i + 1)) {
              const separados = (eje: 'x' | 'y', largo: 'width' | 'height') =>
                num(x, eje) + num(x, largo) <= num(y, eje) ||
                num(y, eje) + num(y, largo) <= num(x, eje);
              expect(separados('x', 'width') || separados('y', 'height')).toBe(true);
            }
          });
          const hechas = e.estados.filter((x) => x !== 'pendiente').length;
          const ramas = p.piezas.filter((x) => x.etiqueta === 'path');
          expect(ramas).toHaveLength(Math.max(0, hechas - 1));
          // Las ramas van antes: los nodos quedan encima.
          expect(p.piezas.slice(0, ramas.length)).toEqual(ramas);
        }
      }
    },
  );

  it('de arriba abajo, cada llamada va centrada sobre las que hace; de lado, «tabla» y «poda» miden 40 px', () => {
    for (const forma of FORMAS) {
      const a = arbolDeCambio(forma, '1-3-4', 6);
      const fin = estadoDelCambio(a, a.eventos.length);
      const cajas = cajasDe(pinturaDelCambio(a, fin, 'vertical').piezas);
      const x = (i: number | undefined) =>
        num(cajas[i ?? -1] ?? { etiqueta: 'g', atributos: {} }, 'x');
      for (const n of a.nodos) {
        if (n.hijos.length > 0) expect(x(n.id)).toBe((x(n.hijos[0]) + x(n.hijos.at(-1))) / 2);
      }
      cajasDe(pinturaDelCambio(a, fin, 'lateral').piezas).forEach((c, i) => {
        const clase = a.nodos[i]?.clase;
        expect(num(c, 'width')).toBe(clase === 'tabla' || clase === 'podada' ? 40 : 32);
      });
    }
  });

  it('de lado, la rama al primer hijo es recta y las demás bajan en codo', () => {
    const a = arbolDeCambio('todas', '1-3-4', 3);
    const p = pinturaDelCambio(a, estadoDelCambio(a, a.eventos.length), 'lateral');
    const d = p.piezas.filter((x) => x.etiqueta === 'path').map((x) => x.atributos['d']);
    // c(3) → c(2) en su fila; c(3) → c(0) baja una fila (38 px).
    expect(d[0]).toBe('M34 18L38 18');
    expect(d.at(-1)).toBe('M18 34V56H38');
  });

  it('cada estado se distingue con texto: «tabla», «poda», ✓ y la vez', () => {
    const textos = (forma: FormaCambio, o: 'vertical' | 'lateral') => {
      const a = arbolDeCambio(forma, '1-3-4', 6);
      const e = estadoDelCambio(a, a.eventos.length);
      return a.nodos.map((n) => ({ n, l: lineasDelNodo(a, n, e.estados[n.id] ?? 'pendiente', o) }));
    };
    for (const { n, l } of textos('tabla', 'lateral')) {
      expect(l).toEqual([
        `c(${String(n.m)})`,
        `= ${String(n.valor)}`,
        ...(n.clase === 'tabla' ? ['tabla'] : []),
      ]);
    }
    for (const { n, l } of textos('poda', 'lateral')) {
      const extra = { normal: [], tabla: [], podada: ['poda'], solucion: ['✓'] }[n.clase];
      expect(l).toEqual([`c(${String(n.m)})`, `u=${String(n.usadas)}`, ...extra]);
    }
    expect(textos('todas', 'vertical').some(({ l }) => l[2] === '2.ª vez')).toBe(true);
    expect(textos('todas', 'lateral').every(({ l }) => l.length === 2)).toBe(true);
    const a = arbolDeCambio('todas', '1-3-4', 3);
    const [raiz] = a.nodos;
    if (raiz === undefined) throw new Error('sin raíz');
    expect(lineasDelNodo(a, raiz, 'activa', 'lateral')).toEqual(['c(3)', '…']);
  });

  it('marca las repetidas, las de la tabla y la rama de las podadas', () => {
    const marcadas = (forma: FormaCambio, clave: string) => {
      const a = arbolDeCambio(forma, '1-3-4', 6);
      const p = pinturaDelCambio(a, estadoDelCambio(a, a.eventos.length), 'vertical');
      return p.piezas.filter((x) => clave in x.atributos).length;
    };
    expect(FORMAS.map((f) => marcadas(f, 'data-repetida'))).toEqual([17, 5, 0]);
    expect(FORMAS.map((f) => marcadas(f, 'data-podada'))).toEqual([0, 0, 2]);
  });
});
