// Clave «Reducir movimiento» (cuaderno:v1:movimiento): validada al leer, con
// valor por defecto ante cualquier rareza, y borrable sin tocar otros sitios.

import { describe, expect, it } from 'vitest';
import { CLAVE_MOVIMIENTO } from '../src/lib/preferencias.ts';
import {
  MAX_CARACTERES_VALOR,
  borrarTodo,
  claveCompleta,
  contarPropias,
  escribir,
  leer,
  type Almacen,
} from '../src/lib/storage.ts';

class AlmacenFalso implements Almacen {
  readonly datos = new Map<string, string>();
  fallarAlLeer = false;

  get length(): number {
    return this.datos.size;
  }
  key(indice: number): string | null {
    return [...this.datos.keys()][indice] ?? null;
  }
  getItem(clave: string): string | null {
    if (this.fallarAlLeer) throw new Error('SecurityError');
    return this.datos.get(clave) ?? null;
  }
  setItem(clave: string, valor: string): void {
    this.datos.set(clave, valor);
  }
  removeItem(clave: string): void {
    this.datos.delete(clave);
  }
}

const CLAVE = 'cuaderno:v1:movimiento';

describe('clave «Reducir movimiento»', () => {
  it('es cuaderno:v1:movimiento, con «auto» por defecto', () => {
    expect(claveCompleta(CLAVE_MOVIMIENTO)).toBe(CLAVE);
    expect(CLAVE_MOVIMIENTO.porDefecto).toBe('auto');
  });

  it('guarda y lee los dos valores permitidos', () => {
    const almacen = new AlmacenFalso();
    for (const valor of ['reducido', 'auto'] as const) {
      expect(escribir(CLAVE_MOVIMIENTO, valor, almacen)).toBe(true);
      expect(leer(CLAVE_MOVIMIENTO, almacen)).toBe(valor);
    }
  });

  it('un valor corrupto o ajeno vuelve a «auto» y se borra', () => {
    const crudos = ['{no es json', '"rapido"', '"REDUCIDO"', '1', 'true', 'null', '["reducido"]'];
    for (const crudo of crudos) {
      const almacen = new AlmacenFalso();
      almacen.datos.set(CLAVE, crudo);
      expect(leer(CLAVE_MOVIMIENTO, almacen), crudo).toBe('auto');
      expect(almacen.datos.has(CLAVE), crudo).toBe(false);
    }
  });

  it('un valor enorme vuelve a «auto»', () => {
    const almacen = new AlmacenFalso();
    almacen.datos.set(CLAVE, `"${'r'.repeat(MAX_CARACTERES_VALOR + 1)}"`);
    expect(leer(CLAVE_MOVIMIENTO, almacen)).toBe('auto');
  });

  it('sin almacenamiento, o si leer falla, es «auto» y no se guarda nada', () => {
    expect(leer(CLAVE_MOVIMIENTO, null)).toBe('auto');
    expect(escribir(CLAVE_MOVIMIENTO, 'reducido', null)).toBe(false);
    const bloqueado = new AlmacenFalso();
    bloqueado.datos.set(CLAVE, '"reducido"');
    bloqueado.fallarAlLeer = true;
    expect(leer(CLAVE_MOVIMIENTO, bloqueado)).toBe('auto');
  });

  it('no escribe valores fuera de la lista blanca', () => {
    const almacen = new AlmacenFalso();
    expect(escribir(CLAVE_MOVIMIENTO, 'rapido' as 'auto', almacen)).toBe(false);
    expect(almacen.datos.size).toBe(0);
  });

  it('cuenta solo las claves propias, y null si no se puede saber', () => {
    const almacen = new AlmacenFalso();
    expect(contarPropias(almacen)).toBe(0);
    escribir(CLAVE_MOVIMIENTO, 'reducido', almacen);
    almacen.datos.set('otro-sitio:tema', 'oscuro');
    expect(contarPropias(almacen)).toBe(1);
    expect(contarPropias(null)).toBeNull();
    const roto = new AlmacenFalso();
    roto.datos.set(CLAVE, '"reducido"');
    roto.key = () => {
      throw new Error('SecurityError');
    };
    expect(contarPropias(roto)).toBeNull();
  });

  it('«Borrar datos» la quita sin tocar claves de otros sitios', () => {
    const almacen = new AlmacenFalso();
    escribir(CLAVE_MOVIMIENTO, 'reducido', almacen);
    almacen.datos.set('otro-sitio:tema', 'oscuro');
    expect(borrarTodo(almacen)).toBe(1);
    expect([...almacen.datos.keys()]).toEqual(['otro-sitio:tema']);
  });
});
