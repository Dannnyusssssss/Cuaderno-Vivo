// Motor de resortes del estante. Dos grupos:
// - Vigilancia de DESIGN.md §6 con los parámetros reales (RESORTES_ESTANTE):
//   sobrepaso ≤ 3 %, también en el modo más rígido del acople.
// - Estructura del motor con parámetros fijos de prueba (PRUEBA), para que
//   ajustar la sensación en el navegador no rompa estos tests: reposo, tiempo,
//   interpolación, acople, validación y entradas raras.

import { describe, expect, it } from 'vitest';
import { RESORTES_ESTANTE, type ParametrosResortes } from '../src/config/movimiento.ts';
import {
  alzaVisible,
  avanzar,
  crearResortes,
  fijarCentros,
  fijarPuntero,
  giro,
  validarParametros,
  type Resortes,
} from '../src/lib/resortes.ts';

const PRUEBA: ParametrosResortes = {
  frecuencia: 2.2,
  amortiguamiento: 0.8,
  acople: 0.3,
  alzaMaxima: 48,
  radio: 110,
  giroPorVelocidad: 0.02,
  giroMaximo: 4,
  paso: 1 / 120,
  tiempoMaximo: 0.1,
  reposoDistancia: 0.05,
  reposoVelocidad: 0.5,
};
const A = PRUEBA.alzaMaxima;
const SEPARACION = 60;
const CUADRO = 1 / 60;

/** Motor con `n` cuadernos separados `SEPARACION` px. */
function estante(n: number, parametros: ParametrosResortes = PRUEBA): Resortes {
  const r = crearResortes(n, parametros);
  fijarCentros(
    r,
    Array.from({ length: n }, (_, i) => i * SEPARACION),
  );
  return r;
}

/** Simula `segundos` en cuadros de `cuadro` s; máximo y mínimo de cada alza y de los giros. */
function simular(r: Resortes, segundos: number, cuadro = CUADRO) {
  const maximo = new Float64Array(r.cantidad).fill(-Infinity);
  const minimo = new Float64Array(r.cantidad).fill(Infinity);
  let giroMinimo = Infinity;
  let giroMaximo = -Infinity;
  let enMovimiento = true;
  const cuadros = Math.round(segundos / cuadro);
  for (let c = 0; c < cuadros; c++) {
    enMovimiento = avanzar(r, cuadro);
    r.alza.forEach((y, i) => {
      maximo[i] = Math.max(maximo[i] ?? -Infinity, y);
      minimo[i] = Math.min(minimo[i] ?? Infinity, y);
      giroMinimo = Math.min(giroMinimo, giro(r, i));
      giroMaximo = Math.max(giroMaximo, giro(r, i));
    });
  }
  return { maximo, minimo, giroMinimo, giroMaximo, enMovimiento };
}

// ---------------------------------------------------------------------------

describe('vigilancia de DESIGN.md §6 con los parámetros reales', () => {
  const P = RESORTES_ESTANTE;
  const alza = P.alzaMaxima;

  it('los parámetros del estante son válidos', () => {
    expect(() => {
      validarParametros(P);
    }).not.toThrow();
  });

  it('un cuaderno suelto llega arriba sin pasarse más del 3 % y sin hundirse al bajar', () => {
    const r = estante(1, P);
    fijarPuntero(r, 0);
    const subida = simular(r, 4);
    expect(subida.maximo[0]).toBeLessThanOrEqual(alza * 1.03);
    expect(r.alza[0]).toBeGreaterThan(alza * 0.99);
    expect(subida.enMovimiento).toBe(false);
    fijarPuntero(r, null);
    const bajada = simular(r, 4);
    expect(bajada.minimo[0]).toBeGreaterThanOrEqual(-alza * 0.03);
  });

  it('en 40 cuadernos acoplados nadie sobrepasa su equilibrio más del 3 %', () => {
    const r = estante(40, P);
    fijarPuntero(r, 20 * SEPARACION);
    const { maximo, enMovimiento } = simular(r, 6);
    expect(enMovimiento).toBe(false);
    r.alza.forEach((final, i) => {
      expect(maximo[i], `cuaderno ${String(i)}`).toBeLessThanOrEqual(final + alza * 0.03);
    });
    expect(Math.max(...r.alza)).toBe(r.alza[20]);
  });

  it('el modo más rígido (vecinos alternos) no rebota: el acople está amortiguado', () => {
    // Si el acople no se amortiguara en la misma proporción, este modo cruzaría
    // al otro lado un ~14 %; amortiguado, vuelve sin cruzar.
    const r = estante(20, P);
    r.alza.forEach((_, i) => {
      r.alza[i] = i % 2 === 0 ? alza : -alza;
    });
    r.alzaPrevia.set(r.alza);
    r.enReposo = false;
    const { maximo, minimo } = simular(r, 3);
    r.alza.forEach((_, i) => {
      const cruce = i % 2 === 0 ? -(minimo[i] ?? 0) : (maximo[i] ?? 0);
      expect(cruce, `cuaderno ${String(i)}`).toBeLessThanOrEqual(alza * 0.03);
    });
  });

  it('con el puntero barriendo el estante todo queda finito y acotado', () => {
    const r = estante(40, P);
    for (let c = 0; c < 240; c++) {
      fijarPuntero(r, (c / 240) * 40 * SEPARACION);
      avanzar(r, CUADRO);
      for (let i = 0; i < r.cantidad; i++) {
        const y = r.alza[i] ?? Number.NaN;
        expect(Number.isFinite(y)).toBe(true);
        expect(Math.abs(y)).toBeLessThanOrEqual(alza * 1.05);
      }
    }
  });
});

