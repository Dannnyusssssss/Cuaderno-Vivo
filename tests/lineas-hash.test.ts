// Cada nombre de línea del motor de la tabla hash (LINEAS_HASH) apunta a una línea
// real de TablaHash.cpp (encadenamiento) o TablaLineal.cpp (sondeo lineal), dentro
// de su método, con el código que dice el nombre. Si el archivo cambia, el build
// se detiene en vez de señalar otra línea.

import { describe, expect, it } from 'vitest';
import { EJEMPLO_HASH, LINEAS_HASH, METODOS_HASH, pasosHash } from '../src/engines/hash.ts';
import { leerArchivo } from '../src/lib/ejercicios-cpp.ts';
import { ARCHIVO_HASH, RUTA_HASH, lineasDeHash } from '../src/lib/lineas-hash.ts';
import { codigoSinComentario } from '../src/lib/lineas-ordenamiento.ts';
import { EJEMPLOS_HASH } from '../src/lib/vista-hash.ts';

const texto = {
  encadenamiento: leerArchivo(RUTA_HASH, ARCHIVO_HASH.encadenamiento),
  sondeo: leerArchivo(RUTA_HASH, ARCHIVO_HASH.sondeo),
};
const lineasDe = (metodo: keyof typeof texto) => texto[metodo].split('\n');

/** Primera y última línea (desde 1) del método `Clase::funcion(`. */
function metodo(archivo: keyof typeof texto, cabecera: string): [number, number] {
  const lineas = lineasDe(archivo);
  const inicio = lineas.findIndex((l) => /^\S/.test(l) && l.includes(cabecera));
  const fin = lineas.findIndex((l, n) => n > inicio && l.trimEnd() === '}');
  if (inicio === -1 || fin === -1) throw new Error(`Sin método ${cabecera}`);
  return [inicio + 1, fin + 1];
}

const de = (m: keyof typeof texto, nombre: string) =>
  lineasDeHash(m).find((l) => l.nombre === nombre);

