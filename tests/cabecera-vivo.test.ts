// Cabecera del bloque vivo (DESIGN.md §2, «Superficies y memoria»): la banda y su
// etiqueta salen de la tapa de cada materia con color-mix en materias.css. Se
// miden las 12 tapas en claro y en el papel de noche, con las mismas mezclas
// que escribe el CSS (si cambian las proporciones, este test lo nota).

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { NOMBRE_TAPA, TAPAS } from '../src/config/tapas.ts';
import { contraste, type Rgb } from '../src/lib/contraste.ts';
import { mezclarRgb, resolverFondo, variablesCss, variablesNoche } from '../src/lib/tokens-css.ts';

const claro = variablesCss(readFileSync('src/styles/tokens.css', 'utf8'));
const noche = variablesNoche(claro, readFileSync('src/styles/base.css', 'utf8'));
const materias = readFileSync('src/styles/materias.css', 'utf8');

const BANDA = Number(
  /--materia-cabecera:\s*color-mix\(in srgb, var\(--materia-sobre-ink\) (\d+)%, var\(--color-surface\)\)/.exec(
    materias,
  )?.[1],
);
const ETIQUETA = Number(
  /--materia-cabecera-texto:\s*color-mix\(in srgb, var\(--materia-texto\) (\d+)%, var\(--color-text-dark\)\)/.exec(
    materias,
  )?.[1],
);

const color = (vars: ReadonlyMap<string, string>, token: string): Rgb => resolverFondo(vars, token);

describe('cabecera del bloque vivo', () => {
  it('materias.css mezcla la banda al 14 % y la etiqueta al 70 % (DESIGN.md)', () => {
    expect(BANDA).toBe(14);
    expect(ETIQUETA).toBe(70);
  });

  for (const [modo, vars, textoMateria] of [
    ['claro', claro, 'oscuro'],
    ['noche', noche, 'sobre-ink'],
  ] as const) {
    it.each([...TAPAS])(`${modo}: tapa %s`, (tapa) => {
      const banda = mezclarRgb(
        color(vars, `--tapa-${tapa}-sobre-ink`),
        BANDA,
        color(vars, '--color-surface'),
      );
      const etiqueta = mezclarRgb(
        color(vars, `--tapa-${tapa}-${textoMateria}`),
        ETIQUETA,
        color(vars, '--color-text-dark'),
      );
      const nombre = NOMBRE_TAPA[tapa];
      // Etiqueta sobre la banda (DESIGN.md: ≥ 5,5:1) y sobre el panel (la pausa del simulador).
      expect(contraste(etiqueta, banda), `${nombre}: etiqueta`).toBeGreaterThanOrEqual(5.5);
      expect(
        contraste(etiqueta, color(vars, '--color-panel')),
        `${nombre}: etiqueta sobre el panel`,
      ).toBeGreaterThanOrEqual(4.5);
      // Notas de los bloques del Hito 6 en el color de la etiqueta: «1.ª prueba · ocupada»
      // de la tabla hash y el rótulo del pivote, sobre la tarjeta (surface).
      expect(
        contraste(etiqueta, color(vars, '--color-surface')),
        `${nombre}: nota sobre la tarjeta`,
      ).toBeGreaterThanOrEqual(4.5);
      // El título va en text-dark sobre la banda.
      expect(
        contraste(color(vars, '--color-text-dark'), banda),
        `${nombre}: título`,
      ).toBeGreaterThanOrEqual(4.5);
    });
  }
});
