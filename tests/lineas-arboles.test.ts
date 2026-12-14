// Cada nombre de línea de los motores de árboles (LINEAS_ABB, LINEAS_AVL y
// LINEAS_ARBOL_B) apunta a una línea real de ABB.cpp, AVL.cpp o ArbolB.cpp,
// dentro de su método, con el código que dice el nombre. Si el archivo cambia y
// una línea falta o se repite, el build se detiene en vez de señalar otra línea.

import { describe, expect, it } from 'vitest';
import { EJEMPLOS_ABB } from '../src/engines/abb.ts';
import { EJEMPLOS_ARBOL_B, pasosArbolB } from '../src/engines/arbol-b.ts';
import { EJEMPLOS_AVL } from '../src/engines/avl.ts';
import { leerArchivo } from '../src/lib/ejercicios-cpp.ts';
import {
  ARBOLES_CON_CPP,
  ARCHIVO_ARBOL,
  RUTA_ARBOL,
  lineasDeArbol,
  nombresDeArbol,
  type ArbolConCpp,
} from '../src/lib/lineas-arboles.ts';
import { codigoSinComentario } from '../src/lib/lineas-ordenamiento.ts';
import { NOMBRES_LINEA, pasosBinario } from '../src/lib/vista-arbol.ts';

const texto = (a: ArbolConCpp) => leerArchivo(RUTA_ARBOL[a], ARCHIVO_ARBOL[a]);
const numero = (a: ArbolConCpp, nombre: string) =>
  lineasDeArbol(a).find((l) => l.nombre === nombre)?.numero;

describe('líneas de ABB.cpp, AVL.cpp y ArbolB.cpp para los motores de árboles', () => {
  it.each(ARBOLES_CON_CPP)('%s: un nombre del motor, una línea distinta de su archivo', (a) => {
    const resultado = lineasDeArbol(a);
    expect(resultado.map((l) => l.nombre)).toEqual([...nombresDeArbol(a)]);
    const lineas = texto(a).replace(/\r\n?/g, '\n').split('\n');
    for (const l of resultado) {
      expect(l.punteros, l.nombre).toBe(codigoSinComentario(lineas[l.numero - 1] ?? ''));
      expect(l.punteros, l.nombre).not.toBe('');
      expect(l.punteros).not.toContain('//');
      // Sin aritmética de punteros en estas líneas: las dos vistas dicen lo mismo.
      expect(l.corchetes, l.nombre).toBe(l.punteros);
    }
    const numeros = resultado.map((l) => l.numero);
    expect(new Set(numeros).size).toBe(numeros.length);
  });

  it('los nombres son los del motor (el B+ no tiene programa)', () => {
    expect(nombresDeArbol('abb')).toEqual(NOMBRES_LINEA.abb);
    expect(nombresDeArbol('avl')).toEqual(NOMBRES_LINEA.avl);
    expect(nombresDeArbol('arbol-b')).toEqual(NOMBRES_LINEA.b);
    expect(NOMBRES_LINEA.bmas).toEqual([]);
    expect(NOMBRES_LINEA.abb).toContain('insertar.menor');
    expect(NOMBRES_LINEA.avl).toContain('balancear.rotIzqDer');
    expect(NOMBRES_LINEA.b).toContain('eliminar.fusionIzq');
  });

  it('cada nombre está en el método que dice, con el código que dice', () => {
    // ABB: el caso de dos hijos copia el sucesor y lo quita del subárbol derecho.
    expect(numero('abb', 'insertar.crea')).toBe(17);
    expect(numero('abb', 'eliminar.minimo')).toBe(63);
    expect(numero('abb', 'eliminar.copia')).toBe(64);
    expect(numero('abb', 'eliminar.quitaSucesor')).toBe(65);
    // Recorridos: el cout de cada uno, no el de otro recorrido.
    expect(numero('abb', 'preorden.escribe')).toBe(73);
    expect(numero('abb', 'inorden.escribe')).toBe(82);
    expect(numero('abb', 'postorden.escribe')).toBe(91);
    expect(numero('abb', 'niveles.escribe')).toBe(98);
    // AVL: las dos rotaciones de cada lado, el codo primero.
    expect(numero('avl', 'balancear.fe')).toBe(49);
    expect(numero('avl', 'balancear.rotIzqDer')).toBe(52);
    expect(numero('avl', 'balancear.rotDer')).toBe(53);
    expect(numero('avl', 'balancear.rotDerIzq')).toBe(57);
    expect(numero('avl', 'balancear.rotIzq')).toBe(58);
    expect(numero('avl', 'balancear.revisa')).toBe(115);
    // ArbolB: el return false de «ya está» y no el de «no se desborda».
    expect(numero('arbol-b', 'insertar.repetida')).toBe(21);
    expect(numero('arbol-b', 'insertar.desborde')).toBe(47);
    expect(numero('arbol-b', 'insertar.nuevaRaiz')).toBe(200);
    expect(numero('arbol-b', 'eliminar.noEsta')).toBe(98);
    expect(numero('arbol-b', 'eliminar.fusionIzq')).toBe(114);
    expect(numero('arbol-b', 'eliminar.fusionDer')).toBe(116);
    expect(numero('arbol-b', 'eliminar.raizVacia')).toBe(212);
  });

  it('cada línea que nombra un paso de los ejemplos tiene su línea (y los resúmenes, ninguna)', () => {
    const casos: [ArbolConCpp, (string | null)[]][] = [
      [
        'abb',
        EJEMPLOS_ABB.flatMap((e) =>
          pasosBinario('abb', e.claves, e.operaciones).map((p) => p.linea),
        ),
      ],
      [
        'avl',
        EJEMPLOS_AVL.flatMap((e) =>
          pasosBinario('avl', e.claves, e.operaciones).map((p) => p.linea),
        ),
      ],
      [
        'arbol-b',
        EJEMPLOS_ARBOL_B.flatMap((e) =>
          pasosArbolB(e.m, e.claves, e.operaciones).map((p) => p.linea),
        ),
      ],
    ];
    for (const [a, usadas] of casos) {
      const nombres = new Set(lineasDeArbol(a).map((l) => l.nombre));
      for (const l of usadas) if (l !== null) expect(nombres.has(l), `${a}: ${l}`).toBe(true);
      expect(usadas.some((l) => l === null)).toBe(true);
    }
  });
});