describe('líneas de TablaHash.cpp y TablaLineal.cpp para el motor de la tabla hash', () => {
  it.each(METODOS_HASH)('%s: un nombre del motor, una línea distinta de su archivo', (m) => {
    const resultado = lineasDeHash(m);
    expect(resultado.map((l) => l.nombre)).toEqual([...LINEAS_HASH[m]]);
    const lineas = lineasDe(m);
    for (const l of resultado) {
      expect(l.punteros, l.nombre).toBe(codigoSinComentario(lineas[l.numero - 1] ?? ''));
      expect(l.punteros).not.toContain('//');
    }
    const numeros = resultado.map((l) => l.numero);
    expect(new Set(numeros).size).toBe(numeros.length);
  });

  it('encadenamiento: cada línea en su método y en las dos notaciones', () => {
    const dentro = (nombre: string, cabecera: string) => {
      const [desde, hasta] = metodo('encadenamiento', cabecera);
      const numero = de('encadenamiento', nombre)?.numero ?? 0;
      expect(numero, nombre).toBeGreaterThan(desde);
      expect(numero, nombre).toBeLessThan(hasta);
    };
    dentro('vacia', 'TablaHash::TablaHash(');
    for (const n of ['hash', 'enlaza']) dentro(n, 'TablaHash::insertar(');
    for (const n of ['busca', 'avanza', 'ret', 'fin']) dentro(n, 'TablaHash::buscar(');
    expect(de('encadenamiento', 'vacia')).toMatchObject({
      punteros: '*(tabla + i) = NULL;',
      corchetes: 'tabla[i] = NULL;',
    });
    // El nodo nuevo queda en la cabeza justo después de enganchar el resto.
    const enlaza = de('encadenamiento', 'enlaza');
    expect(enlaza).toMatchObject({
      punteros: '*(tabla + pos) = nuevo;',
      corchetes: 'tabla[pos] = nuevo;',
    });
    expect(codigoSinComentario(lineasDe('encadenamiento')[(enlaza?.numero ?? 0) - 2] ?? '')).toBe(
      'nuevo->setSig(*(tabla + pos));',
    );
    expect(de('encadenamiento', 'busca')?.corchetes).toBe('Nodo* aux = tabla[hash(x)];');
    expect(de('encadenamiento', 'avanza')?.punteros).toBe('aux = aux->getSig();');
    expect(de('encadenamiento', 'ret')?.punteros).toBe('return true;');
    expect(de('encadenamiento', 'fin')?.punteros).toBe('return false;');
  });

  it('sondeo lineal: los dos return -1; de buscar, cada uno en su sitio', () => {
    const [desde, hasta] = metodo('sondeo', 'TablaLineal::buscar(');
    const lineas = lineasDe('sondeo');
    const vacio = de('sondeo', 'vacio');
    const fin = de('sondeo', 'fin');
    expect(vacio?.punteros).toBe('return -1;');
    expect(fin?.punteros).toBe('return -1;');
    // El de la casilla libre va bajo su if; el de toda la tabla, al final, fuera del for.
    expect(codigoSinComentario(lineas[(vacio?.numero ?? 0) - 2] ?? '')).toBe(
      'if (*(tabla + pos) == -1)',
    );
    expect(fin?.numero).toBe(hasta - 1);
    for (const l of [vacio, fin, de('sondeo', 'busca'), de('sondeo', 'salta')]) {
      expect(l?.numero).toBeGreaterThan(desde);
      expect(l?.numero).toBeLessThan(hasta);
    }
    // Las de insertar, en insertar (el mismo int pos = hash(x); y pos = (pos + 1) % m;).
    const [ini, finIns] = metodo('sondeo', 'TablaLineal::insertar(');
    for (const n of ['hash', 'sigue', 'guarda', 'llena']) {
      expect(de('sondeo', n)?.numero, n).toBeGreaterThan(ini);
      expect(de('sondeo', n)?.numero, n).toBeLessThan(finIns);
    }
    expect(de('sondeo', 'guarda')).toMatchObject({
      punteros: '*(tabla + pos) = x;',
      corchetes: 'tabla[pos] = x;',
    });
    expect(de('sondeo', 'hash')?.numero).not.toBe(de('sondeo', 'busca')?.numero);
    expect(de('sondeo', 'sigue')?.numero).not.toBe(de('sondeo', 'salta')?.numero);
  });

  it('cada paso de los ejemplos y de los bordes tiene su línea', () => {
    for (const m of METODOS_HASH) {
      const nombres = new Set(lineasDeHash(m).map((l) => l.nombre));
      const casos = [
        ...EJEMPLOS_HASH[m],
        { ...EJEMPLO_HASH, buscada: 999 },
        { m: 5, claves: [0, 5, 10, 15, 20, 25], buscada: 25 },
        { m: 11, claves: [0], buscada: 0 },
      ];
      for (const c of casos) {
        for (const p of pasosHash(m, c.m, c.claves, c.buscada)) {
          expect(nombres.has(p.linea)).toBe(true);
        }
      }
    }
  });

  it('si el código cambia, se detiene en vez de señalar otra línea', () => {
    const t = texto.sondeo;
    const cambiado = t.replace(
      '        pos = (pos + 1) % m;\n    }\n    return false;',
      '        pos = (1 + pos) % m;\n    }\n    return false;',
    );
    expect(cambiado).not.toBe(t);
    expect(() => lineasDeHash('sondeo', cambiado)).toThrow(/«sigue»/);
    // Un tercer return -1; tras un if igual: «vacio» ya no es único.
    const repetido = t.replace(
      '            return -1;\n',
      '            return -1;\n        if (*(tabla + pos) == -1)\n            return -1;\n',
    );
    expect(() => lineasDeHash('sondeo', repetido)).toThrow(/«vacio».*aparece 2/);
    const sinMetodo = texto.encadenamiento.replace(
      'bool TablaHash::buscar(',
      'bool TablaHash::busca(',
    );
    expect(() => lineasDeHash('encadenamiento', sinMetodo)).toThrow(/método/);
    // El aux = aux->getSig(); del destructor y de mostrar no cuentan para buscar.
    expect(texto.encadenamiento.match(/aux = aux->getSig\(\);/g)).toHaveLength(3);
    expect(() => lineasDeHash('encadenamiento')).not.toThrow();
  });
});
