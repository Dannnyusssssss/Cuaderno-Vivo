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
  carasPendientes,
  esperarFuentes,
  msHastaTope,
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

// Hito 4 P3 y Hito 7 P9: al llegar con un ancla, el cuerpo espera también a las
// fuentes, sin fiarse de document.fonts.status cuando corre la isla.
describe('esperarFuentes', () => {
  it('solo con un ancla y si hay document.fonts', () => {
    expect(esperarFuentes('#0-4', true)).toBe(true);
    expect(esperarFuentes('', true)).toBe(false);
    // «#» solo no es un ancla.
    expect(esperarFuentes('#', true)).toBe(false);
    // Sin document.fonts, no se espera.
    expect(esperarFuentes('#0-4', false)).toBe(false);
  });

  it('no depende del estado de las fuentes al correr la isla (la carrera de P9)', () => {
    // Antes del primer layout, document.fonts.status dice «loaded» aunque falten
    // todas: la firma ya no lo recibe.
    expect(esperarFuentes.length).toBe(2);
    const fuente = readFileSync('src/lib/modos.ts', 'utf8');
    expect(fuente).not.toMatch(/estadoFuentes === 'loading'/);
  });
});

describe('carasPendientes', () => {
  const cara = (status: string): { status: string } => ({ status });

  it('solo las que siguen cargando, en su orden', () => {
    const a = cara('loading');
    const b = cara('loaded');
    const c = cara('loading');
    expect(carasPendientes([a, b, c])).toEqual([a, c]);
    expect(carasPendientes([a, b, c])[0]).toBe(a);
  });

  it('ni las sin usar («unloaded»: su loaded no llegaría nunca) ni las fallidas', () => {
    expect(carasPendientes([cara('unloaded'), cara('error'), cara('loaded')])).toEqual([]);
    expect(carasPendientes([])).toEqual([]);
  });

  it('acepta cualquier iterable (document.fonts es un FontFaceSet)', () => {
    const conjunto = new Set([cara('loading'), cara('loaded')]);
    expect(carasPendientes(conjunto)).toHaveLength(1);
  });

  it('un estado raro no cuenta como pendiente', () => {
    expect(carasPendientes([cara('LOADING'), cara(''), cara('loading ')])).toEqual([]);
  });
});

describe('msHastaTope', () => {
  it('lo que falta hasta el tope, contado desde la navegación', () => {
    expect(msHastaTope(0)).toBe(TOPE_FUENTES_ANCLA_MS);
    expect(msHastaTope(2200)).toBe(TOPE_FUENTES_ANCLA_MS - 2200);
    expect(msHastaTope(1000, 3000)).toBe(2000);
    expect(msHastaTope(1000.4, 3000)).toBe(2000);
  });

  it('nunca negativo: pasado el tope, se muestra ya', () => {
    expect(msHastaTope(TOPE_FUENTES_ANCLA_MS)).toBe(0);
    expect(msHastaTope(TOPE_FUENTES_ANCLA_MS + 5000)).toBe(0);
  });

  it('ante valores raros, 0 (no deja el cuerpo oculto)', () => {
    expect(msHastaTope(Number.NaN)).toBe(0);
    expect(msHastaTope(Number.POSITIVE_INFINITY)).toBe(0);
    expect(msHastaTope(Number.NEGATIVE_INFINITY)).toBe(0);
    expect(msHastaTope(0, Number.NaN)).toBe(0);
  });

  it('el tope es finito y no pasa del LCP con ancla que ya había (3,1–3,5 s)', () => {
    expect(Number.isInteger(TOPE_FUENTES_ANCLA_MS)).toBe(true);
    expect(TOPE_FUENTES_ANCLA_MS).toBeGreaterThan(1500);
    expect(TOPE_FUENTES_ANCLA_MS).toBeLessThanOrEqual(3500);
  });
});

describe('isla de modos', () => {
  const ISLA = readFileSync('src/islands/modos.ts', 'utf8');

  it('con ancla espera a las fuentes con tope, y marca el modo listo una sola vez', () => {
    expect(ISLA).toContain("esperarFuentes(location.hash, 'fonts' in document)");
    // No decide con el estado del momento (la carrera de P9).
    expect(ISLA).not.toContain('document.fonts.status');
    // El tope se cuenta desde la navegación.
    expect(ISLA).toContain('window.setTimeout(mostrar, msHastaTope(performance.now()))');
    // Tras un fotograma con layout, las caras pendientes y luego fonts.ready.
    expect(ISLA).toMatch(
      /requestAnimationFrame\(\(\) => \{\s*requestAnimationFrame\(\(\) => \{\s*void Promise\.allSettled\(carasPendientes\(document\.fonts\)/,
    );
    expect(ISLA).toContain('.then(() => document.fonts.ready)');
    // Se muestra también si algo falla: el cuerpo nunca queda oculto.
    expect(ISLA).toContain('.then(mostrar, mostrar)');
    expect(ISLA).toMatch(
      /if \(mostrado\) return;\s*mostrado = true;\s*window\.clearTimeout\(tope\);/,
    );
  });

  it('pausa el respaldo CSS mientras espera y quita la marca al mostrar', () => {
    expect(ISLA).toContain("raiz.dataset['fuentesEspera'] = ''");
    expect(ISLA).toContain("delete raiz.dataset['fuentesEspera']");
    // La marca se pone antes de esperar, y el modo listo se marca al mostrar.
    expect(ISLA.indexOf("raiz.dataset['fuentesEspera'] = ''")).toBeLessThan(
      ISLA.indexOf('msHastaTope(performance.now())'),
    );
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

  it('con data-fuentes-espera pausa el respaldo, también con «Reducir movimiento»', () => {
    const pausa =
      /:global\(:root\[data-fuentes-espera\]\) :is\(\.unidad__cuerpo, \.unidad__ir-subtemas\) \{\s*animation-play-state: paused !important;\s*\}/;
    expect(PAGINA).toMatch(pausa);
    // Misma especificidad que la regla de «Reducir movimiento» (que repone la
    // animación con !important): gana por ir después. Y el modo listo, después
    // de las dos, la quita.
    const reducido = PAGINA.indexOf(
      ":global(:root[data-movimiento='reducido']) :is(.unidad__cuerpo, .unidad__ir-subtemas)",
    );
    const espera = PAGINA.search(pausa);
    const listo = PAGINA.indexOf(
      ':global(:root[data-modo-listo]) :is(.unidad__cuerpo, .unidad__ir-subtemas)',
    );
    expect(reducido).toBeGreaterThan(-1);
    expect(espera).toBeGreaterThan(reducido);
    expect(listo).toBeGreaterThan(espera);
  });
});
