// Tarjetas en tres cajas: reglas de las cajas y las rondas, lista blanca de lo
// guardado en el navegador e identificadores que salen del build.

import { describe, expect, it } from 'vitest';
import { gruposDeRepaso, idTarjeta } from '../src/lib/repaso.ts';
import { indiceDeMateria } from '../src/lib/indice.ts';
import {
  MAX_CARACTERES_VALOR,
  borrarTodo,
  claveCompleta,
  contarPropias,
  leer,
  type Almacen,
} from '../src/lib/storage.ts';
import {
  CAJAS_VACIAS,
  ID_TARJETA,
  MAX_TARJETAS,
  TARJETAS_POR_RONDA,
  VUELVE_TRAS,
  armarRonda,
  avanzar,
  cajaDe,
  claveTarjetas,
  contar,
  guardadoTarjetas,
  podar,
  responder,
  validarCajas,
  type Cajas,
} from '../src/lib/tarjetas.ts';

const MATERIA = 'estructura-de-datos';
const CLAVE = 'cuaderno:v1:tarjetas:estructura-de-datos';
/** Identificador de prueba a partir de un número. */
const id = (n: number): string => n.toString(16).padStart(8, '0');
const ids = (desde: number, cuantos: number): string[] =>
  Array.from({ length: cuantos }, (_, i) => id(desde + i));

class AlmacenFalso implements Almacen {
  readonly datos = new Map<string, string>();
  lleno = false;
  get length(): number {
    return this.datos.size;
  }
  key(indice: number): string | null {
    return [...this.datos.keys()][indice] ?? null;
  }
  getItem(clave: string): string | null {
    return this.datos.get(clave) ?? null;
  }
  setItem(clave: string, valor: string): void {
    if (this.lleno) throw new DOMException('cuota llena', 'QuotaExceededError');
    this.datos.set(clave, valor);
  }
  removeItem(clave: string): void {
    this.datos.delete(clave);
  }
}

describe('las tres cajas', () => {
  it('«Lo sé» sube de caja en caja y se queda en la 3', () => {
    let cajas = CAJAS_VACIAS;
    const recorrido = [cajaDe(cajas, id(1))];
    for (let i = 0; i < 3; i++) {
      cajas = responder(cajas, id(1), 'lo-se');
      recorrido.push(cajaDe(cajas, id(1)));
    }
    expect(recorrido).toEqual([0, 2, 3, 3]);
  });

  it('«Repasar» devuelve a la caja 1 desde cualquiera', () => {
    const cajas: Cajas = [[id(1)], [id(2)], [id(3)]];
    for (const tarjeta of [id(1), id(2), id(3), id(4)]) {
      expect(cajaDe(responder(cajas, tarjeta, 'repasar'), tarjeta)).toBe(1);
    }
    expect(responder(cajas, id(3), 'repasar')).toEqual([[id(1), id(3)], [id(2)], []]);
  });

  it('una de la caja 1 que ya se sabe pasa a la 2, no a la 3', () => {
    expect(responder([[id(1)], [], []], id(1), 'lo-se')).toEqual([[], [id(1)], []]);
  });

  it('la respondida va al final de su caja y no se repite en ninguna', () => {
    expect(responder([[], [], ids(1, 3)], id(1), 'lo-se')).toEqual([[], [], [id(2), id(3), id(1)]]);
  });

  it('no cambia las cajas que recibe', () => {
    const cajas: Cajas = [[id(1)], [], []];
    responder(cajas, id(1), 'lo-se');
    expect(cajas).toEqual([[id(1)], [], []]);
  });

  it('cuenta solo las tarjetas pedidas', () => {
    const cajas: Cajas = [[id(1)], ids(2, 2), [id(9)]];
    expect(contar(cajas, ids(1, 5))).toEqual({ sinVer: 2, cajas: [1, 2, 0] });
  });

  it('podar quita las que ya no existen', () => {
    expect(podar([[id(1), id(2)], [id(3)], [id(4)]], new Set([id(2), id(4)]))).toEqual([
      [id(2)],
      [],
      [id(4)],
    ]);
  });
});

