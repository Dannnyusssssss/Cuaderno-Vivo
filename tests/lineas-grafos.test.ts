// Cada nombre de línea de los motores de grafos (representación, BFS, DFS,
// Dijkstra y bipartito) apunta a una línea real de GrafoMatriz.cpp o
// GrafoLista.cpp, dentro de su método, con el código que dice el nombre. Si el
// archivo cambia y una línea falta o se repite, el build se detiene en vez de
// señalar otra línea.

import { describe, expect, it } from 'vitest';
import { leerArchivo } from '../src/lib/ejercicios-cpp.ts';
import { ARCHIVO_DE_GRAFO, RUTA_GRAFO, lineasDeGrafo } from '../src/lib/lineas-grafos.ts';
import { NOMBRES_LINEA_GRAFO, TIPOS_GRAFO, type TipoGrafo } from '../src/lib/nombres-grafo.ts';
import { codigoSinComentario } from '../src/lib/lineas-ordenamiento.ts';

const lineas = (tipo: TipoGrafo): string[] => {
  const archivo = ARCHIVO_DE_GRAFO[tipo];
  return leerArchivo(RUTA_GRAFO[archivo], archivo).replace(/\r\n?/g, '\n').split('\n');
};
const numero = (tipo: TipoGrafo, nombre: string) =>
  lineasDeGrafo(tipo).lineas.find((l) => l.nombre === nombre)?.numero;

