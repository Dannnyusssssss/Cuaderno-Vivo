// Ornamento del título de la portada: decorativo, movimiento contenido (nada se
// mueve solo más de 5 s, nada con «reducir movimiento») y una isla que solo
// escribe dos números.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const ORNAMENTO = readFileSync('src/components/OrnamentoTitulo.astro', 'utf8');
const ISLA = readFileSync('src/islands/ornamento.ts', 'utf8');
const PORTADA = readFileSync('src/pages/index.astro', 'utf8');
const MEDIA_MOVIMIENTO = '@media (prefers-reduced-motion: no-preference)';

/** CSS del componente (lo que hay dentro de <style>). */
const estilos = /<style>([\s\S]*?)<\/style>/.exec(ORNAMENTO)?.[1] ?? '';

/** Segundos de un valor CSS («1.4s», «250ms»). */
function segundos(valor: string): number {
  return valor.endsWith('ms') ? Number(valor.slice(0, -2)) / 1000 : Number(valor.slice(0, -1));
}

describe('ornamento del título', () => {
  it('es decorativo y no recibe el foco ni el puntero', () => {
    expect(ORNAMENTO).toMatch(/<svg[^>]*aria-hidden="true"/);
    expect(ORNAMENTO).toMatch(/<svg[^>]*focusable="false"/);
    expect(estilos).toMatch(/\.orn\s*\{[^}]*pointer-events: none;/);
  });

  it('la portada lo usa detrás del título', () => {
    expect(PORTADA).toContain("import OrnamentoTitulo from '../components/OrnamentoTitulo.astro';");
    expect(PORTADA).toMatch(/<OrnamentoTitulo \/>\s*<h1/);
  });

  it('la cabecera de la portada lo recorta solo en horizontal (sin scroll a 320 px)', () => {
    const regla = /\.portada__cabecera\s*\{([^}]*)\}/.exec(PORTADA)?.[1] ?? '';
    expect(regla).toContain('overflow-x: clip;');
    // Ni `hidden` ni el eje vertical: las ramas sobresalen por arriba y por abajo.
    expect(regla).not.toMatch(/overflow(-y)?:/);
    expect(PORTADA).not.toMatch(/\.portada__cabecera\s*\{[^}]*overflow-x: hidden/);
  });

  it('todo el movimiento automático está bajo «sin reducir movimiento»', () => {
    const inicio = estilos.indexOf(MEDIA_MOVIMIENTO);
    expect(inicio).toBeGreaterThan(-1);
    const antes = estilos.slice(0, inicio);
    expect(antes).not.toMatch(/\banimation(-name)?:/);
    expect(antes).not.toMatch(/\btransition:/);
  });

  it('nada se repite ni dura más de 5 s (sin control para pausarlo)', () => {
    expect(estilos).not.toMatch(/infinite/);
    let maximo = 0;
    for (const [, valor = ''] of estilos.matchAll(/animation:\s*([^;]+);/g)) {
      const tiempos = (valor.match(/[\d.]+m?s\b/g) ?? []).map(segundos);
      const total = tiempos.reduce((suma, t) => suma + t, 0);
      maximo = Math.max(maximo, total);
    }
    // Retrasos sueltos (animation-delay) más la duración más larga.
    const retrasos = [...estilos.matchAll(/animation-delay:\s*([\d.]+m?s)/g)].map((m) =>
      segundos(m[1] ?? '0s'),
    );
    const duraciones = [...estilos.matchAll(/animation(?:-duration)?:[^;]*?([\d.]+m?s)/g)].map(
      (m) => segundos(m[1] ?? '0s'),
    );
    const peor = Math.max(...retrasos, 0) + Math.max(...duraciones, 0);
    expect(maximo).toBeGreaterThan(0);
    expect(Math.max(maximo, peor)).toBeLessThanOrEqual(5);
  });
});

describe('isla del ornamento', () => {
  it('solo escribe --orn-x y --orn-y, con números formateados', () => {
    const llamadas = [...ISLA.matchAll(/setProperty\(([^)]*\))\)?/g)].map((m) => m[1] ?? '');
    expect(llamadas.length).toBe(2);
    for (const llamada of llamadas) {
      expect(llamada).toMatch(/^'--orn-[xy]', [xy]\.toFixed\(3\)/);
    }
  });

  it('no arma HTML ni toca el almacenamiento', () => {
    for (const prohibido of [
      'innerHTML',
      'outerHTML',
      'insertAdjacentHTML',
      "setAttribute('style'",
      'cssText',
      'localStorage',
      'sessionStorage',
    ]) {
      expect(ISLA, prohibido).not.toContain(prohibido);
    }
  });

  it('respeta «reducir movimiento» y el puntero fino', () => {
    expect(ISLA).toContain('prefers-reduced-motion: no-preference');
    expect(ISLA).toContain('pointer: fine');
  });
});
