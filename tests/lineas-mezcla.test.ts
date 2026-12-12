// Cada nombre de línea del motor de mezcla (LINEAS_MEZCLA) apunta a una línea
// real de Mezcla.cpp, dentro del método que corre en ese paso (la pasada, el
// reparto o la mezcla), con el código que dice el nombre. Si el archivo cambia,
// el build se detiene en vez de señalar otra línea.

import { describe, expect, it } from 'vitest';
import {
  ALGORITMOS_MEZCLA,
  EJEMPLOS_MEZCLA,
  LINEAS_MEZCLA,
  pasosMezcla,
} from '../src/engines/mezcla.ts';
import { leerArchivo } from '../src/lib/ejercicios-cpp.ts';
import { ARCHIVO_MEZCLA, RUTA_MEZCLA, lineasDeMezcla } from '../src/lib/lineas-mezcla.ts';
import { codigoSinComentario } from '../src/lib/lineas-ordenamiento.ts';

const texto = leerArchivo(RUTA_MEZCLA, ARCHIVO_MEZCLA);
const lineas = texto.split('\n');

/** Primera y última línea (desde 1) del método cuya cabecera empieza así. */
function metodo(cabecera: string): [number, number] {
  const inicio = lineas.findIndex((l) => l.startsWith(`${cabecera}(`));
  const fin = lineas.findIndex((l, n) => n > inicio && l === '}');
  if (inicio === -1 || fin === -1) throw new Error(`Sin método ${cabecera}`);
  return [inicio + 1, fin + 1];
}

/** En qué método debe estar cada nombre. */
const METODO: Record<string, Record<string, string>> = {
  directa: {
    head: 'int Mezcla::directa',
    t: 'int Mezcla::directa',
    rep: 'void Mezcla::repartirDirecta',
    par: 'void Mezcla::mezclarDirecta',
    f1: 'void Mezcla::mezclarDirecta',
    f2: 'void Mezcla::mezclarDirecta',
    r1: 'void Mezcla::mezclarDirecta',
    r2: 'void Mezcla::mezclarDirecta',
    dup: 'int Mezcla::directa',
    end: 'int Mezcla::directa',
  },
  natural: {
    head: 'int Mezcla::natural',
    do: 'int Mezcla::natural',
    rep: 'void Mezcla::repartirNatural',
    par: 'int Mezcla::mezclarNatural',
    f1: 'int Mezcla::mezclarNatural',
    f2: 'int Mezcla::mezclarNatural',
    r1: 'int Mezcla::mezclarNatural',
    r2: 'int Mezcla::mezclarNatural',
    cuenta: 'int Mezcla::natural',
    end: 'int Mezcla::natural',
  },
};

