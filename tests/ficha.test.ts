// Isla de la ficha: solo escribe el giro del libro con un número formateado y no
// arma HTML; con «reducir movimiento» no anima.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const ISLA = readFileSync('src/islands/ficha.ts', 'utf8');
const PAGINA = readFileSync('src/pages/materias/[materia]/index.astro', 'utf8');

describe('isla de la ficha', () => {
  it('solo escribe --libro-giro-y con toFixed', () => {
    const llamadas = [...ISLA.matchAll(/setProperty\(([^;]*)\);/g)].map((m) => m[1] ?? '');
    expect(llamadas.length).toBe(1);
    expect(llamadas[0]).toMatch(
      /^'--libro-giro-y', `\$\{anguloVisible\(giro\)\.toFixed\(2\)\}deg`$/,
    );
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

  it('respeta «reducir movimiento»', () => {
    expect(ISLA).toContain('movimientoReducido()');
    expect(ISLA).toContain('alCambiarMovimiento(');
  });
});

describe('página de la ficha', () => {
  it('el botón «Abrir cuaderno» va deshabilitado y con su explicación', () => {
    expect(PAGINA).toMatch(/<Boton[^>]*deshabilitado[^>]*describidoPor="ficha-nota-abrir"[^>]*>/);
    expect(PAGINA).toContain('<p class="ficha__nota" id="ficha-nota-abrir">');
  });

  it('el libro es decorativo (el nombre está en el h1)', () => {
    expect(PAGINA).toMatch(/<Libro[\s\S]*?decorativo[\s\S]*?\/>/);
  });
});