describe('líneas de GrafoMatriz.cpp y GrafoLista.cpp para los motores de grafos', () => {
  it.each(TIPOS_GRAFO)('%s: un nombre del motor, una línea distinta de su archivo', (tipo) => {
    const { archivo, lineas: resultado } = lineasDeGrafo(tipo);
    expect(archivo).toBe(ARCHIVO_DE_GRAFO[tipo]);
    expect(resultado.map((l) => l.nombre)).toEqual([...NOMBRES_LINEA_GRAFO[tipo]]);
    const texto = lineas(tipo);
    for (const l of resultado) {
      expect(l.punteros, l.nombre).toBe(codigoSinComentario(texto[l.numero - 1] ?? ''));
      expect(l.punteros, l.nombre).not.toBe('');
      expect(l.punteros).not.toContain('//');
      // La vista a[i] no deja aritmética de punteros.
      expect(l.corchetes, l.nombre).not.toMatch(/\*\(/);
    }
    const numeros = resultado.map((l) => l.numero);
    expect(new Set(numeros).size).toBe(numeros.length);
  });

  it('la matriz para representación, Dijkstra y bipartito; las listas para BFS y DFS', () => {
    expect(ARCHIVO_DE_GRAFO).toEqual({
      representacion: 'GrafoMatriz.cpp',
      bfs: 'GrafoLista.cpp',
      dfs: 'GrafoLista.cpp',
      dijkstra: 'GrafoMatriz.cpp',
      bipartito: 'GrafoMatriz.cpp',
    });
  });

  it('cada nombre está en el método que dice, con el código que dice', () => {
    const una = (tipo: TipoGrafo, nombre: string) =>
      lineasDeGrafo(tipo).lineas.find((l) => l.nombre === nombre);
    // Representación: la casilla m[u][v] y, sin flechas, la simétrica.
    expect(una('representacion', 'agregarArista.ida')?.corchetes).toBe('m[u][v] = peso;');
    expect(una('representacion', 'agregarArista.vuelta')?.corchetes).toBe('m[v][u] = peso;');
    // BFS: el origen se encola antes del while y cada vecino nuevo dentro del if.
    expect(numero('bfs', 'bfs.encolaOrigen')).toBeLessThan(numero('bfs', 'bfs.mientras') ?? 0);
    expect(numero('bfs', 'bfs.yaVisto')).toBeLessThan(numero('bfs', 'bfs.encolaVecino') ?? 0);
    expect(una('bfs', 'bfs.yaVisto')?.corchetes).toBe('if (!visto[v]) {');
    // DFS: dfs reinicia en dfs(); baja, mira, descubre y termina en dfsVisitar.
    expect(una('dfs', 'dfs.reinicia')?.punteros).toBe('dfsVisitar(i, estado, d, f, padre);');
    expect(una('dfs', 'dfsVisitar.baja')?.punteros).toBe('dfsVisitar(v, estado, d, f, padre);');
    expect(una('dfs', 'dfsVisitar.descubre')?.corchetes).toBe('d[u] = ++tiempo;');
    expect(una('dfs', 'dfsVisitar.termina')?.corchetes).toBe('f[u] = ++tiempo;');
    expect(una('dfs', 'dfsVisitar.mira')?.corchetes).toBe(
      '} else if (dirigido || (estado[v] == 1 && v != padre[u])) {',
    );
    // Dijkstra: corta antes de marcar el elegido; relaja dentro del if de «mejora».
    expect(numero('dijkstra', 'dijkstra.corta')).toBeLessThan(
      numero('dijkstra', 'dijkstra.elige') ?? 0,
    );
    expect(numero('dijkstra', 'dijkstra.relaja')).toBe(
      (numero('dijkstra', 'dijkstra.noMejora') ?? 0) + 1,
    );
    expect(una('dijkstra', 'dijkstra.relaja')?.corchetes).toBe('d[v] = d[u] + peso;');
    // Bipartito: el return false del choque, el true del final.
    expect(numero('bipartito', 'bipartito.choca')).toBeLessThan(
      numero('bipartito', 'bipartito.esBipartito') ?? 0,
    );
    expect(una('bipartito', 'bipartito.colorea')?.corchetes).toBe('color[v] = 1 - color[u];');
  });
});

describe('si el .cpp cambia, el build se detiene', () => {
  it('una línea que falta', () => {
    const sin = lineas('dijkstra').filter((l) => !l.includes('*(d + v) = *(d + u) + peso;'));
    expect(() => lineasDeGrafo('dijkstra', sin.join('\n'))).toThrow(
      /GrafoMatriz\.cpp: «dijkstra\.relaja» busca .* una sola vez .* aparece 0/,
    );
  });

  it('una línea que se repite en su método', () => {
    const doble = lineas('bfs').flatMap((l) => (l.trim() === 'cola.encolar(v);' ? [l, l] : [l]));
    expect(() => lineasDeGrafo('bfs', doble.join('\n'))).toThrow(
      /«bfs\.encolaVecino» .* aparece 2/,
    );
  });

  it('un segundo return false en esBipartito', () => {
    const otro = lineas('bipartito').flatMap((l) =>
      l.trim() === 'return true;'
        ? ['    if (n == 0) {', '        return false;', '    }', l]
        : [l],
    );
    expect(() => lineasDeGrafo('bipartito', otro.join('\n'))).toThrow(/bipartito\.choca/);
  });

  it('una cabecera que falta o se repite', () => {
    const renombrada = lineas('dfs').map((l) =>
      l.startsWith('void GrafoLista::dfsVisitar(') ? l.replace('dfsVisitar(', 'visitar(') : l,
    );
    expect(() => lineasDeGrafo('dfs', renombrada.join('\n'))).toThrow(/aparece 0 veces/);
    const repetida = [...lineas('dijkstra'), 'void GrafoMatriz::dijkstra(int s) const {', '}'];
    expect(() => lineasDeGrafo('dijkstra', repetida.join('\n'))).toThrow(/aparece 2 veces/);
  });

  it('el código movido a otro método no cuenta', () => {
    // El descubrimiento sale de dfsVisitar y queda en un método nuevo.
    const movido = [
      ...lineas('dfs').filter((l) => !l.includes('*(d + u) = ++tiempo;')),
      'void GrafoLista::marcar(int u, int* d) {',
      '    *(d + u) = ++tiempo;',
      '}',
    ];
    expect(() => lineasDeGrafo('dfs', movido.join('\n'))).toThrow(/dfsVisitar\.descubre/);
  });

  it('con CRLF da los mismos números', () => {
    for (const tipo of TIPOS_GRAFO) {
      expect(lineasDeGrafo(tipo, lineas(tipo).join('\r\n'))).toEqual(lineasDeGrafo(tipo));
    }
  });
});