describe('las rondas', () => {
  it('orden: las de «Repasar», las no vistas, la caja 2 y la caja 3', () => {
    const cajas: Cajas = [[id(5)], [id(3)], [id(1)]];
    expect(armarRonda(cajas, ids(1, 6))).toEqual([id(5), id(2), id(4), id(6), id(3), id(1)]);
  });

  it('no pasa del tope y solo trae tarjetas de las pedidas', () => {
    const cajas: Cajas = [[id(99)], [], []];
    const ronda = armarRonda(cajas, ids(1, 40));
    expect(ronda).toEqual(ids(1, TARJETAS_POR_RONDA));
  });

  it('con todo en la caja 3, rota: ninguna se queda sin salir', () => {
    const pedidas = ids(1, TARJETAS_POR_RONDA * 2 + 1);
    let cajas: Cajas = [[], [], pedidas];
    const salieron = new Set<string>();
    for (let r = 0; r < 3; r++) {
      for (const t of armarRonda(cajas, pedidas)) {
        salieron.add(t);
        cajas = responder(cajas, t, 'lo-se');
      }
    }
    expect(salieron.size).toBe(pedidas.length);
  });

  it('«Lo sé» la saca; «Repasar» la trae de vuelta tras otras pocas', () => {
    const ronda = ids(1, 6);
    expect(avanzar(ronda, 'lo-se')).toEqual(ids(2, 5));
    expect(avanzar(ronda, 'repasar').indexOf(id(1))).toBe(VUELVE_TRAS);
    expect(avanzar(ronda, 'repasar')).toHaveLength(6);
  });

  it('con pocas tarjetas, la de «Repasar» va al final; sola, vuelve a salir', () => {
    expect(avanzar([id(1), id(2)], 'repasar')).toEqual([id(2), id(1)]);
    expect(avanzar([id(1)], 'repasar')).toEqual([id(1)]);
    expect(avanzar([id(1)], 'lo-se')).toEqual([]);
    expect(avanzar([], 'repasar')).toEqual([]);
  });
});

describe('lo guardado en el navegador', () => {
  const conTexto = (texto: string): AlmacenFalso => {
    const almacen = new AlmacenFalso();
    almacen.datos.set(CLAVE, texto);
    return almacen;
  };

  it('la clave lleva la materia y solo admite las del sitio', () => {
    expect(claveCompleta(claveTarjetas(MATERIA))).toBe(CLAVE);
    for (const mala of ['', 'otra', '__proto__', 'estructura-de-datos:x']) {
      expect(() => claveTarjetas(mala), mala).toThrow();
    }
  });

  it('acepta tres cajas bien formadas y devuelve una copia', () => {
    const cajas = [[id(1)], [], [id(2)]];
    const r = validarCajas(cajas);
    expect(r).toEqual({ ok: true, valor: cajas });
    expect(r.ok && r.valor[0]).not.toBe(cajas[0]);
  });

  it.each([
    ['nada', null],
    ['un texto', 'hola'],
    ['un objeto con forma de lista', { 0: [], 1: [], 2: [], length: 3 }],
    ['dos cajas', [[], []]],
    ['cuatro cajas', [[], [], [], []]],
    ['una caja que no es lista', [[], {}, []]],
    ['un identificador que no es texto', [[1], [], []]],
    ['un identificador corto', [['abc'], [], []]],
    ['mayúsculas', [['ABCDEF01'], [], []]],
    ['HTML', [['<img src=x>'], [], []]],
    ['un salto de línea al final', [[`${id(1)}\n`], [], []]],
    ['la misma tarjeta en dos cajas', [[id(1)], [id(1)], []]],
    ['la misma tarjeta dos veces en una caja', [[], [id(1), id(1)], []]],
    ['una caja enorme', [ids(1, MAX_TARJETAS + 1), [], []]],
    ['demasiadas entre todas', [ids(1, MAX_TARJETAS), [id(MAX_TARJETAS + 1)], []]],
  ])('rechaza %s', (_caso, valor) => {
    expect(validarCajas(valor).ok).toBe(false);
  });

  it.each([
    ['JSON roto', '[[['],
    ['JSON de otra forma', '{"__proto__":{"polluted":1}}'],
    ['un valor enorme', `[["${'a'.repeat(MAX_CARACTERES_VALOR)}"],[],[]]`],
  ])('%s: se descarta, se borra y se empieza de cero', (_caso, texto) => {
    const almacen = conTexto(texto);
    expect(leer(claveTarjetas(MATERIA), almacen)).toEqual(CAJAS_VACIAS);
    expect(almacen.datos.has(CLAVE)).toBe(false);
    expect(({} as Record<string, unknown>)['polluted']).toBeUndefined();
  });

  it('el máximo de tarjetas cabe en el tope de tamaño de un valor', () => {
    expect(JSON.stringify([ids(1, MAX_TARJETAS), [], []]).length).toBeLessThan(
      MAX_CARACTERES_VALOR,
    );
  });

  it('anota, sobrevive a otra visita y descarta las tarjetas retiradas', () => {
    const almacen = new AlmacenFalso();
    const todas = new Set(ids(1, 3));
    expect(guardadoTarjetas(MATERIA, todas, almacen).anotar(id(1), 'repasar')).toBe(true);
    expect(guardadoTarjetas(MATERIA, todas, almacen).leer()).toEqual([[id(1)], [], []]);
    const sinLaUno = new Set(ids(2, 2));
    const despues = guardadoTarjetas(MATERIA, sinLaUno, almacen);
    expect(despues.leer()).toEqual(CAJAS_VACIAS);
    despues.anotar(id(2), 'lo-se');
    expect(almacen.datos.get(CLAVE)).toBe(JSON.stringify([[], [id(2)], []]));
  });

  it('tras borrar los datos, la siguiente respuesta no revive las anteriores', () => {
    const almacen = new AlmacenFalso();
    const guardado = guardadoTarjetas(MATERIA, new Set(ids(1, 3)), almacen);
    guardado.anotar(id(1), 'lo-se');
    expect(contarPropias(almacen)).toBe(1);
    borrarTodo(almacen);
    expect(contarPropias(almacen)).toBe(0);
    guardado.anotar(id(2), 'lo-se');
    expect(guardado.leer()).toEqual([[], [id(2)], []]);
  });

  it('no pisa lo que anotó otra pestaña', () => {
    const almacen = new AlmacenFalso();
    const todas = new Set(ids(1, 3));
    const una = guardadoTarjetas(MATERIA, todas, almacen);
    const otra = guardadoTarjetas(MATERIA, todas, almacen);
    una.leer();
    otra.anotar(id(2), 'repasar');
    una.anotar(id(1), 'repasar');
    expect(una.leer()[0]).toEqual([id(2), id(1)]);
  });

  it('sin almacén o con la cuota llena, sigue en memoria y lo dice; olvidar lo suelta', () => {
    const lleno = new AlmacenFalso();
    lleno.lleno = true;
    for (const almacen of [null, lleno]) {
      const guardado = guardadoTarjetas(MATERIA, new Set(ids(1, 3)), almacen);
      expect(guardado.anotar(id(1), 'lo-se')).toBe(false);
      expect(guardado.anotar(id(1), 'lo-se')).toBe(false);
      expect(guardado.leer()).toEqual([[], [], [id(1)]]);
      guardado.olvidar();
      expect(guardado.leer()).toEqual(CAJAS_VACIAS);
    }
  });
});

