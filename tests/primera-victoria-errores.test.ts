// «Primera victoria»: las ramas de error de la validación del build (pendiente
// del Hito 3.2 E, cerrado en el 3.3 D). Cada una detiene el build con el id.

import { describe, expect, it } from 'vitest';
import { PRIMERAS_VICTORIAS } from '../src/engines/escenarios/primera-victoria.ts';
import { generarPasos } from '../src/engines/memoria.ts';
import { leerArchivo } from '../src/lib/ejercicios-cpp.ts';
import { filasDeVictoria, type EntradaVictoria } from '../src/lib/primera-victoria.ts';

const victoria = PRIMERAS_VICTORIAS.punteros;
const { ejercicio, archivo, desde, hasta } = victoria.codigo;
const texto = leerArchivo(ejercicio, archivo);
const BASE: EntradaVictoria<unknown, unknown> = {
  id: 'punteros',
  ejercicio,
  esEjemplo: true,
  texto,
  desde,
  hasta,
  pasos: generarPasos(victoria.escenario),
  textos: victoria.pasos,
};

describe('filasDeVictoria', () => {
  it('con la victoria real: una fila por línea, sin la sangría de main', () => {
    const filas = filasDeVictoria(BASE);
    expect(filas).toHaveLength(hasta - desde + 1);
    expect(filas.map((f) => f.numero)).toEqual(filas.map((_, i) => i + 1));
    const primera = filas[0]?.fragmentos.map((f) => f.texto).join('') ?? '';
    expect(primera).toBe('int x = 5;');
    expect(filas.every((f) => !(f.fragmentos[0]?.texto ?? 'x').startsWith(' '))).toBe(true);
  });

  it('con fin de línea de Windows da lo mismo', () => {
    const conCrlf = filasDeVictoria({ ...BASE, texto: texto.replaceAll('\n', '\r\n') });
    expect(conCrlf.map((f) => f.fragmentos.map((x) => x.texto).join(''))).toEqual(
      filasDeVictoria(BASE).map((f) => f.fragmentos.map((x) => x.texto).join('')),
    );
  });

  it('falla si el ejercicio no es un «ejemplo»', () => {
    expect(() => filasDeVictoria({ ...BASE, esEjemplo: false })).toThrow(
      /PrimeraVictoria «punteros»: .* no es un ejercicio «ejemplo»/,
    );
  });

  it('falla si el tramo sale del archivo o está al revés', () => {
    for (const [d, h] of [
      [0, hasta],
      [desde, 9999],
      [hasta, desde],
      [1.5, hasta],
    ] as const) {
      expect(
        () => filasDeVictoria({ ...BASE, desde: d, hasta: h }),
        `${String(d)}–${String(h)}`,
      ).toThrow(/tramo de código fuera del archivo/);
    }
  });

  it('falla si sobran o faltan pasos del motor o textos', () => {
    expect(() => filasDeVictoria({ ...BASE, pasos: BASE.pasos.slice(1) })).toThrow(
      /hace falta uno de cada por línea/,
    );
    expect(() => filasDeVictoria({ ...BASE, textos: [...BASE.textos, BASE.textos[0]] })).toThrow(
      /hace falta uno de cada por línea/,
    );
  });

  it('falla si el tramo tiene una línea en blanco', () => {
    const lineas = texto.split('\n');
    const conBlanco = [...lineas.slice(0, desde), '', ...lineas.slice(desde)].join('\n');
    expect(() =>
      filasDeVictoria({
        ...BASE,
        texto: conBlanco,
        // El mismo largo de tramo, que ahora incluye la línea en blanco.
      }),
    ).toThrow(/línea en blanco/);
  });
});