// ---------------------------------------------------------------------------

describe('parámetros', () => {
  it.each([
    ['frecuencia 0', { frecuencia: 0 }, /frecuencia debe/],
    ['radio no finito', { radio: Number.NaN }, /radio debe/],
    ['paso 0', { paso: 0 }, /paso debe/],
    ['tiempo máximo no finito', { tiempoMaximo: Number.NaN }, /tiempoMaximo debe/],
    ['reposo sin distancia', { reposoDistancia: 0 }, /reposoDistancia debe/],
    ['reposo con velocidad negativa', { reposoVelocidad: -1 }, /reposoVelocidad debe/],
    ['amortiguamiento 0', { amortiguamiento: 0 }, /amortiguamiento debe/],
    ['amortiguamiento 2,01', { amortiguamiento: 2.01 }, /amortiguamiento debe/],
    ['acople negativo', { acople: -0.1 }, /acople debe/],
    ['acople mayor que 1', { acople: 1.01 }, /acople debe/],
    ['alza negativa', { alzaMaxima: -1 }, /alzaMaxima no puede/],
    ['giro por velocidad negativo', { giroPorVelocidad: -1 }, /giroPorVelocidad no puede/],
    ['giro máximo no finito', { giroMaximo: Number.NaN }, /giroMaximo no puede/],
    ['tiempo máximo menor que el paso', { tiempoMaximo: 0.001 }, /tiempoMaximo no puede/],
    ['paso grande', { paso: 0.2, tiempoMaximo: 0.5 }, /inestable/],
    // Con fricción alta y acople fuerte, la fricción manda en la estabilidad.
    [
      'fricción alta con acople fuerte',
      { frecuencia: 4, amortiguamiento: 2, acople: 1 },
      /inestable/,
    ],
  ])('rechaza %s', (_caso, cambio, mensaje) => {
    expect(() => crearResortes(3, { ...PRUEBA, ...cambio })).toThrow(mensaje);
  });

  it.each([
    ['amortiguamiento 2 sin acople', { amortiguamiento: 2, acople: 0 }],
    ['acople 0', { acople: 0 }],
    ['acople 1', { acople: 1 }],
    ['alza 0', { alzaMaxima: 0 }],
    ['sin giro', { giroPorVelocidad: 0, giroMaximo: 0 }],
  ])('acepta el borde: %s', (_caso, cambio) => {
    expect(() => crearResortes(3, { ...PRUEBA, ...cambio })).not.toThrow();
  });

  it('la estabilidad cuenta el acople: el mismo paso vale sin acople y no con acople 1', () => {
    const paso = { paso: 0.02, tiempoMaximo: 0.1 };
    expect(() => crearResortes(3, { ...PRUEBA, ...paso, acople: 0 })).not.toThrow();
    expect(() => crearResortes(3, { ...PRUEBA, ...paso, acople: 1 })).toThrow(/inestable/);
  });

  it('toda combinación que se acepta queda finita y acotada', () => {
    let aceptadas = 0;
    let rechazadas = 0;
    for (const frecuencia of [0.5, 2.2, 6])
      for (const amortiguamiento of [0.3, 0.8, 2])
        for (const acople of [0, 0.3, 1]) {
          const parametros = { ...PRUEBA, frecuencia, amortiguamiento, acople };
          let r: Resortes;
          try {
            r = estante(10, parametros);
          } catch {
            rechazadas++;
            continue;
          }
          aceptadas++;
          for (let c = 0; c < 120; c++) {
            fijarPuntero(r, c < 60 ? c * 10 : null);
            avanzar(r, CUADRO);
          }
          for (const y of r.alza) {
            expect(Number.isFinite(y)).toBe(true);
            // ζ = 0,3 permite un sobrepaso de ~37 %: el tope es holgado a propósito.
            expect(Math.abs(y)).toBeLessThanOrEqual(A * 2);
          }
        }
    expect(aceptadas).toBeGreaterThan(10);
    expect(rechazadas).toBeGreaterThan(0);
  });

  it('rechaza una cantidad inválida y acepta cero cuadernos', () => {
    for (const cantidad of [-1, 2.5, Number.NaN]) {
      expect(() => crearResortes(cantidad, PRUEBA)).toThrow(/cantidad inválida/);
    }
    const vacio = estante(0);
    fijarPuntero(vacio, 10);
    expect(avanzar(vacio, CUADRO)).toBe(false);
  });
});

