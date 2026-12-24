// Carga de islas (Hito 3.3 A1): si el import() falla o la isla falla al montar,
// el bloque vuelve a su versión estática y el error se avisa, nunca en silencio.
// Todos los bloques vivos cargan su isla por este camino.

import { readdirSync, readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cargarIsla } from '../src/lib/cargar-isla.ts';

const esperar = (): Promise<void> =>
  new Promise((resolver) => {
    setTimeout(resolver, 0);
  });

afterEach(() => {
  vi.restoreAllMocks();
});

describe('cargarIsla', () => {
  it('monta la isla cuando el módulo llega', async () => {
    const montar = vi.fn();
    const alFallar = vi.fn();
    cargarIsla(Promise.resolve({ x: 1 }), montar, alFallar);
    await esperar();
    expect(montar).toHaveBeenCalledWith({ x: 1 });
    expect(alFallar).not.toHaveBeenCalled();
  });

  it('si el módulo no llega: vuelve a lo estático y lo avisa en la consola', async () => {
    const consola = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const montar = vi.fn();
    const alFallar = vi.fn();
    cargarIsla(Promise.reject(new Error('red caída')), montar, alFallar);
    await esperar();
    expect(montar).not.toHaveBeenCalled();
    expect(alFallar).toHaveBeenCalledOnce();
    expect(consola).toHaveBeenCalledOnce();
  });

  it('si la isla falla al montar: también vuelve a lo estático', async () => {
    const consola = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const alFallar = vi.fn();
    cargarIsla(
      Promise.resolve(null),
      () => {
        throw new Error('falta un control');
      },
      alFallar,
    );
    await esperar();
    expect(alFallar).toHaveBeenCalledOnce();
    expect(consola).toHaveBeenCalledOnce();
  });

  it('si alFallar también falla, los dos errores se avisan (nada queda sin manejar)', async () => {
    const consola = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    cargarIsla(Promise.reject(new Error('red caída')), vi.fn(), () => {
      throw new Error('sin DOM');
    });
    await esperar();
    expect(consola).toHaveBeenCalledTimes(2);
  });

  it('sin alFallar, el error igual se avisa', async () => {
    const consola = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    cargarIsla(Promise.reject(new Error('x')), vi.fn());
    await esperar();
    expect(consola).toHaveBeenCalledOnce();
  });
});

describe('cada bloque vivo carga su isla con cargarIsla', () => {
  const componentes = readdirSync('src/components')
    .filter((a) => a.endsWith('.astro'))
    .map((a) => ({ archivo: a, texto: readFileSync(`src/components/${a}`, 'utf8') }));
  const conIsla = componentes.filter((c) => c.texto.includes("import('../islands/"));

  it('hay veintiuna cargas perezosas (simulador, Estudio, Parsons, huecos, quiz, trazas, bug, árbol de llamadas, cambio de monedas, Hanói, pila de expresiones, barras, cubetas, cintas, tira de búsqueda, tabla hash, árbol binario, árbol B, grafos, el mazo de tarjetas y el simulacro)', () => {
    expect(conIsla.map((c) => c.archivo).sort()).toEqual([
      'ArbolBinario.astro',
      'ArbolCambio.astro',
      'ArbolLlamadas.astro',
      'ArbolMultivia.astro',
      'BarrasOrdenacion.astro',
      'CasillasHash.astro',
      'CintasMezcla.astro',
      'Cubetas.astro',
      'EncuentraBug.astro',
      'Estudio.astro',
      'GrafoVivo.astro',
      'Hanoi.astro',
      'Huecos.astro',
      'MazoTarjetas.astro',
      'Parsons.astro',
      'PilaExpresiones.astro',
      'Quiz.astro',
      'Simulacro.astro',
      'SimuladorMemoria.astro',
      'TiraBusqueda.astro',
      'Traza.astro',
    ]);
  });

  it.each([
    'ArbolLlamadas.astro',
    'ArbolCambio.astro',
    'Hanoi.astro',
    'PilaExpresiones.astro',
    'BarrasOrdenacion.astro',
    'Cubetas.astro',
    'CintasMezcla.astro',
    'TiraBusqueda.astro',
    'CasillasHash.astro',
    'ArbolBinario.astro',
    'ArbolMultivia.astro',
    'GrafoVivo.astro',
    'MazoTarjetas.astro',
  ])('%s, si su isla no llega, vuelve a la cara estática', (archivo) => {
    const texto = conIsla.find((c) => c.archivo === archivo)?.texto ?? '';
    expect(texto).toContain("el.dataset['sinIsla'] = '';");
  });

  it.each(conIsla)('$archivo: sin import() suelto ni .then sin .catch', ({ texto }) => {
    expect(texto).toContain("import { cargarIsla } from '../lib/cargar-isla.ts';");
    expect(texto).toMatch(/cargarIsla\(\s*import\('\.\.\/islands\//);
    expect(texto).not.toMatch(/void import\(/);
  });

  it('el simulador, si su isla no llega, vuelve a la cara estática', () => {
    const simulador = conIsla.find((c) => c.archivo === 'SimuladorMemoria.astro')?.texto ?? '';
    expect(simulador).toContain("el.dataset['sinIsla'] = '';");
  });
});
