// La hoja de índices versionada debe coincidir con el generador.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SITE } from '../src/config/site.ts';
import { cssIndicesEstante } from '../src/lib/estante-indices.ts';

const hoja = readFileSync('src/styles/estante-indices.css', 'utf8');
const max = SITE.maxMaterias;

describe('índices del estante', () => {
  it('la hoja versionada es idéntica a la generada', () => {
    expect(hoja, 'Hoja desactualizada: corre `npm run gen:estante`.').toBe(cssIndicesEstante(max));
  });

  it('tiene exactamente max reglas de --i y de --n', () => {
    expect(hoja.match(/--i: \d+;/g)).toHaveLength(max);
    expect(hoja.match(/--n: \d+;/g)).toHaveLength(max);
  });

  it('cubre los bordes 0 y max-1, y 1 y max', () => {
    expect(hoja).toContain(".estante__item[data-i='0'] {\n  --i: 0;\n}");
    expect(hoja).toContain(
      `.estante__item[data-i='${String(max - 1)}'] {\n  --i: ${String(max - 1)};\n}`,
    );
    expect(hoja).not.toContain(`data-i='${String(max)}'`);
    expect(hoja).toContain(".estante__fila[data-n='1'] {\n  --n: 1;\n}");
    expect(hoja).toContain(`.estante__fila[data-n='${String(max)}'] {\n  --n: ${String(max)};\n}`);
    expect(hoja).not.toContain("data-n='0'");
  });

  it('termina en un solo salto de línea', () => {
    expect(hoja.endsWith('}\n')).toBe(true);
  });

  it('el tope cubre las materias visibles', () => {
    expect(max).toBeGreaterThanOrEqual(SITE.materiasVisibles.length);
  });

  it('rechaza un max inválido', () => {
    for (const malo of [0, -1, 201, 2.5, Number.NaN]) {
      expect(() => cssIndicesEstante(malo)).toThrow(/entero entre 1 y 200/);
    }
  });
});
