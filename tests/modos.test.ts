// Modos de lectura: la clave `cuaderno:v1:modo` (validada al leer, cubierta por
// el borrado), la sección que se conserva al cambiar de modo y la isla.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  CLAVE_MODO,
  MODOS,
  NOMBRE_MODO,
  TOPE_FUENTES_ANCLA_MS,
  cabeceraVisible,
  esperarFuentes,
  seccionDelLector,
} from '../src/lib/modos.ts';
import { type Almacen, borrarTodo, claveCompleta, escribir, leer } from '../src/lib/storage.ts';

class AlmacenFalso implements Almacen {
  readonly datos = new Map<string, string>();
  get length(): number {
    return this.datos.size;
  }
  key(i: number): string | null {
    return [...this.datos.keys()][i] ?? null;
  }
  getItem(clave: string): string | null {
    return this.datos.get(clave) ?? null;
  }
  setItem(clave: string, valor: string): void {
    this.datos.set(clave, valor);
  }
  removeItem(clave: string): void {
    this.datos.delete(clave);
  }
}

describe('clave cuaderno:v1:modo', () => {
  it('se llama cuaderno:v1:modo y por defecto es «completo»', () => {
    expect(claveCompleta(CLAVE_MODO)).toBe('cuaderno:v1:modo');
    expect(leer(CLAVE_MODO, new AlmacenFalso())).toBe('completo');
    expect(leer(CLAVE_MODO, null)).toBe('completo');
  });

  it('guarda y lee los tres modos', () => {
    const almacen = new AlmacenFalso();
    for (const modo of MODOS) {
      expect(escribir(CLAVE_MODO, modo, almacen)).toBe(true);
      expect(leer(CLAVE_MODO, almacen)).toBe(modo);
    }
  });

  it.each([
    '"Esencial"',
    '"repaso "',
    '"<img src=x onerror=alert(1)>"',
    '1',
    'true',
    'null',
    '{"modo":"esencial"}',
    '["esencial"]',
    'no es JSON',
    `"${'e'.repeat(20_000)}"`,
  ])('un valor manipulado (%s) se descarta, se borra y queda «completo»', (crudo) => {
    const almacen = new AlmacenFalso();
    almacen.setItem('cuaderno:v1:modo', crudo);
    expect(leer(CLAVE_MODO, almacen)).toBe('completo');
    expect(almacen.getItem('cuaderno:v1:modo')).toBeNull();
  });

  it('no escribe un modo desconocido', () => {
    const almacen = new AlmacenFalso();
    expect(escribir(CLAVE_MODO, 'otro' as never, almacen)).toBe(false);
    expect(almacen.length).toBe(0);
  });

  it('el borrado de datos del sitio la quita (y no toca claves ajenas)', () => {
    const almacen = new AlmacenFalso();
    escribir(CLAVE_MODO, 'repaso', almacen);
    almacen.setItem('otro-sitio:modo', 'x');
    expect(borrarTodo(almacen)).toBe(1);
    expect(almacen.getItem('cuaderno:v1:modo')).toBeNull();
    expect(almacen.getItem('otro-sitio:modo')).toBe('x');
  });

  it('cada modo tiene nombre visible', () => {
    expect(MODOS.map((m) => NOMBRE_MODO[m])).toEqual(['Completo', 'Esencial', 'Repaso rápido']);
  });
});

describe('seccionDelLector', () => {
  const cabeceras = [
    { id: 'la-frase', arriba: -900 },
    { id: '1-3-1', arriba: -200 },
    { id: '1-3-2', arriba: 150 },
    { id: 'trampas', arriba: 1200 },
  ];

  it('elige la última cabecera que pasó la línea de lectura', () => {
    expect(seccionDelLector(cabeceras, 200)).toBe('1-3-2');
    expect(seccionDelLector(cabeceras, 100)).toBe('1-3-1');
  });

  it('en el encabezado (ninguna cabecera pasó la línea) no mueve nada', () => {
    expect(seccionDelLector([{ id: 'la-frase', arriba: 600 }], 200)).toBeNull();
    expect(seccionDelLector([], 200)).toBeNull();
  });

  it('ignora posiciones no finitas y una línea inválida', () => {
    expect(seccionDelLector([{ id: 'a', arriba: Number.NaN }, ...cabeceras], 200)).toBe('1-3-2');
    expect(seccionDelLector(cabeceras, Number.POSITIVE_INFINITY)).toBeNull();
  });
});

