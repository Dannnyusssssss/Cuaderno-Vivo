// Barra, menú «Materias», pie y preferencias: comprobaciones estáticas de las
// plantillas y de las islas (sin DOM simulado).

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const NAV = readFileSync('src/components/Navegacion.astro', 'utf8');
const PIE = readFileSync('src/components/Pie.astro', 'utf8');
const BASE = readFileSync('src/layouts/Base.astro', 'utf8');
const MOVIMIENTO = readFileSync('src/islands/movimiento.ts', 'utf8');
const PREFERENCIAS = readFileSync('src/islands/preferencias.ts', 'utf8');
const ISLAS = ['estante', 'ficha', 'ornamento', 'resaltador'].map((nombre) => ({
  nombre,
  texto: readFileSync(`src/islands/${nombre}.ts`, 'utf8'),
}));

describe('menú «Materias»', () => {
  it('es un popover nativo: funciona sin JS', () => {
    expect(NAV).toMatch(/<button[^>]*popovertarget="menu-materias"[^>]*>/);
    expect(NAV).toMatch(/<nav[^>]*id="menu-materias"[^>]*popover/);
    expect(NAV).toContain('popovertargetaction="hide"');
    expect(NAV).not.toMatch(/<script/);
  });

  it('marca la materia actual y usa mini tapas decorativas con transición', () => {
    expect(NAV).toContain("aria-current={materia.slug === actual ? 'page' : undefined}");
    expect(NAV).toMatch(
      /<Libro[\s\S]*?tamano="menu"[\s\S]*?decorativo[\s\S]*?transicion[\s\S]*?\/>/,
    );
  });

  it('el panel tiene alto máximo y desplazamiento contenido', () => {
    expect(NAV).toContain('max-block-size: min(80dvh');
    expect(NAV).toContain('overscroll-behavior: contain;');
  });

  it('todas las páginas llevan barra, pie y la isla de movimiento', () => {
    expect(BASE).toContain('<Navegacion actual={materiaActual} />');
    expect(BASE).toContain('<Pie />');
    expect(BASE).toContain("import '../islands/movimiento.ts';");
  });
});

describe('pie y preferencias', () => {
  it('las preferencias y el botón de borrar nacen ocultos (sin JS no se ven)', () => {
    expect(PIE).toMatch(/<div[^>]*data-preferencias[^>]*hidden>/);
    expect(PIE).toMatch(/<button[^>]*data-borrar-datos[^>]*hidden>/);
  });

  it('el contacto externo es https y lleva noopener noreferrer', () => {
    expect(PIE).toContain("url.protocol !== 'https:'");
    expect(PIE).toContain('rel="noopener noreferrer"');
  });

  it('el borrado pide confirmación y no se ofrece dentro de un marco (falla cerrado)', () => {
    expect(PREFERENCIAS).toContain('window.confirm(');
    expect(PREFERENCIAS).toMatch(
      /function estaEnmarcada\(\): boolean \{\s*try \{\s*return window\.top !== window\.self;\s*\} catch \{\s*return true;/,
    );
    expect(PREFERENCIAS).toContain('borrar.hidden = estaEnmarcada();');
    expect(PREFERENCIAS).toMatch(/if \(estaEnmarcada\(\)\) return;\s*const seguro/);
  });

  it('la preferencia se guarda y se lee solo con storage.ts', () => {
    expect(PREFERENCIAS).toContain('escribir(CLAVE_MOVIMIENTO, nuevo)');
    expect(MOVIMIENTO).toContain("leer(CLAVE_MOVIMIENTO) === 'reducido'");
  });
});

describe('islas: «reducir movimiento» del sistema y del sitio', () => {
  it('la isla de movimiento salta la transición con la opción del sitio', () => {
    expect(MOVIMIENTO).toContain("window.addEventListener('pageswap', saltarSiReducido);");
    expect(MOVIMIENTO).toContain("window.addEventListener('pagereveal', saltarSiReducido);");
    expect(MOVIMIENTO).toContain('skipTransition()');
  });

  it.each(ISLAS)('$nombre consulta también la opción del sitio', ({ texto }) => {
    expect(texto).toContain("from './movimiento.ts'");
    expect(texto).not.toContain("'(prefers-reduced-motion: reduce)'");
  });

  it.each([
    { nombre: 'movimiento', texto: MOVIMIENTO },
    { nombre: 'preferencias', texto: PREFERENCIAS },
  ])('$nombre no arma HTML ni toca el almacenamiento directamente', ({ texto }) => {
    for (const prohibido of [
      'innerHTML',
      'outerHTML',
      'insertAdjacentHTML',
      'setProperty',
      'localStorage',
      'sessionStorage',
    ]) {
      expect(texto, prohibido).not.toContain(prohibido);
    }
  });
});
