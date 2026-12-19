// Créditos = package.json = licencia que declara cada paquete = docs/LICENSES.md.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { FUENTES, HERRAMIENTAS } from '../src/config/creditos.ts';

const leer = (archivo: string): string => readFileSync(join(process.cwd(), archivo), 'utf8');
const { devDependencies } = JSON.parse(leer('package.json')) as {
  devDependencies: Readonly<Record<string, string>>;
};
const documento = leer('docs/LICENSES.md');
const todos = [...FUENTES, ...HERRAMIENTAS];

describe('créditos', () => {
  it('nombran todas las dependencias directas, una vez cada una', () => {
    expect(todos.map((c) => c.paquete).sort()).toEqual(Object.keys(devDependencies).sort());
  });

  it.each(todos)('$paquete: la licencia es la del paquete y está en LICENSES.md', (c) => {
    const { license } = JSON.parse(leer(`node_modules/${c.paquete}/package.json`)) as {
      license: string;
    };
    expect(c.licencia).toBe(license);
    const fila = documento
      .split('\n')
      .find((l) => l.startsWith('|') && l.includes(`\`${c.paquete}\``));
    expect(fila, 'sin fila en LICENSES.md').toBeDefined();
    expect(fila).toContain(c.licencia);
    expect(fila).toContain(devDependencies[c.paquete] ?? 'sin versión');
  });

  it.each(FUENTES)('$nombre: el aviso de derechos es el de su archivo LICENSE', (f) => {
    expect(leer(`node_modules/${f.paquete}/LICENSE`)).toContain(f.derechos);
  });
});
