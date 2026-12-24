// Las islas corren en el navegador: siguiendo sus imports (sin contar los de
// solo tipos) no pueden llegar a un módulo que use node:fs u otro módulo de
// Node. Lo que lee archivos del repo (ejercicios-cpp.ts, lineas-arboles.ts,
// lineas-grafos.ts…) es solo para el build; la isla usa los nombres de un
// módulo aparte (vista-arbol.ts, nombres-grafo.ts). Un import relativo que la
// guardia no sabe seguir también falla, para que nada quede sin mirar.

import { readFileSync, readdirSync } from 'node:fs';
import { builtinModules } from 'node:module';
import { dirname, join, relative, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const RAIZ = resolve(import.meta.dirname, '..');
const ISLAS = join(RAIZ, 'src', 'islands');

/** Comentarios fuera; las cadenas se quedan (un «/*» dentro de una cadena no corta nada). */
const sinComentarios = (texto: string) =>
  texto.replace(
    /'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g,
    (m) => (m.startsWith('/') ? '' : m),
  );

/** Los imports de valor de un módulo (no los `import type` ni `export type`). */
function importsDe(texto: string): string[] {
  const limpio = sinComentarios(texto);
  const fuera: string[] = [];
  const patron =
    /^\s*(?:import|export)\s+(?!type\b)[^;]*?\bfrom\s+['"]([^'"]+)['"]|\bimport\(\s*['"]([^'"]+)['"]\s*\)|^\s*import\s+['"]([^'"]+)['"]/gm;
  for (const m of limpio.matchAll(patron)) fuera.push(m[1] ?? m[2] ?? m[3] ?? '');
  return fuera;
}

const DE_NODE = new Set(builtinModules);
/** Lo que se importa sin ser código: estilos, datos e imágenes. */
const SIN_CODIGO = /\.(css|json|svg|webp|png)$/;

/**
 * El camino de la isla a un módulo de Node (o a un import relativo que no se
 * sabe seguir), o null si no hay.
 */
function problema(isla: string): string[] | null {
  const visto = new Set<string>();
  const pendientes: { archivo: string; camino: string[] }[] = [{ archivo: isla, camino: [isla] }];
  while (pendientes.length > 0) {
    const actual = pendientes.shift();
    if (actual === undefined) break;
    if (visto.has(actual.archivo)) continue;
    visto.add(actual.archivo);
    for (const destino of importsDe(readFileSync(actual.archivo, 'utf8'))) {
      if (destino.startsWith('node:') || DE_NODE.has(destino.split('/')[0] ?? ''))
        return [...actual.camino, destino];
      // Un paquete de npm que no es de Node (astro/zod…): lo empaqueta Vite.
      if (!destino.startsWith('.')) continue;
      if (SIN_CODIGO.test(destino)) continue;
      if (!/\.(ts|js|mjs)$/.test(destino)) return [...actual.camino, `${destino} (sin seguir)`];
      const archivo = resolve(dirname(actual.archivo), destino);
      pendientes.push({ archivo, camino: [...actual.camino, archivo] });
    }
  }
  return null;
}

describe('importsDe: qué cuenta como import de valor', () => {
  it('cada forma de import y export con «from», el dinámico y el de efecto', () => {
    const texto = [
      'import { a,',
      "  b } from './multilinea.ts';",
      "import * as todo from './estrella.ts';",
      "import x, { type T, y } from './mezcla.ts';",
      "export * from './reexporta.ts';",
      "export { z } from './reexporta-uno.ts';",
      "const m = await import('./dinamico.ts');",
      "import './estilos.css';",
      "import fs from 'fs';",
    ].join('\n');
    expect(importsDe(texto)).toEqual([
      './multilinea.ts',
      './estrella.ts',
      './mezcla.ts',
      './reexporta.ts',
      './reexporta-uno.ts',
      './dinamico.ts',
      './estilos.css',
      'fs',
    ]);
  });

  it('los de solo tipos y los comentados no cuentan; una cadena con «/*» no corta nada', () => {
    const texto = [
      "import type { A } from './tipos.ts';",
      "export type { B } from './mas-tipos.ts';",
      "// import { c } from 'node:fs';",
      "/* import { d } from 'node:path'; */",
      "const patron = '/*';",
      "import { e } from 'node:os';",
    ].join('\n');
    expect(importsDe(texto)).toEqual(['node:os']);
  });
});

describe('las islas no importan módulos de Node', () => {
  const islas = readdirSync(ISLAS, { recursive: true, encoding: 'utf8' })
    .filter((f) => f.endsWith('.ts'))
    .map((f) => join(ISLAS, f));

  it('hay islas que revisar', () => {
    expect(islas.length).toBeGreaterThan(10);
  });

  it.each(islas.map((i) => [relative(RAIZ, i), i]))('%s', (_nombre, isla) => {
    const camino = problema(isla);
    expect(camino?.map((x) => (x.startsWith(RAIZ) ? relative(RAIZ, x) : x)) ?? null).toBeNull();
  });

  // Motores que ya están listos para una isla, aunque ninguna los importe todavía.
  it.each(['cambio-monedas.ts', 'arbol-cambio.ts', 'escenarios/cambio.ts'])(
    'engines/%s',
    (motor) => {
      expect(problema(join(RAIZ, 'src', 'engines', motor))).toBeNull();
    },
  );

  it('la guardia caza un import de Node a través de otro módulo', () => {
    // lineas-grafos.ts lee el .cpp con ejercicios-cpp.ts (node:fs).
    const camino = problema(join(RAIZ, 'src', 'lib', 'lineas-grafos.ts'));
    expect(camino?.at(-1)).toMatch(/^node:/);
    expect(camino?.some((x) => x.endsWith('ejercicios-cpp.ts'))).toBe(true);
  });
});
