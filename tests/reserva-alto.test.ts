// Bloques grandes fuera de pantalla: la hoja diferido.css los deja sin maquetar
// con un alto reservado, y los que dependen de su código lo reservan por tramos.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  BLOQUES_DIFERIDOS,
  SELECTOR_DIFERIDOS,
  SELECTOR_REANUDAR,
  compensarPorEncima,
  crearReanudacion,
  dibujarPorTurnos,
  estaCerca,
} from '../src/lib/bloques-diferidos.ts';
import { TOPES_ESTUDIO } from '../src/lib/estudio.ts';
import {
  LINEAS_POR_TRAMO,
  TRAMOS_ALTO,
  lineasDelTramo,
  tramoDeAlto,
} from '../src/lib/reserva-alto.ts';

const CSS = readFileSync('src/styles/diferido.css', 'utf8');
const ISLA = readFileSync('src/islands/modos.ts', 'utf8');

describe('tramoDeAlto', () => {
  it.each([
    [1, 1],
    [20, 1],
    [21, 2],
    [304, 16],
    [400, 20],
    [5000, 20],
  ])('%i líneas van en el tramo %i', (lineas, tramo) => {
    expect(tramoDeAlto(lineas)).toBe(tramo);
  });

  it.each([0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY])('rechaza %s', (lineas) => {
    expect(() => tramoDeAlto(lineas)).toThrow(/no válida/);
  });

  it('el archivo más largo de un Estudio cabe en un tramo con regla propia', () => {
    expect(TOPES_ESTUDIO.lineasPorArchivo).toBeLessThanOrEqual(TRAMOS_ALTO * LINEAS_POR_TRAMO);
  });
});

