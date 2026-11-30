import { describe, expect, it } from 'vitest';
import { GIRO_FICHA, type ParametrosGiro } from '../src/config/movimiento.ts';
import {
  anguloVisible,
  arrastrar,
  avanzarGiro,
  crearGiro,
  fijarObjetivo,
  soltar,
  validarParametros,
  type Giro,
} from '../src/lib/giro.ts';

const CUADRO = 1 / 60;

function correr(g: Giro, segundos: number): { maximo: number } {
  let maximo = g.angulo;
  for (let t = 0; t < segundos; t += CUADRO) {
    avanzarGiro(g, CUADRO);
    maximo = Math.max(maximo, g.angulo);
  }
  return { maximo };
}

describe('giro', () => {
  it('converge al objetivo, con sobrepaso de 3 % o menos en un salto de 90°', () => {
    const g = crearGiro(0, GIRO_FICHA);
    fijarObjetivo(g, 90);
    const { maximo } = correr(g, 6);
    expect(g.angulo).toBeCloseTo(90, 1);
    expect(maximo - 90).toBeLessThanOrEqual(90 * 0.03);
  });

  it('entra en reposo y avanzarGiro devuelve false', () => {
    const g = crearGiro(0, GIRO_FICHA);
    fijarObjetivo(g, 90);
    let sigue = true;
    for (let i = 0; i < 1000 && sigue; i++) sigue = avanzarGiro(g, CUADRO);
    expect(sigue).toBe(false);
    expect(g.enReposo).toBe(true);
    expect(avanzarGiro(g, CUADRO)).toBe(false);
    expect(anguloVisible(g)).toBe(90);
  });

  it('es determinista', () => {
    const a = crearGiro(10, GIRO_FICHA);
    const b = crearGiro(10, GIRO_FICHA);
    for (const g of [a, b]) {
      fijarObjetivo(g, -40);
      correr(g, 1);
    }
    expect(a.angulo).toBe(b.angulo);
    expect(anguloVisible(a)).toBe(anguloVisible(b));
  });

  it('un dt enorme no explota y uno negativo o no finito no avanza', () => {
    const g = crearGiro(0, GIRO_FICHA);
    fijarObjetivo(g, 90);
    avanzarGiro(g, 1e9);
    expect(Number.isFinite(g.angulo)).toBe(true);
    expect(Math.abs(g.angulo)).toBeLessThan(200);
    const antes = g.angulo;
    avanzarGiro(g, -1);
    avanzarGiro(g, Number.NaN);
    avanzarGiro(g, Number.POSITIVE_INFINITY);
    expect(g.angulo).toBe(antes);
  });

  it('sanea NaN a un estado quieto en el objetivo', () => {
    const g = crearGiro(0, GIRO_FICHA);
    fijarObjetivo(g, 30);
    g.angulo = Number.NaN;
    avanzarGiro(g, CUADRO);
    expect(g.angulo).toBe(30);
    expect(g.velocidad).toBe(0);
    expect(g.enReposo).toBe(true);
  });

  it('sanea NaN a 0 si el objetivo tampoco es finito', () => {
    const g = crearGiro(0, GIRO_FICHA);
    fijarObjetivo(g, 30);
    g.angulo = Number.NaN;
    g.objetivo = Number.NaN;
    avanzarGiro(g, CUADRO);
    expect(g.angulo).toBe(0);
    expect(g.objetivo).toBe(0);
  });

  it('fijarObjetivo ignora valores no finitos', () => {
    const g = crearGiro(5, GIRO_FICHA);
    fijarObjetivo(g, Number.NaN);
    expect(g.objetivo).toBe(5);
    expect(g.enReposo).toBe(true);
  });

  it('arrastrar deja ángulo y objetivo iguales, sin velocidad y en reposo', () => {
    const g = crearGiro(0, GIRO_FICHA);
    soltar(g, 300);
    arrastrar(g, 42);
    expect(g.angulo).toBe(42);
    expect(g.objetivo).toBe(42);
    expect(g.velocidad).toBe(0);
    expect(g.enReposo).toBe(true);
    expect(avanzarGiro(g, CUADRO)).toBe(false);
  });

  it('soltar proyecta la velocidad, sale de reposo y acota velocidad y salto', () => {
    const g = crearGiro(10, GIRO_FICHA);
    soltar(g, 100);
    expect(g.velocidad).toBe(100);
    expect(g.objetivo).toBeCloseTo(10 + 100 * GIRO_FICHA.proyeccion, 9);
    expect(g.enReposo).toBe(false);

    soltar(g, 1e6);
    expect(g.velocidad).toBe(GIRO_FICHA.velocidadMaxima);
    soltar(g, -1e6);
    expect(g.velocidad).toBe(-GIRO_FICHA.velocidadMaxima);

    const corto: ParametrosGiro = { ...GIRO_FICHA, saltoMaximo: 20 };
    const h = crearGiro(0, corto);
    soltar(h, 700);
    expect(h.objetivo).toBe(20);
    soltar(h, -700);
    expect(h.objetivo).toBe(-20);
  });

  it('rechaza parámetros inválidos o inestables', () => {
    expect(() => crearGiro(0, { ...GIRO_FICHA, frecuencia: 0 })).toThrow(/frecuencia/);
    expect(() => crearGiro(0, { ...GIRO_FICHA, paso: Number.NaN })).toThrow(/paso/);
    expect(() => crearGiro(0, { ...GIRO_FICHA, amortiguamiento: 3 })).toThrow(/amortiguamiento/);
    expect(() => crearGiro(0, { ...GIRO_FICHA, tiempoMaximo: 0.001 })).toThrow(/tiempoMaximo/);
    expect(() => {
      validarParametros({ ...GIRO_FICHA, paso: 0.2, tiempoMaximo: 1 });
    }).toThrow(/inestable/);
    expect(() => {
      validarParametros(GIRO_FICHA);
    }).not.toThrow();
  });
});
