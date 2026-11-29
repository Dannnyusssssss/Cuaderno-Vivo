// Tokenizador de C++: no pierde ni cambia texto y clasifica lo que se resalta.

import { describe, expect, it } from 'vitest';
import { leerArchivo, leerMeta, listarEjercicios } from '../src/lib/ejercicios-cpp.ts';
import { tokenizar, type TipoToken } from '../src/lib/tokenizador-cpp.ts';

const tipos = (codigo: string, tipo: TipoToken) =>
  tokenizar(codigo)
    .filter((t) => t.tipo === tipo)
    .map((t) => t.texto);

describe('tokenizar', () => {
  it('unir los tokens devuelve el código original en cada archivo real', () => {
    for (const ruta of listarEjercicios()) {
      for (const archivo of leerMeta(ruta).archivos) {
        const codigo = leerArchivo(ruta, archivo);
        expect(
          tokenizar(codigo)
            .map((t) => t.texto)
            .join(''),
          `${ruta}/${archivo}`,
        ).toBe(codigo);
      }
    }
  });

  it('palabras clave (incluido NULL) y tipos del curso', () => {
    const codigo = 'Nodo* aux = NULL; int n = 0; bool ok = true; std::string s; const Nodo& r;';
    expect(tipos(codigo, 'palabra-clave')).toEqual(['NULL', 'int', 'bool', 'true', 'const']);
    expect(tipos(codigo, 'tipo')).toEqual(['Nodo', 'std', 'string', 'Nodo']);
    expect(tipos(codigo, 'identificador')).toEqual(['aux', 'n', 'ok', 's', 'r']);
  });

  it('las constantes en MAYÚSCULAS no son tipos', () => {
    expect(tipos('const int MAX = 10;', 'identificador')).toEqual(['MAX']);
  });

  it('comentarios de línea y de bloque, también sin cerrar', () => {
    expect(tipos('x; // hola\ny;', 'comentario')).toEqual(['// hola']);
    expect(tipos('a /* uno\ndos */ b', 'comentario')).toEqual(['/* uno\ndos */']);
    expect(tipos('a /* sin cerrar', 'comentario')).toEqual(['/* sin cerrar']);
  });

  it('cadenas y caracteres con escapes', () => {
    expect(tipos('cout << "dice \\"hola\\"" << \'\\n\';', 'cadena')).toEqual([
      '"dice \\"hola\\""',
      "'\\n'",
    ]);
    // Una cadena sin cerrar termina en el fin de línea.
    expect(tipos('"abierta\nint x;', 'cadena')).toEqual(['"abierta']);
  });

  it('el preprocesador y lo que incluye', () => {
    const codigo = '#include <iostream>\n  #include "Nodo.h"\n#ifndef NODO_H\nint a = b < c > d;';
    expect(tipos(codigo, 'preprocesador')).toEqual(['#include', '#include', '#ifndef']);
    expect(tipos(codigo, 'cadena')).toEqual(['<iostream>', '"Nodo.h"']);
    // Fuera de un #include, < y > son operadores.
    expect(tipos(codigo, 'texto').join('')).toContain(' < ');
  });

  it('un # en medio de la línea no es preprocesador', () => {
    expect(tipos('int a; # b', 'preprocesador')).toEqual([]);
  });

  it('números', () => {
    expect(tipos("x = 42 + 3.14 + 0x1F + 1'000 + .5f;", 'numero')).toEqual([
      '42',
      '3.14',
      '0x1F',
      "1'000",
      '.5f',
    ]);
  });

  it('es lineal: no se cuelga con entradas adversas', () => {
    const inicio = performance.now();
    tokenizar('/*'.repeat(50_000));
    tokenizar('"'.repeat(50_000));
    tokenizar(`#include <${'a'.repeat(50_000)}`);
    // Antes cada «<» sin cerrar buscaba «>» hasta el final del texto: cuadrático.
    tokenizar('#include <\n'.repeat(20_000));
    tokenizar(`#include ${'<'.repeat(50_000)}`);
    tokenizar('a'.repeat(100_000));
    expect(performance.now() - inicio).toBeLessThan(1000);
  });
});