describe('si el .cpp cambia, el build se detiene', () => {
  const lineas = (a: ArbolConCpp) => texto(a).replace(/\r\n?/g, '\n').split('\n');

  it('una línea que falta', () => {
    const sin = lineas('abb').filter((l) => !l.includes('r->setDato(suc->getDato());'));
    expect(() => lineasDeArbol('abb', sin.join('\n'))).toThrow(
      /ABB\.cpp: «eliminar\.copia» busca «r->setDato\(suc->getDato\(\)\);» una sola vez .* aparece 0/,
    );
  });

  it('una línea que se repite en su método', () => {
    const doble = lineas('avl').flatMap((l) => (l.trim() === 'int f = fe(n);' ? [l, l] : [l]));
    expect(() => lineasDeArbol('avl', doble.join('\n'))).toThrow(/«balancear\.fe» .* aparece 2/);
  });

  it('el return false; repetido se distingue por la línea de encima, y sin ella falla', () => {
    const otraEncima = lineas('arbol-b').map((l) =>
      l.includes('if (i < p->getN() && p->getClave(i) == x)') && l.includes('    if')
        ? l.replace('== x)', '== x )')
        : l,
    );
    expect(() => lineasDeArbol('arbol-b', otraEncima.join('\n'))).toThrow(/insertar\.repetida/);
  });

  it('una cabecera que falta o se repite', () => {
    const sinBalancear = lineas('avl').map((l) =>
      l === 'NodoAVL* AVL::balancear(NodoAVL* n) {' ? 'NodoAVL* AVL::equilibrar(NodoAVL* n) {' : l,
    );
    expect(() => lineasDeArbol('avl', sinBalancear.join('\n'))).toThrow(/aparece 0 veces/);
    const repetida = [...lineas('abb'), 'void ABB::inorden(NodoArbol* r) const {', '}'];
    expect(() => lineasDeArbol('abb', repetida.join('\n'))).toThrow(/aparece 2 veces/);
  });

  it('el código movido a otro método no cuenta', () => {
    // El cout de preorden se lleva a postorden: preorden se queda sin su línea.
    const movido = lineas('abb').filter((l, n, todas) => {
      const previa =
        todas
          .slice(0, n)
          .reverse()
          .find((x) => /^\S/.test(x)) ?? '';
      return !(previa.startsWith('void ABB::preorden(NodoArbol* r)') && l.includes('cout <<'));
    });
    expect(() => lineasDeArbol('abb', movido.join('\n'))).toThrow(/preorden\.escribe/);
  });

  it('con CRLF da los mismos números', () => {
    expect(lineasDeArbol('arbol-b', lineas('arbol-b').join('\r\n'))).toEqual(
      lineasDeArbol('arbol-b'),
    );
  });
});