describe('gruposDeRepaso', () => {
  const unidadDelSilabo = (numero: string) => ({ numero, titulo: `U ${numero}`, subtemas: [] });
  const contenido = (unidad: string, preguntas: readonly string[]) => ({
    unidad,
    quiz: [],
    tarjetas: preguntas.map((pregunta) => ({ pregunta, respuesta: 'r' })),
  });

  it('sigue el orden del sílabo, incluye la Unidad 0 y omite las no publicadas', () => {
    const indice = indiceDeMateria(
      MATERIA,
      [unidadDelSilabo('0'), unidadDelSilabo('1.1'), unidadDelSilabo('1.2')],
      ['1.1', '0'],
    );
    const grupos = gruposDeRepaso(indice, [contenido('1.1', ['b']), contenido('0', ['a'])]);
    expect(grupos.map((g) => g.numero)).toEqual(['0', '1.1']);
    expect(grupos.map((g) => g.tarjetas[0]?.pregunta)).toEqual(['a', 'b']);
  });

  it('el identificador depende de la unidad y la pregunta, no de la posición', () => {
    expect(idTarjeta('1.1', 'x')).toMatch(ID_TARJETA);
    expect(idTarjeta('1.1', 'x')).toBe(idTarjeta('1.1', 'x'));
    expect(idTarjeta('1.1', 'x')).not.toBe(idTarjeta('1.2', 'x'));
    expect(idTarjeta('1.1', 'x')).not.toBe(idTarjeta('1.1', 'y'));
  });

  it('una unidad publicada sin contenido o dos tarjetas iguales detienen el build', () => {
    const indice = indiceDeMateria(MATERIA, [unidadDelSilabo('0')], ['0']);
    expect(() => gruposDeRepaso(indice, [])).toThrow(/no trae su contenido/);
    expect(() => gruposDeRepaso(indice, [contenido('0', ['a', 'a'])])).toThrow(/mismo/);
  });
});
