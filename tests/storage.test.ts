import { describe, expect, it } from 'vitest';
import {
  MAX_CARACTERES_VALOR,
  borrarTodo,
  claveCompleta,
  escribir,
  leer,
  obtenerAlmacen,
  type Almacen,
  type DefinicionClave,
} from '../src/lib/storage.ts';
import { unoDe } from '../src/lib/validation.ts';

/** Doble de localStorage en memoria, con fallos configurables. */
class AlmacenFalso implements Almacen {
  readonly datos = new Map<string, string>();
  fallarAlEscribir = false;
  fallarAlLeer = false;

  get length(): number {
    return this.datos.size;
  }
  key(indice: number): string | null {
    return [...this.datos.keys()][indice] ?? null;
  }
  getItem(clave: string): string | null {
    if (this.fallarAlLeer) {
      throw new Error('SecurityError');
    }
    return this.datos.get(clave) ?? null;
  }
  setItem(clave: string, valor: string): void {
    if (this.fallarAlEscribir) {
      throw new DOMException('cuota llena', 'QuotaExceededError');
    }
    this.datos.set(clave, valor);
  }
  removeItem(clave: string): void {
    this.datos.delete(clave);
  }
}

const MODO: DefinicionClave<'completo' | 'esencial' | 'repaso'> = {
  nombre: 'modo',
  version: 2,
  validar: unoDe(['completo', 'esencial', 'repaso'] as const),
  porDefecto: 'completo',
  // En la versión 1 se guardaba «resumen»; en la 2 se llama «esencial».
  migrar: { 1: (anterior) => (anterior === 'resumen' ? 'esencial' : anterior) },
};

describe('storage', () => {
  it('arma la clave con prefijo y versión', () => {
    expect(claveCompleta(MODO)).toBe('cuaderno:v2:modo');
    expect(claveCompleta(MODO, 1)).toBe('cuaderno:v1:modo');
  });

  it('rechaza definiciones con nombres o versiones inválidos', () => {
    for (const nombre of ['', 'Modo', 'modo ', '../x', 'a::b', 'modo:', '-modo']) {
      expect(() => claveCompleta({ ...MODO, nombre })).toThrow();
    }
    expect(() => claveCompleta({ ...MODO, version: 0 })).toThrow();
  });

  it('escribe y lee un valor válido', () => {
    const almacen = new AlmacenFalso();
    expect(escribir(MODO, 'repaso', almacen)).toBe(true);
    expect(almacen.datos.get('cuaderno:v2:modo')).toBe('"repaso"');
    expect(leer(MODO, almacen)).toBe('repaso');
  });

  it('devuelve el valor por defecto si no hay nada guardado', () => {
    expect(leer(MODO, new AlmacenFalso())).toBe('completo');
  });

  it('tolera que no haya almacenamiento', () => {
    expect(leer(MODO, null)).toBe('completo');
    expect(escribir(MODO, 'repaso', null)).toBe(false);
    expect(borrarTodo(null)).toBe(0);
  });

  it('tolera que leer lance (almacenamiento bloqueado)', () => {
    const almacen = new AlmacenFalso();
    almacen.datos.set('cuaderno:v2:modo', '"repaso"');
    almacen.fallarAlLeer = true;
    expect(leer(MODO, almacen)).toBe('completo');
  });

  it('tolera la cuota llena', () => {
    const almacen = new AlmacenFalso();
    almacen.fallarAlEscribir = true;
    expect(escribir(MODO, 'repaso', almacen)).toBe(false);
  });

  it('no escribe valores que no pasan la validación', () => {
    const almacen = new AlmacenFalso();
    expect(escribir(MODO, 'otro' as 'completo', almacen)).toBe(false);
    expect(almacen.datos.size).toBe(0);
  });

  it('migra un valor de la versión anterior y borra la clave vieja', () => {
    const almacen = new AlmacenFalso();
    almacen.datos.set('cuaderno:v1:modo', '"resumen"');
    expect(leer(MODO, almacen)).toBe('esencial');
    expect(almacen.datos.has('cuaderno:v1:modo')).toBe(false);
    expect(almacen.datos.get('cuaderno:v2:modo')).toBe('"esencial"');
  });

  it('descarta un valor viejo sin migración', () => {
    const almacen = new AlmacenFalso();
    almacen.datos.set('cuaderno:v1:modo', '"repaso"');
    const sinMigracion: DefinicionClave<string> = { ...MODO, migrar: {} };
    expect(leer(sinMigracion, almacen)).toBe('completo');
  });

  it('descarta un valor migrado que no pasa la validación', () => {
    const almacen = new AlmacenFalso();
    almacen.datos.set('cuaderno:v1:modo', '"rarisimo"');
    expect(leer(MODO, almacen)).toBe('completo');
    expect(almacen.datos.has('cuaderno:v2:modo')).toBe(false);
  });

  it('descarta una migración que lanza', () => {
    const almacen = new AlmacenFalso();
    almacen.datos.set('cuaderno:v1:modo', '"resumen"');
    const rota: DefinicionClave<string> = {
      ...MODO,
      migrar: {
        1: () => {
          throw new Error('roto');
        },
      },
    };
    expect(leer(rota, almacen)).toBe('completo');
  });

  it('borra solo las claves del sitio', () => {
    const almacen = new AlmacenFalso();
    almacen.datos.set('cuaderno:v1:modo', '"repaso"');
    almacen.datos.set('cuaderno:v1:progreso:estructura-de-datos', '{}');
    almacen.datos.set('cuarto-juegos:record', '100');
    almacen.datos.set('cuadernoX', 'no es nuestro');
    expect(borrarTodo(almacen)).toBe(2);
    expect([...almacen.datos.keys()].sort()).toEqual(['cuadernoX', 'cuarto-juegos:record']);
  });

  it('migra la versión más reciente y borra todas las anteriores', () => {
    const v3: DefinicionClave<string> = {
      ...MODO,
      version: 3,
      migrar: { 1: (a) => a, 2: (a) => a },
    };
    const almacen = new AlmacenFalso();
    almacen.datos.set('cuaderno:v1:modo', '"completo"');
    almacen.datos.set('cuaderno:v2:modo', '"repaso"');
    expect(leer(v3, almacen)).toBe('repaso');
    expect([...almacen.datos.keys()]).toEqual(['cuaderno:v3:modo']);
  });

  it('si no puede guardar la versión migrada, conserva la vieja', () => {
    const almacen = new AlmacenFalso();
    almacen.datos.set('cuaderno:v1:modo', '"resumen"');
    almacen.fallarAlEscribir = true;
    expect(leer(MODO, almacen)).toBe('esencial');
    expect(almacen.datos.get('cuaderno:v1:modo')).toBe('"resumen"');
  });

  it('borra un valor actual dañado o enorme', () => {
    for (const crudo of ['{roto', JSON.stringify('a'.repeat(MAX_CARACTERES_VALOR + 1))]) {
      const almacen = new AlmacenFalso();
      almacen.datos.set('cuaderno:v2:modo', crudo);
      expect(leer(MODO, almacen)).toBe('completo');
      expect(almacen.datos.has('cuaderno:v2:modo')).toBe(false);
    }
  });

  it('lee con la cuota llena', () => {
    const almacen = new AlmacenFalso();
    almacen.datos.set('cuaderno:v2:modo', '"repaso"');
    almacen.fallarAlEscribir = true;
    expect(obtenerAlmacen({ localStorage: almacen })).toBe(almacen);
    expect(leer(MODO, almacen)).toBe('repaso');
  });
});