// ---------------------------------------------------------------------------

describe('acople y objetivo', () => {
  it('el acople sube a los vecinos lejanos y comparte el alza del central', () => {
    const conAcople = estante(12);
    const sinAcople = estante(12, { ...PRUEBA, acople: 0 });
    for (const r of [conAcople, sinAcople]) {
      fijarPuntero(r, 5 * SEPARACION);
      simular(r, 5);
    }
    // A 4 y 5 cuadernos, donde la campana sola casi no llega (medido: +32 % y +58 %).
    for (const lejano of [9, 10]) {
      expect(conAcople.alza[lejano] ?? 0, `cuaderno ${String(lejano)}`).toBeGreaterThan(
        (sinAcople.alza[lejano] ?? 0) * 1.2,
      );
    }
    expect(conAcople.alza[5] ?? 0).toBeLessThan(sinAcople.alza[5] ?? 0);
  });

  it('el objetivo es una campana centrada en el puntero', () => {
    const r = estante(3);
    fijarPuntero(r, SEPARACION);
    expect(r.objetivo[1]).toBe(A);
    expect(r.objetivo[0]).toBeCloseTo(r.objetivo[2] ?? 0, 10);
    expect(r.objetivo[0] ?? 0).toBeLessThan(A);
  });

  it('cambiar los centros con el puntero activo recalcula los objetivos y lo despierta', () => {
    const r = estante(3);
    fijarPuntero(r, SEPARACION);
    simular(r, 5);
    expect(r.enReposo).toBe(true);
    fijarCentros(r, [SEPARACION, 2 * SEPARACION, 3 * SEPARACION]); // todo se corre un lugar
    expect(r.objetivo[0]).toBe(A);
    // El segundo queda ahora a una separación del puntero: la campana en 60 px.
    const campana = A * Math.exp(-(SEPARACION ** 2) / (2 * PRUEBA.radio ** 2));
    expect(r.objetivo[1]).toBeCloseTo(campana, 10);
    expect(r.objetivo[1] ?? A).toBeLessThan(A);
    expect(r.enReposo).toBe(false);
  });

  it('un puntero no finito cuenta como «sin puntero», también si había uno', () => {
    const r = estante(2);
    fijarPuntero(r, 30);
    simular(r, 5);
    expect(r.enReposo).toBe(true);
    fijarPuntero(r, Number.NaN);
    expect(r.puntero).toBeNull();
    expect(Array.from(r.objetivo)).toEqual([0, 0]);
    expect(r.enReposo).toBe(false);
    fijarPuntero(r, 30);
    fijarPuntero(r, Infinity);
    expect(r.puntero).toBeNull();
  });

  it('rechaza centros con otra cantidad o no finitos, sin tocar los anteriores', () => {
    const r = estante(2);
    expect(() => {
      fijarCentros(r, [0]);
    }).toThrow(/se esperaban 2 centros/);
    for (const malo of [Number.NaN, Infinity, -Infinity]) {
      expect(() => {
        fijarCentros(r, [100, malo]);
      }).toThrow(/centro 1 no es un número finito/);
    }
    expect(Array.from(r.centros)).toEqual([0, SEPARACION]);
  });
});

// ---------------------------------------------------------------------------

