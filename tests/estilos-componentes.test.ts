// El CSS de los componentes usa los roles de color que miden los tests de
// contraste, y toda variable CSS que se usa está definida en algún lado.

import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PARES_CONTRASTE } from '../src/config/contraste.ts';
import { TAPAS } from '../src/config/tapas.ts';

const SRC = join(import.meta.dirname, '..', 'src');

/** Archivos .astro y .css de src/, con su ruta relativa y su texto. */
function hojas(): { ruta: string; texto: string }[] {
  const lista: { ruta: string; texto: string }[] = [];
  const recorrer = (carpeta: string): void => {
    for (const entrada of readdirSync(carpeta, { withFileTypes: true })) {
      const ruta = join(carpeta, entrada.name);
      if (entrada.isDirectory()) recorrer(ruta);
      else if (/\.(astro|css)$/.test(entrada.name)) {
        lista.push({
          ruta: relative(SRC, ruta).replaceAll('\\', '/'),
          texto: readFileSync(ruta, 'utf8'),
        });
      }
    }
  };
  recorrer(SRC);
  return lista;
}

const HOJAS = hojas();
const leer = (ruta: string): string => HOJAS.find((h) => h.ruta === ruta)?.texto ?? '';

/**
 * Propiedades que escribe el JavaScript de una isla con `style.setProperty` (no
 * tienen declaración en CSS). Hoy, ninguna; el estante de la portada las sumará.
 */
const DEFINIDAS_POR_JS: readonly string[] = [];

describe('roles de color en los componentes', () => {
  it('el botón pinta su fondo con la versión oscura de la tapa (la que mide el contraste)', () => {
    const boton = leer('components/Boton.astro');
    expect(boton).toContain('--fondo-boton: var(--materia-oscuro);');
    expect(boton).toContain('--texto-boton: var(--color-text-light);');
    // El cursor encima mezcla el mismo fondo con ink, como el par «botón al pasar el cursor».
    expect(boton).toMatch(
      /color-mix\(\s*in srgb,\s*var\(--fondo-boton\)\s+var\(--boton-hover-mezcla\),\s*var\(--color-ink\)\s*\)/,
    );
  });

  it('el encabezado del diagrama usa la versión oscura de la tapa (con texto claro encima)', () => {
    expect(leer('components/Uml.astro')).toMatch(
      /\.uml__encabezado\s*\{[^}]*fill: var\(--materia-oscuro\);/,
    );
  });

  it('el fondo de la tapa (--materia a secas) solo lo usa la tapa del cuaderno', () => {
    const usan = HOJAS.filter((h) => h.texto.includes('var(--materia)')).map((h) => h.ruta);
    expect(usan).toEqual(['components/Cuaderno.astro']);
  });

  it('los componentes no usan los tokens de tapa directamente: pasan por --materia*', () => {
    const usan = HOJAS.filter(
      (h) => h.ruta.startsWith('components/') && /var\(--tapa-(?!proporcion)/.test(h.texto),
    ).map((h) => h.ruta);
    expect(usan).toEqual([]);
  });
});

describe('variables CSS', () => {
  it('toda var(--…) usada en src/ está definida (en CSS o por una isla)', () => {
    const definidas = new Set<string>(DEFINIDAS_POR_JS);
    for (const { texto } of HOJAS) {
      for (const m of texto.matchAll(/(--[a-z0-9-]+)\s*:/g)) if (m[1]) definidas.add(m[1]);
    }
    const sinDefinir = HOJAS.flatMap(({ ruta, texto }) =>
      [...texto.matchAll(/var\(\s*(--[a-z0-9-]+)/g)]
        .map((m) => m[1] ?? '')
        .filter((nombre) => !definidas.has(nombre))
        .map((nombre) => `${ruta}: ${nombre}`),
    );
    expect(sinDefinir).toEqual([]);
  });
});

describe('pares de contraste de la paleta', () => {
  it('cada tapa tiene sus cinco usos medidos', () => {
    for (const tapa of TAPAS) {
      const oscuro = `--tapa-${tapa}-oscuro`;
      const sobreInk = `--tapa-${tapa}-sobre-ink`;
      const pares = PARES_CONTRASTE.filter(
        (p) =>
          p.texto === oscuro ||
          p.texto === sobreInk ||
          p.fondo === oscuro ||
          (typeof p.fondo === 'object' && 'mezcla' in p.fondo && p.fondo.mezcla[0] === oscuro),
      );
      const firmas = pares.map((p) =>
        typeof p.fondo === 'string' ? `${p.texto} / ${p.fondo}` : `${p.texto} / mezcla`,
      );
      expect(firmas.sort(), tapa).toEqual(
        [
          `${oscuro} / --color-paper`,
          `${sobreInk} / --color-ink`,
          `${sobreInk} / --color-ink-soft`,
          `--color-text-light / ${oscuro}`,
          '--color-text-light / mezcla',
        ].sort(),
      );
      for (const par of pares) expect(par.minimo, par.uso).toBe(4.5);
    }
  });
});
