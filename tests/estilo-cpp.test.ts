// Reglas del C++ del curso (DOMAIN.md §7) que el compilador no comprueba:
// se revisan en cada archivo de cada ejercicio de cpp/.

import { describe, expect, it } from 'vitest';
import { leerArchivo, leerMeta, listarEjercicios } from '../src/lib/ejercicios-cpp.ts';
import { lexemas } from '../src/lib/uml.ts';

const ejercicios = listarEjercicios();
const archivos = ejercicios.flatMap((ruta) =>
  leerMeta(ruta).archivos.map((archivo) => ({ ruta, archivo, codigo: leerArchivo(ruta, archivo) })),
);

/** Cabeceras permitidas (biblioteca estándar básica). */
const CABECERAS = new Set(['iostream', 'fstream', 'string', 'cstddef', 'iomanip', 'cstdlib']);

describe('estilo del C++ del curso', () => {
  it('hay archivos que revisar', () => {
    expect(archivos.length).toBeGreaterThan(0);
  });

  it('cada .h tiene guardas #ifndef / #define / #endif con el mismo nombre', () => {
    for (const { ruta, archivo, codigo } of archivos.filter((a) => a.archivo.endsWith('.h'))) {
      const lineas = codigo
        .split('\n')
        .map((l) => l.trim())
        .filter((l) => l !== '');
      const guarda = /^#ifndef ([A-Z][A-Z0-9_]*)$/.exec(lineas[0] ?? '')?.[1];
      expect(guarda, `${ruta}/${archivo}`).toBeDefined();
      expect(lineas[1], `${ruta}/${archivo}`).toBe(`#define ${guarda ?? ''}`);
      expect(lineas[lineas.length - 1], `${ruta}/${archivo}`).toBe('#endif');
    }
  });

  it('ningún .h usa «using namespace»', () => {
    for (const { ruta, archivo, codigo } of archivos.filter((a) => a.archivo.endsWith('.h'))) {
      const piezas = lexemas(codigo);
      const usa = piezas.some((p, i) => p === 'using' && piezas[i + 1] === 'namespace');
      expect(usa, `${ruta}/${archivo}`).toBe(false);
    }
  });

  it('se usa NULL, no nullptr (en la Unidad 0 se explica nullptr)', () => {
    for (const { ruta, archivo, codigo } of archivos) {
      expect(lexemas(codigo).includes('nullptr'), `${ruta}/${archivo}`).toBe(false);
    }
  });

  it('solo cabeceras de la biblioteca básica (sin bits/stdc++.h ni contenedores de la STL)', () => {
    for (const { ruta, archivo, codigo } of archivos) {
      for (const linea of codigo.split('\n')) {
        const sistema = /^\s*#\s*include\s*<([^>]+)>/.exec(linea)?.[1];
        if (sistema !== undefined)
          expect(CABECERAS.has(sistema), `${ruta}/${archivo}: <${sistema}>`).toBe(true);
      }
    }
  });

  it('los textos de consola no llevan tildes ni ñ (se verían mal en la consola de Windows)', () => {
    const conTilde = /[áéíóúÁÉÍÓÚñÑüÜ¿¡]/;
    for (const { ruta, archivo, codigo } of archivos.filter((a) => a.archivo.endsWith('.cpp'))) {
      // Solo las cadenas: los comentarios sí pueden llevar tildes.
      const cadenas = codigo.match(/"(?:[^"\\\n]|\\.)*"/g) ?? [];
      for (const cadena of cadenas)
        expect(conTilde.test(cadena), `${ruta}/${archivo}: ${cadena}`).toBe(false);
    }
  });
});
