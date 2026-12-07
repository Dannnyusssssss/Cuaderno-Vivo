// Secciones fijas de la página de unidad (src/lib/secciones-unidad.ts): una sola
// fuente para la sección, su entrada del índice lateral y sus modos de lectura.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MODOS } from '../src/lib/modos.ts';
import {
  MODOS_INDICE,
  SECCIONES_UNIDAD,
  modosDeSeccion,
  seccionesDelIndice,
} from '../src/lib/secciones-unidad.ts';

const PAGINA = readFileSync('src/components/PaginaUnidad.astro', 'utf8');

describe('secciones fijas de la unidad', () => {
  it('son las cinco del índice, en el orden de la página', () => {
    expect(SECCIONES_UNIDAD.map((s) => s.id)).toEqual([
      'trampas',
      'papel',
      'practica',
      'recordar',
      'tarjetas',
    ]);
    const posiciones = SECCIONES_UNIDAD.map((s) => PAGINA.indexOf(`id="${s.id}"`));
    expect(posiciones.every((p) => p > 0)).toBe(true);
    expect([...posiciones].sort((a, b) => a - b)).toEqual(posiciones);
  });

  it('cada sección toma sus modos de esta fuente (no escritos a mano)', () => {
    for (const s of SECCIONES_UNIDAD) {
      expect(PAGINA).toContain(`data-modos={modosDeSeccion('${s.id}')}`);
    }
  });

  it('los modos son válidos, sin repetir, y tienen el valor de data-modos', () => {
    for (const s of SECCIONES_UNIDAD) {
      expect(s.modos.length).toBeGreaterThan(0);
      expect(new Set(s.modos).size).toBe(s.modos.length);
      for (const m of s.modos) expect(MODOS).toContain(m);
    }
    expect(modosDeSeccion('trampas')).toBe('completo esencial');
    expect(modosDeSeccion('tarjetas')).toBe('completo repaso');
  });

  it('el índice (Completo y Esencial) lista las que se ven en esos modos', () => {
    expect(seccionesDelIndice(['completo', 'esencial']).map((s) => s.id)).toEqual([
      'trampas',
      'papel',
      'practica',
      'recordar',
      'tarjetas',
    ]);
    expect(seccionesDelIndice(['esencial']).map((s) => s.id)).toEqual(['trampas', 'recordar']);
    expect(seccionesDelIndice([])).toEqual([]);
  });
});

describe('modos del índice lateral', () => {
  it('se ve en Completo y Esencial, y PaginaUnidad los toma de esta fuente', () => {
    expect(MODOS_INDICE).toEqual(['completo', 'esencial']);
    expect(PAGINA).toContain("data-modos={MODOS_INDICE.join(' ')}");
    expect(PAGINA).toContain('seccionesDelIndice(MODOS_INDICE)');
    expect(PAGINA).not.toMatch(/const MODOS_INDICE/);
  });
});