describe('líneas de Mezcla.cpp para el motor de mezcla', () => {
  it.each(ALGORITMOS_MEZCLA)('%s: un nombre del motor, una línea de su método', (alg) => {
    const resultado = lineasDeMezcla(alg);
    expect(resultado.map((l) => l.nombre)).toEqual([...LINEAS_MEZCLA[alg]]);
    for (const l of resultado) {
      const cabecera = METODO[alg]?.[l.nombre];
      expect(cabecera, l.nombre).toBeDefined();
      const [desde, hasta] = metodo(cabecera ?? '');
      expect(l.numero, l.nombre).toBeGreaterThanOrEqual(desde);
      expect(l.numero, l.nombre).toBeLessThanOrEqual(hasta);
      expect(l.punteros, l.nombre).toBe(codigoSinComentario(lineas[l.numero - 1] ?? ''));
      expect(l.punteros).not.toContain('//');
      // Ninguna de estas líneas usa aritmética de punteros: las dos vistas coinciden.
      expect(l.corchetes).toBe(l.punteros);
    }
    expect(resultado[0]?.numero).toBe(metodo(`int Mezcla::${alg}`)[0]);
  });

  it('nombres distintos señalan líneas distintas, salvo t y dup: t *= 2 corre en la cabecera del for', () => {
    const directa = lineasDeMezcla('directa');
    const t = directa.find((l) => l.nombre === 't');
    expect(directa.find((l) => l.nombre === 'dup')?.numero).toBe(t?.numero);
    expect(t?.punteros).toContain('t *= 2');
    for (const alg of ALGORITMOS_MEZCLA) {
      const numeros = lineasDeMezcla(alg)
        .filter((l) => l.nombre !== 'dup')
        .map((l) => l.numero);
      expect(new Set(numeros).size, alg).toBe(numeros.length);
    }
  });

  it('las líneas clave dicen lo que hacen', () => {
    for (const alg of ALGORITMOS_MEZCLA) {
      const de = (nombre: string) => lineasDeMezcla(alg).find((l) => l.nombre === nombre);
      expect(de('rep')?.punteros).toBe('while (f >> x) {');
      expect(de('f1')?.punteros).toBe('f << a << " ";');
      expect(de('f2')?.punteros).toBe('f << b << " ";');
      expect(de('end')?.punteros).toBe('return pasadas;');
      // La copia del resto viene después de la comparación, en su propio while.
      expect(de('r1')?.numero).toBeGreaterThan(de('f2')?.numero ?? Infinity);
      expect(lineas[(de('r1')?.numero ?? 0) - 2]).toMatch(/while \((hayA && i < t|!finA)\)/);
      expect(lineas[(de('r2')?.numero ?? 0) - 2]).toMatch(/while \((hayB && j < t|!finB)\)/);
      // La comparación es la línea de arriba de f1.
      expect(lineas[(de('f1')?.numero ?? 0) - 2]?.trim()).toBe('if (a <= b) {');
    }
    const directa = lineasDeMezcla('directa');
    expect(directa.find((l) => l.nombre === 't')?.punteros).toBe(
      'for (int t = 1; t < n; t *= 2) {',
    );
    const natural = lineasDeMezcla('natural');
    expect(natural.find((l) => l.nombre === 'cuenta')?.punteros).toBe('} while (tramos > 1);');
    expect(natural.find((l) => l.nombre === 'par')?.punteros).toBe('tramos++;');
  });

  it('cada paso de los ejemplos (y de un número solo) tiene su línea', () => {
    for (const alg of ALGORITMOS_MEZCLA) {
      const nombres = new Set(lineasDeMezcla(alg).map((l) => l.nombre));
      for (const valores of [...EJEMPLOS_MEZCLA[alg].map((e) => e.valores), [7]]) {
        for (const p of pasosMezcla(alg, valores)) expect(nombres.has(p.linea)).toBe(true);
      }
    }
  });

  it('si el código cambia, se detiene en vez de señalar otra línea', () => {
    const cambiado = texto.replace('    do {', '    do{');
    expect(() => lineasDeMezcla('natural', cambiado)).toThrow(/«do»/);
    const repetido = texto.replace('        tramos++;', '        tramos++;\n        tramos++;');
    expect(() => lineasDeMezcla('natural', repetido)).toThrow(/«par»/);
    const sinResto = texto.replace(
      /( {8}while \(hayA && i < t\) \{[^}]*?)f << a << " ";/,
      '$1f << a << "\\n";',
    );
    expect(sinResto).not.toBe(texto);
    // Sin la 2.ª escritura, ya la 1.ª («f1») se detiene: deben ser exactamente 2.
    expect(() => lineasDeMezcla('directa', sinResto)).toThrow(/«f1».*2 veces.*aparece 1/);
    // Una tercera escritura de F1 en mezclarDirecta: «r1» (la 2.ª) ya no es segura.
    const tercera = texto.replace(
      /( {8}while \(hayA && i < t\) \{[^}]*?f << a << " ";)/,
      '$1\n            f << a << " ";',
    );
    expect(tercera).not.toBe(texto);
    expect(() => lineasDeMezcla('directa', tercera)).toThrow(/«f1».*2 veces.*aparece 3/);
    const sinMetodo = texto.replace('void Mezcla::repartirNatural(', 'void Mezcla::repartirX(');
    expect(() => lineasDeMezcla('natural', sinMetodo)).toThrow(/método/);
  });
});