describe('reposo y tiempo', () => {
  it('en reposo no avanza ni cambia nada hasta que cambie el puntero', () => {
    const r = estante(5);
    fijarPuntero(r, 60);
    // A 144 Hz el acumulador casi nunca queda en cero solo: el reposo lo limpia.
    simular(r, 5, 1 / 144);
    expect(r.enReposo).toBe(true);
    expect(r.acumulado).toBe(0);
    const antes = Array.from(r.alza);
    expect(avanzar(r, CUADRO)).toBe(false);
    expect(Array.from(r.alza)).toEqual(antes);
    fijarPuntero(r, 60); // el mismo puntero no lo despierta
    expect(r.enReposo).toBe(true);
    fijarPuntero(r, 200);
    expect(avanzar(r, CUADRO)).toBe(true);
  });

  it('un tiempo negativo o no finito no avanza ni deja el acumulador roto', () => {
    const r = estante(3);
    fijarPuntero(r, 0);
    for (const dt of [-1, Number.NaN, Infinity, -Infinity, 0]) avanzar(r, dt);
    expect(Array.from(r.alza)).toEqual([0, 0, 0]);
    expect(r.acumulado).toBe(0);
    // Y después avanza con normalidad.
    avanzar(r, CUADRO);
    expect(r.alza[0] ?? 0).toBeGreaterThan(0);
  });

  it('un tiempo enorme se simula como tiempoMaximo (vuelta de una pestaña oculta)', () => {
    const [a, b] = [estante(10), estante(10)];
    for (const r of [a, b]) fijarPuntero(r, 100);
    avanzar(a, 5);
    avanzar(b, PRUEBA.tiempoMaximo);
    expect(Array.from(a.alza)).toEqual(Array.from(b.alza));
    expect(a.acumulado).toBeLessThan(PRUEBA.paso);
  });

  it('es determinista aunque se intercalen dos motores', () => {
    const [a, b] = [estante(8), estante(8)];
    for (const r of [a, b]) fijarPuntero(r, 150);
    for (let c = 0; c < 30; c++) {
      avanzar(a, CUADRO);
      avanzar(b, CUADRO);
    }
    expect(Array.from(a.alza)).toEqual(Array.from(b.alza));
  });

  it('casi no depende de los cuadros por segundo (paso fijo con acumulador)', () => {
    const base = estante(8);
    fijarPuntero(base, 150);
    simular(base, 0.5, 1 / 60);
    for (const cuadro of [1 / 144, 1 / 30, 1 / 20]) {
      const r = estante(8);
      fijarPuntero(r, 150);
      simular(r, 0.5, cuadro);
      r.alza.forEach((y, i) => {
        expect(
          Math.abs(y - (base.alza[i] ?? 0)),
          `1/${String(Math.round(1 / cuadro))}`,
        ).toBeLessThan(0.1);
      });
    }
  });

  it('un estado con NaN no se da por quieto: vuelve abajo y sigue', () => {
    const r = estante(2);
    fijarPuntero(r, 0);
    r.alza[0] = Number.NaN;
    expect(avanzar(r, CUADRO)).toBe(true);
    for (const y of r.alza) expect(Number.isFinite(y)).toBe(true);
    simular(r, 4);
    expect(r.enReposo).toBe(true);
    expect(r.alza[0]).toBeGreaterThan(A * 0.5);
  });
});

// ---------------------------------------------------------------------------

describe('interpolación e inclinación', () => {
  it('a 144 Hz el alza visible cambia en cada cuadro mientras sube (sin cuadros repetidos)', () => {
    const r = estante(1);
    fijarPuntero(r, 0);
    // Al arrancar, hasta el primer paso (8,3 ms) no hay paso anterior desde el que
    // interpolar: es el retraso de un paso propio de la interpolación.
    avanzar(r, PRUEBA.paso);
    let anterior = alzaVisible(r, 0);
    for (let c = 0; c < 30; c++) {
      avanzar(r, 1 / 144);
      const actual = alzaVisible(r, 0);
      expect(actual, `cuadro ${String(c)}`).toBeGreaterThan(anterior);
      anterior = actual;
    }
  });

  it('el alza visible está entre el paso anterior y el actual, y en reposo es el alza', () => {
    const r = estante(3);
    fijarPuntero(r, 0);
    for (let c = 0; c < 50; c++) {
      avanzar(r, 1 / 144);
      for (let i = 0; i < 3; i++) {
        const [p, a] = [r.alzaPrevia[i] ?? 0, r.alza[i] ?? 0];
        const v = alzaVisible(r, i);
        expect(v).toBeGreaterThanOrEqual(Math.min(p, a) - 1e-9);
        expect(v).toBeLessThanOrEqual(Math.max(p, a) + 1e-9);
      }
    }
    simular(r, 5);
    for (let i = 0; i < 3; i++) expect(alzaVisible(r, i)).toBe(r.alza[i]);
  });

  it('la inclinación llega a su tope al subir y al bajar rápido, y es cero en reposo', () => {
    const r = estante(1);
    expect(Math.abs(giro(r, 0))).toBe(0);
    fijarPuntero(r, 0);
    const subida = simular(r, 4);
    expect(subida.giroMaximo).toBe(PRUEBA.giroMaximo);
    expect(Math.abs(giro(r, 0))).toBe(0);
    fijarPuntero(r, null);
    const bajada = simular(r, 4);
    expect(bajada.giroMinimo).toBe(-PRUEBA.giroMaximo);
    expect(Math.abs(giro(r, 0))).toBe(0);
  });
});
