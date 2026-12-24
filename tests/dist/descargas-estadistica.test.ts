// Descargas de los ejercicios de R de Estadística en dist/: están exactamente los
// archivos descargables de r/estadistica/, idénticos byte a byte, y nada más.

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { listarArchivos } from '../../scripts/lib/dist.ts';
import {
  archivosDescargables,
  carpetaR,
  listarEjerciciosR,
} from '../../src/lib/estadistica/ejercicios-r.ts';

const DIST = join(process.cwd(), 'dist');
const BASE = 'materias/estadistica/descargas/';

describe('descargas de los ejercicios de R', () => {
  it('cada archivo descargable está, idéntico, y no hay otros', () => {
    const publicados = existsSync(DIST)
      ? listarArchivos(DIST).filter((a) => a.startsWith(BASE))
      : [];
    const esperados = new Map<string, Buffer>();
    for (const ejercicio of listarEjerciciosR()) {
      for (const archivo of archivosDescargables(ejercicio)) {
        const relativa = `${BASE}${ejercicio.slice('estadistica/'.length)}/${archivo}`;
        esperados.set(relativa, readFileSync(join(carpetaR(), ejercicio, archivo)));
      }
    }
    expect([...publicados].sort()).toEqual([...esperados.keys()].sort());
    for (const [ruta, contenido] of esperados) {
      expect(readFileSync(join(DIST, ruta)), ruta).toEqual(contenido);
    }
  });

  it('ni salida.txt ni meta.json se publican', () => {
    const publicados = existsSync(DIST) ? listarArchivos(DIST) : [];
    expect(
      publicados.filter((a) => a.startsWith(BASE) && /(salida\.txt|meta\.json)$/.test(a)),
    ).toEqual([]);
  });
});