describe('diferido.css', () => {
  it('cada tramo tiene su regla, con las líneas de su mitad, y no sobra ninguna', () => {
    const reglas = [...CSS.matchAll(/\[data-tramo-alto='(\d+)'\] \{\s*--lineas: (\d+);\s*\}/g)].map(
      (m) => [Number(m[1]), Number(m[2])],
    );
    expect(reglas).toEqual(
      Array.from({ length: TRAMOS_ALTO }, (_, i) => [i + 1, lineasDelTramo(i + 1)]),
    );
  });

  it('solo actúa en pantalla y con JavaScript: al imprimir o sin él sale todo', () => {
    const pantalla = CSS.indexOf('@media screen and (scripting: enabled) {');
    expect(pantalla).toBeGreaterThan(-1);
    expect(CSS.indexOf('content-visibility: auto;')).toBeGreaterThan(pantalla);
    // La de los bloques diferidos y la de la vuelta a «Completo» (data-reanuda).
    expect(CSS.match(/content-visibility:/g)).toHaveLength(2);
    expect(CSS.indexOf('[data-reanuda] {')).toBeGreaterThan(pantalla);
    expect(CSS).toMatch(
      /\[data-reanuda\] \{\s*content-visibility: auto;\s*contain-intrinsic-block-size: auto 30rem;\s*\}/,
    );
    expect(CSS).not.toContain('content-visibility: hidden');
  });

  it('cada bloque diferido reserva un alto, también en pantalla ancha', () => {
    const lista =
      /:is\(([^)]*)\):not\(\[data-dibujado\]\) \{\s*content-visibility: auto;/.exec(CSS)?.[1] ?? '';
    const bloques = lista.split(',').map((x) => x.trim());
    expect(bloques).toEqual(BLOQUES_DIFERIDOS.map((x) => `.${x}`));
    for (const bloque of bloques) {
      const reglas = [...CSS.matchAll(/([^{}]+)\{\s*--reserva:/g)].filter((m) =>
        (m[1] ?? '').split(/[\s,()]+/).includes(bloque),
      );
      expect(reglas.length, bloque).toBeGreaterThanOrEqual(2);
    }
  });
});

describe('dibujarPorTurnos', () => {
  it('dibuja todos en orden, uno por turno', () => {
    const turnos: (() => void)[] = [];
    const hechos: string[] = [];
    dibujarPorTurnos(
      ['a', 'b', 'c'],
      (x) => hechos.push(x),
      (continuar) => turnos.push(continuar),
    );
    expect(hechos).toEqual([]);
    for (let i = 1; i <= 3; i += 1) {
      expect(turnos).toHaveLength(i);
      turnos[i - 1]?.();
      expect(hechos).toHaveLength(i);
    }
    expect(hechos).toEqual(['a', 'b', 'c']);
    expect(turnos).toHaveLength(3);
  });

  it('sin bloques no programa nada', () => {
    const turnos: (() => void)[] = [];
    dibujarPorTurnos(
      [],
      () => undefined,
      (continuar) => turnos.push(continuar),
    );
    expect(turnos).toEqual([]);
  });

  it('la isla los dibuja todos: de golpe con ancla y, sin ella, tras pintar la cabecera', () => {
    expect(SELECTOR_DIFERIDOS.split(',')).toHaveLength(BLOQUES_DIFERIDOS.length);
    expect(ISLA).toMatch(/location\.hash\.length > 1\) \{\s*diferidos\.forEach\(dibujar\);/);
    expect(ISLA).toContain('dibujarPorTurnos(diferidos, dibujar, ratoLibre);');
  });
});

describe('vuelta a «Completo» (crearReanudacion)', () => {
  /** Reanudación sobre letras, con los turnos en una cola que la prueba vacía a mano. */
  function probar() {
    const marcas = new Set<string>();
    const turnos: (() => void)[] = [];
    const r = crearReanudacion<string>(
      (b) => marcas.add(b),
      (b) => marcas.delete(b),
      (continuar) => turnos.push(continuar),
    );
    const correrTurnos = (): void => {
      while (turnos.length > 0) turnos.shift()?.();
    };
    return { r, marcas, turnos, correrTurnos };
  }

  it('suelta ya los cercanos y el resto de uno en uno, en orden', () => {
    const { r, marcas, turnos } = probar();
    r.marcar(['a', 'b', 'c', 'd']);
    expect([...marcas]).toEqual(['a', 'b', 'c', 'd']);
    r.soltar((b) => b === 'b');
    expect([...marcas]).toEqual(['a', 'c', 'd']);
    for (const quedan of [['c', 'd'], ['d'], []]) {
      turnos.shift()?.();
      expect([...marcas]).toEqual(quedan);
    }
    expect(turnos).toEqual([]);
    expect(r.pendientes()).toBe(0);
  });

  it('cancelar suelta lo pendiente ya y los turnos programados no hacen nada', () => {
    const { r, marcas, turnos, correrTurnos } = probar();
    r.marcar(['a', 'b', 'c']);
    r.soltar(() => false);
    turnos.shift()?.();
    expect([...marcas]).toEqual(['b', 'c']);
    r.cancelar();
    expect(marcas.size).toBe(0);
    expect(r.pendientes()).toBe(0);
    correrTurnos();
    expect(marcas.size).toBe(0);
  });

  it('una vuelta nueva no se cruza con los turnos de la anterior', () => {
    const { r, marcas, turnos, correrTurnos } = probar();
    r.marcar(['a', 'b', 'c']);
    r.soltar(() => false);
    const viejos = turnos.splice(0);
    // Otro modo y de nuevo «Completo» antes de que acabe la primera.
    r.cancelar();
    r.marcar(['a', 'b', 'c']);
    r.soltar((b) => b === 'a');
    expect([...marcas]).toEqual(['b', 'c']);
    for (const viejo of viejos) viejo();
    expect([...marcas]).toEqual(['b', 'c']);
    correrTurnos();
    expect(marcas.size).toBe(0);
  });

  it('marcar de nuevo sin soltar suelta antes las marcas viejas', () => {
    const { r, marcas } = probar();
    r.marcar(['a', 'b']);
    r.marcar(['c']);
    expect([...marcas]).toEqual(['c']);
    expect(r.pendientes()).toBe(1);
  });

  it('cerca es de una pantalla por encima a dos por debajo', () => {
    expect(estaCerca({ top: -2000, bottom: -999 }, 1000)).toBe(true);
    expect(estaCerca({ top: -2000, bottom: -1000 }, 1000)).toBe(false);
    expect(estaCerca({ top: 1999, bottom: 2500 }, 1000)).toBe(true);
    expect(estaCerca({ top: 2000, bottom: 2500 }, 1000)).toBe(false);
  });

  it('marca el contenido de las secciones, nunca sus títulos', () => {
    expect(SELECTOR_REANUDAR).toBe('.unidad__cuerpo > section > :not(h2, h3, h4)');
  });

  it('la isla marca solo al volver a «Completo» y cancela al cambiar de modo', () => {
    expect(ISLA).toContain("const reanudar = modo === 'completo' && modoActual() !== 'completo';");
    expect(ISLA).toMatch(/if \(modo !== modoActual\(\)\) reanudacion\.cancelar\(\);/);
    expect(ISLA).toContain(
      'reanudacion.soltar((bloque) => estaCerca(bloque.getBoundingClientRect(), alto));',
    );
  });

  it('la isla marca después de aplicar el modo, salta, suelta y vuelve a saltar', () => {
    const cuerpo = ISLA.slice(ISLA.indexOf('function cambiar('));
    const pasos = [
      'aplicar(modo);',
      'reanudacion.marcar([...document.querySelectorAll<HTMLElement>(SELECTOR_REANUDAR)]);',
      "destino?.scrollIntoView({ block: 'start', behavior: 'instant' });",
      'reanudacion.soltar(',
    ].map((paso) => cuerpo.indexOf(paso));
    expect(pasos.every((i) => i > -1)).toBe(true);
    expect([...pasos].sort((a, b) => a - b)).toEqual(pasos);
    const tras = cuerpo.slice(pasos[3]);
    expect(
      tras.indexOf("destino?.scrollIntoView({ block: 'start', behavior: 'instant' });"),
    ).toBeGreaterThan(-1);
    // El atributo que pone la isla es el que lee el CSS.
    expect(ISLA).toContain("bloque.dataset['reanuda'] = '';");
    expect(ISLA).toContain("delete bloque.dataset['reanuda'];");
    expect(CSS).toContain('[data-reanuda] {');
  });

  it('lo lejano se suelta con soltarEnTurno; lo cercano y cancelar, con soltar', () => {
    const registro: string[] = [];
    const turnos: (() => void)[] = [];
    const r = crearReanudacion<string>(
      () => undefined,
      (b) => registro.push(`ya ${b}`),
      (continuar) => turnos.push(continuar),
      (b) => registro.push(`turno ${b}`),
    );
    r.marcar(['a', 'b', 'c']);
    r.soltar((b) => b === 'a');
    turnos.shift()?.();
    r.cancelar();
    expect(registro).toEqual(['ya a', 'turno b', 'ya c']);
  });

  it('compensa solo lo que crece entero por encima de la pantalla', () => {
    // Sin anclaje: el borde bajó 300 px y se compensan 300.
    expect(compensarPorEncima(-500, -200)).toBe(300);
    // Con anclaje, el navegador ya lo dejó en su sitio.
    expect(compensarPorEncima(-500, -500)).toBe(0);
    expect(compensarPorEncima(0, 120)).toBe(120);
    // Visible o por debajo: crecer no empuja lo que se lee desde arriba.
    expect(compensarPorEncima(10, 400)).toBe(0);
  });

  it('la isla compensa en los turnos y sin animar el scroll', () => {
    expect(ISLA).toContain('compensarPorEncima(antes, bloque.getBoundingClientRect().bottom)');
    expect(ISLA).toContain("window.scrollBy({ top: desplazar, behavior: 'instant' })");
  });

  it('soltar decide con todas las posiciones antes de quitar ninguna marca', () => {
    const registro: string[] = [];
    const r = crearReanudacion<string>(
      () => undefined,
      (b) => registro.push(`quita ${b}`),
      () => undefined,
    );
    r.marcar(['a', 'b', 'c']);
    r.soltar((b) => {
      registro.push(`lee ${b}`);
      return b !== 'b';
    });
    expect(registro).toEqual(['lee a', 'lee b', 'lee c', 'quita a', 'quita c']);
  });
});