describe('cabeceraVisible', () => {
  const ids = ['la-frase', 'la-idea', 'teoria', 'papel', 'recordar'];

  it('la misma si sigue visible; si no, la siguiente visible; si no, la anterior', () => {
    expect(cabeceraVisible(ids, () => true, 'papel')).toBe('papel');
    expect(cabeceraVisible(ids, (id) => id !== 'papel', 'papel')).toBe('recordar');
    expect(cabeceraVisible(ids, (id) => id === 'la-frase', 'papel')).toBe('la-frase');
    expect(cabeceraVisible(ids, () => false, 'papel')).toBeNull();
    expect(cabeceraVisible(ids, () => true, 'no-existe')).toBeNull();
  });
});

// Hito 4 P3: al llegar con un ancla, el cuerpo espera también a las fuentes.
describe('esperarFuentes', () => {
  it('solo con un ancla y mientras alguna fuente siga cargando', () => {
    expect(esperarFuentes('#0-4', 'loading')).toBe(true);
    expect(esperarFuentes('#0-4', 'loaded')).toBe(false);
    expect(esperarFuentes('', 'loading')).toBe(false);
    // «#» solo no es un ancla.
    expect(esperarFuentes('#', 'loading')).toBe(false);
    expect(esperarFuentes('#0-4', 'otra cosa')).toBe(false);
    // Sin document.fonts (undefined), no se espera.
    expect(esperarFuentes('#0-4', undefined)).toBe(false);
  });

  it('el tope no pasa del respaldo CSS que muestra el cuerpo (si no, se vería antes de ir al ancla)', () => {
    const pagina = readFileSync('src/components/PaginaUnidad.astro', 'utf8');
    const respaldo = /animation: mostrar-cuerpo 0s ([\d.]+)s forwards;/.exec(pagina);
    expect(respaldo, 'respaldo CSS del cuerpo').not.toBeNull();
    expect(TOPE_FUENTES_ANCLA_MS).toBeLessThanOrEqual(Number(respaldo?.[1]) * 1000);
  });

  it('el tope es corto y finito: el cuerpo nunca se queda oculto', () => {
    expect(Number.isInteger(TOPE_FUENTES_ANCLA_MS)).toBe(true);
    expect(TOPE_FUENTES_ANCLA_MS).toBeGreaterThan(0);
    expect(TOPE_FUENTES_ANCLA_MS).toBeLessThanOrEqual(1500);
  });
});

describe('isla de modos', () => {
  const ISLA = readFileSync('src/islands/modos.ts', 'utf8');

  it('con ancla espera a las fuentes con tope, y marca el modo listo una sola vez', () => {
    expect(ISLA).toContain("'fonts' in document ? document.fonts.status : undefined");
    expect(ISLA).toContain('esperarFuentes(location.hash, estadoFuentes)');
    expect(ISLA).toContain('window.setTimeout(mostrar, TOPE_FUENTES_ANCLA_MS)');
    expect(ISLA).toContain('document.fonts.ready.then(');
    expect(ISLA).toMatch(/if \(mostrado\) return;\s*mostrado = true;/);
  });

  it('no arma HTML ni toca el almacenamiento por fuera de storage.ts', () => {
    for (const prohibido of [
      'innerHTML',
      'outerHTML',
      'insertAdjacentHTML',
      'localStorage',
      'sessionStorage',
      "setAttribute('style'",
      'cssText',
    ]) {
      expect(ISLA, prohibido).not.toContain(prohibido);
    }
  });

  it('lee el modo validado, escribe por storage.ts y muestra el selector', () => {
    expect(ISLA).toContain('leer(CLAVE_MODO)');
    expect(ISLA).toContain('escribir(CLAVE_MODO, modo)');
    expect(ISLA).toContain('control.hidden = false');
    // Marca que el modo ya está aplicado: el CSS muestra entonces el cuerpo.
    expect(ISLA).toContain("raiz.dataset['modoListo'] = ''");
    // Solo acepta modos de la lista blanca al leer el botón.
    expect(ISLA).toContain("MODOS.find((m) => m === boton.dataset['modoOpcion'])");
  });
});

describe('CSS de la página de unidad', () => {
  const PAGINA = readFileSync('src/components/PaginaUnidad.astro', 'utf8');

  it('oculta el cuerpo solo con JavaScript, con respaldo y sin depender del movimiento', () => {
    expect(PAGINA).toContain('@media (scripting: enabled)');
    expect(PAGINA).toContain('animation: mostrar-cuerpo 0s 1.5s forwards;');
    expect(PAGINA).toContain('animation: mostrar-cuerpo 0s 1.5s forwards !important;');
    expect(PAGINA).toMatch(/:root\[data-modo-listo\]/);
    // Sin script en línea: la CSP no cambia.
    expect(PAGINA).not.toContain('is:inline');
  });
});
