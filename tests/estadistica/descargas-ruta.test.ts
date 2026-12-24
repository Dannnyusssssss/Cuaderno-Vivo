// Ruta de descargas de Estadística con el ejercicio de prueba: genera una ruta
// por archivo descargable (script.R y datos), con su contenido tal cual, y se
// detiene ante una carpeta inválida. (En el repositorio aún no hay ejercicios:
// la prueba de dist/ los comprobará cuando los haya.)

import { cpSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  GET,
  getStaticPaths,
} from '../../src/pages/materias/estadistica/descargas/[...archivo].ts';

const FIXTURE = join(import.meta.dirname, '..', 'fixtures', 'r-ejercicios');
const original = process.cwd();
const temporales: string[] = [];

afterEach(() => {
  process.chdir(original);
  for (const t of temporales.splice(0)) rmSync(t, { recursive: true, force: true });
});

type Rutas = Awaited<ReturnType<typeof getStaticPaths>>;
const rutas = (): Rutas => getStaticPaths();

describe('ruta materias/estadistica/descargas', () => {
  it('una ruta por archivo descargable, con su contenido', async () => {
    process.chdir(FIXTURE);
    const lista = rutas();
    expect(lista.map((r) => r.params.archivo)).toEqual([
      '1-1/rango-notas/script.R',
      '1-1/tiempos-espera/script.R',
      '1-1/tiempos-espera/tiempos.csv',
    ]);
    const script = lista[1];
    expect(script?.props.contenido).toMatch(/^# Tiempos de espera/);
    const respuesta = await GET({ props: script?.props } as never);
    expect(await respuesta.text()).toBe(script?.props.contenido);
  });

  it('sin carpeta r/, ninguna ruta', () => {
    const vacia = mkdtempSync(join(tmpdir(), 'cuaderno-r-vacia-'));
    temporales.push(vacia);
    process.chdir(vacia);
    expect(rutas()).toEqual([]);
  });

  it('una carpeta inválida detiene el build', () => {
    const raiz = mkdtempSync(join(tmpdir(), 'cuaderno-r-mala-'));
    temporales.push(raiz);
    cpSync(FIXTURE, raiz, { recursive: true });
    writeFileSync(join(raiz, 'r', 'estadistica', '1-1', 'tiempos-espera', 'notas.txt'), 'x');
    process.chdir(raiz);
    expect(() => rutas()).toThrow(/archivo no permitido «notas\.txt»/);
  });
});