describe('obtenerAlmacen', () => {
  it('devuelve null sin localStorage', () => {
    expect(obtenerAlmacen({})).toBeNull();
  });

  it('devuelve null si acceder a localStorage lanza (bloqueado)', () => {
    const global = {
      get localStorage(): Almacen {
        throw new DOMException('bloqueado', 'SecurityError');
      },
    };
    expect(obtenerAlmacen(global)).toBeNull();
  });

  it('devuelve null si escribir lanza otro error', () => {
    const almacen = new AlmacenFalso();
    almacen.setItem = () => {
      throw new DOMException('no', 'SecurityError');
    };
    expect(obtenerAlmacen({ localStorage: almacen })).toBeNull();
  });

  it('devuelve el almacén si funciona y no deja la clave de prueba', () => {
    const almacen = new AlmacenFalso();
    expect(obtenerAlmacen({ localStorage: almacen })).toBe(almacen);
    expect(almacen.datos.size).toBe(0);
  });
});

// SECURITY.md §14 y §20.4: otros sitios del mismo origen pueden escribir estas claves.
describe('storage ante valores manipulados', () => {
  const manipulados: [string, string][] = [
    ['JSON roto', '{"modo":'],
    ['texto sin comillas', 'repaso'],
    ['otro tipo', '42'],
    ['null', 'null'],
    ['objeto', '{"valor":"repaso"}'],
    ['arreglo', '["repaso"]'],
    ['contaminación de prototipo', '{"__proto__":{"admin":true}}'],
    ['HTML', '"<img src=x onerror=alert(1)>"'],
    ['enorme', JSON.stringify('a'.repeat(MAX_CARACTERES_VALOR + 1))],
  ];

  it.each(manipulados)('ignora %s y vuelve al valor por defecto', (_nombre, crudo) => {
    const almacen = new AlmacenFalso();
    almacen.datos.set('cuaderno:v2:modo', crudo);
    expect(leer(MODO, almacen)).toBe('completo');
    expect(({} as Record<string, unknown>)['admin']).toBeUndefined();
  });

  it('borra el valor inválido para no volver a leerlo', () => {
    const almacen = new AlmacenFalso();
    almacen.datos.set('cuaderno:v2:modo', '"hackeado"');
    leer(MODO, almacen);
    expect(almacen.datos.has('cuaderno:v2:modo')).toBe(false);
  });

  it('no escribe valores enormes', () => {
    const texto: DefinicionClave<string> = {
      nombre: 'prueba-texto',
      version: 1,
      validar: (v) => (typeof v === 'string' ? { ok: true, valor: v } : { ok: false, error: 'x' }),
      porDefecto: '',
    };
    const almacen = new AlmacenFalso();
    expect(escribir(texto, 'a'.repeat(MAX_CARACTERES_VALOR), almacen)).toBe(false);
    expect(almacen.datos.size).toBe(0);
  });
});
