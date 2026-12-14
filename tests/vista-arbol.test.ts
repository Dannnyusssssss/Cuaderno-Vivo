// Lo que se dibuja en cada paso de los árboles de la 2.4 (src/lib/vista-arbol.ts),
// compartido por el build y las islas: columnas de inorden estables en toda la
// corrida, nodos de una fila sin pisarse, el hueco del nuevo, estados que no
// dependen solo del color, marcos del árbol B que no cambian al avanzar, el SVG
// solo con etiquetas y atributos de la lista blanca, y el borde de «Tus datos».

import { describe, expect, it } from 'vitest';
import { TOPES_ARBOL, type OperacionBinaria } from '../src/engines/arbol-comun.ts';
import type { NodoMulti } from '../src/engines/arbol-b.ts';
import { ATRIBUTOS_SVG, ETIQUETAS_SVG, num, svg, type ElementoSvg } from '../src/lib/svg-datos.ts';
import {
  EJEMPLOS_BINARIO,
  EJEMPLOS_MULTIVIA,
  MEDIDAS_ANCHO,
  MEDIDAS_ESTRECHO,
  TIPOS_BINARIO,
  TIPOS_MULTIVIA,
  avisoOperaciones,
  claveInicial,
  dibujoMultivia,
  marcoBinario,
  marcoMultivia,
  pasosBinario,
  pasosMultivia,
  svgBinario,
  svgMultivia,
  textosMultivia,
  validarDatosArbolBinario,
  validarDatosArbolMultivia,
  valorOperacion,
  vistaBinaria,
  type TipoBinario,
} from '../src/lib/vista-arbol.ts';

/** Generador con semilla fija (los casos al azar se repiten igual en cada corrida). */
function azar(semilla: number) {
  let s = semilla >>> 0;
  return (n: number) => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s % n;
  };
}

function casoAlAzar(r: (n: number) => number) {
  const cuantas = 1 + r(TOPES_ARBOL.maxCantidad);
  const claves = Array.from({ length: cuantas }, () => r(100));
  const tipos = ['insertar', 'buscar', 'eliminar'] as const;
  const ops: OperacionBinaria[] = Array.from({ length: r(5) }, () => {
    const t = r(5);
    if (t === 4) return { tipo: 'recorrido', orden: 'inorden' };
    return {
      tipo: tipos[t % 3] ?? 'buscar',
      clave: r(3) === 0 ? r(100) : (claves[r(claves.length)] ?? 0),
    };
  });
  return { claves, ops };
}

const corrida = (
  tipo: TipoBinario,
  claves: readonly number[],
  ops: readonly OperacionBinaria[],
) => {
  const pasos = pasosBinario(tipo, claves, ops);
  const vistas = pasos.map((_, k) => vistaBinaria(tipo, pasos, k));
  return { pasos, vistas, marco: marcoBinario(vistas) };
};

/** El valor, o falla el test si no está. */
function hay<T>(x: T | undefined): T {
  if (x === undefined) throw new Error('falta un valor');
  return x;
}

/** Todos los elementos de un dibujo. */
function elementos(el: ElementoSvg): ElementoSvg[] {
  return [el, ...(el.hijos ?? []).flatMap(elementos)];
}

describe('árbol binario: columnas de inorden y filas por nivel', () => {
  const r = azar(2024);
  const casos = [
    ...TIPOS_BINARIO.flatMap((tipo) =>
      EJEMPLOS_BINARIO[tipo].map((e) => ({ tipo, claves: e.claves, ops: e.operaciones })),
    ),
    ...Array.from({ length: 150 }, (_, i) => ({
      tipo: TIPOS_BINARIO[i % 2] ?? 'abb',
      ...(({ claves, ops }) => ({ claves, ops }))(casoAlAzar(r)),
    })),
  ];

  it.each(casos.slice(0, 9))(
    '$tipo $claves: la columna es el rango de la clave en toda la corrida',
    ({ tipo, claves, ops }) => {
      const { vistas, marco } = corrida(tipo, claves, ops);
      expect(marco.claves).toEqual([...new Set(marco.claves)].sort((a, b) => a - b));
      for (const v of vistas) {
        for (const x of v.nodos) expect(marco.claves).toContain(x.clave);
        // Los nodos vienen en inorden: sus claves, de menor a mayor (o iguales al copiar el sucesor).
        const orden = v.nodos.map((x) => x.clave);
        expect(orden).toEqual([...orden].sort((a, b) => a - b));
      }
    },
  );

  it('en cada paso de 160 corridas, dos nodos de una fila (o el hueco) están a dos columnas o más', () => {
    for (const { tipo, claves, ops } of casos) {
      const { vistas, marco } = corrida(tipo, claves, ops);
      for (const v of vistas) {
        const puestos = [
          ...v.nodos.map((x) => ({ col: marco.claves.indexOf(x.clave), fila: x.fila, id: x.id })),
          ...(v.hueco
            ? [{ col: marco.claves.indexOf(v.hueco.clave), fila: v.hueco.fila, id: -1 }]
            : []),
        ];
        for (const a of puestos) {
          expect(a.fila).toBeLessThan(marco.filas);
          for (const b of puestos) {
            if (a.id < b.id && a.fila === b.fila) {
              expect(Math.abs(a.col - b.col), `${tipo} ${claves.join(' ')}`).toBeGreaterThanOrEqual(
                2,
              );
            }
          }
        }
      }
    }
  });

  it('el dibujo no cambia de tamaño al avanzar, y con 12 claves el estrecho cabe a 320 px', () => {
    for (const { tipo, claves, ops } of casos.slice(0, 40)) {
      const { vistas, marco } = corrida(tipo, claves, ops);
      for (const m of [MEDIDAS_ANCHO, MEDIDAS_ESTRECHO]) {
        const tamanos = new Set(vistas.map((v) => svgBinario(v, marco, m).atributos['viewBox']));
        expect(tamanos.size).toBe(1);
      }
    }
    const doce = corrida('abb', [50, 30, 70, 20, 40, 60, 80, 10, 25, 35, 45, 65], []);
    const ancho = Number(
      svgBinario(hay(doce.vistas.at(-1)), doce.marco, MEDIDAS_ESTRECHO).atributos['width'],
    );
    // 320 px menos los márgenes de la página y el relleno de la escena.
    expect(ancho).toBeLessThanOrEqual(260);
  });

  it('el hueco: dónde irá el nuevo, desde el paso 0 y hasta que se crea', () => {
    const { pasos, vistas } = corrida('abb', [50, 30, 70], [{ tipo: 'insertar', clave: 65 }]);
    expect(vistas[0]?.hueco).toEqual({ clave: 50, fila: 0, padre: null });
    expect(vistas[0]?.descripcion).toContain('Hueco para el 50: irá en la raíz.');
    const k = pasos.findIndex((p) => p.etiqueta === 'Insertar 65');
    expect(vistas[k]?.hueco).toMatchObject({ clave: 65, fila: 2 });
    expect(vistas[k]?.descripcion).toContain('irá como hijo izquierdo de 70');
    // Al crearlo, el hueco se va y el nodo queda en su lugar.
    const creado = pasos.findIndex((p, i) => i > k && p.linea === 'insertar.crea');
    expect(vistas[creado]?.hueco).toBeNull();
    expect(vistas[creado]?.nodos.find((x) => x.clave === 65)?.fila).toBe(2);
    // Buscar, eliminar o insertar una repetida no tienen hueco.
    const otro = corrida(
      'abb',
      [50, 30],
      [
        { tipo: 'insertar', clave: 30 },
        { tipo: 'eliminar', clave: 30 },
      ],
    );
    const ops = otro.pasos
      .map((p, i) => ({ p, v: otro.vistas[i] }))
      .filter(({ p }) => p.operacion >= 2);
    expect(ops.every(({ v }) => v?.hueco === null)).toBe(true);
  });

  it('estados: el del paso, a eliminar, encontrado con ✓, camino y sus ramas', () => {
    const buscar = corrida('abb', [50, 30, 70, 60], [{ tipo: 'buscar', clave: 60 }]);
    const fin = buscar.vistas.findLast((v) => v.nodos.some((x) => x.estado === 'encontrado'));
    const sesenta = fin?.nodos.find((x) => x.clave === 60);
    expect(sesenta).toMatchObject({ estado: 'encontrado', insignia: '✓', rama: 'camino' });
    expect(fin?.nodos.find((x) => x.clave === 50)?.estado).toBe('camino');
    expect(fin?.nodos.find((x) => x.clave === 70)).toMatchObject({
      estado: 'camino',
      rama: 'camino',
    });
    expect(fin?.variables).toContain('✓ encontrado');
    expect(fin?.descripcion).toContain('Encontrado: 60.');
    const eliminar = corrida('abb', [50, 30], [{ tipo: 'eliminar', clave: 30 }]);
    expect(
      eliminar.vistas.some((v) => v.nodos.some((x) => x.clave === 30 && x.estado === 'problema')),
    ).toBe(true);
  });

  it('AVL: el fe en cada nodo, z, y, x en insignias y los enlaces nuevos discontinuos', () => {
    const { pasos, vistas, marco } = corrida('avl', [30, 20, 10], []);
    const k = pasos.findIndex((p) => p.linea === 'balancear.fe');
    const antes = vistas[k];
    expect(antes?.nodos.map((x) => [x.clave, x.insignia, x.estado])).toEqual([
      [10, 'x', null],
      [20, 'y', 'actual'],
      [30, 'z', 'problema'],
    ]);
    expect(antes?.descripcion).toContain('Desequilibrado: 30 (fe +2).');
    expect(antes?.descripcion).toContain('Rotación: z = 30, y = 20, x = 10.');
    const dibujo = elementos(svgBinario(hay(antes), marco, MEDIDAS_ANCHO));
    expect(
      dibujo.filter((e) => e.atributos['class'] === 'arboles__fe').map((e) => e.texto),
    ).toEqual(['0', '+1', '+2']);
    expect(dibujo.filter((e) => e.atributos['data-desequilibrado'] === '')).toHaveLength(1);
    const rota = vistas[pasos.findIndex((p) => p.linea === 'balancear.rotDer')];
    expect(rota?.nodos.find((x) => x.clave === 30)?.rama).toBe('nueva');
    const ramas = elementos(svgBinario(hay(rota), marco, MEDIDAS_ANCHO)).filter(
      (e) => e.atributos['class'] === 'arboles__rama',
    );
    expect(ramas.map((e) => e.atributos['data-estado'])).toContain('nueva');
    // El ABB no lleva fe.
    const abb = corrida('abb', [30, 20, 10], []);
    const sinFe = elementos(svgBinario(hay(abb.vistas.at(-1)), abb.marco, MEDIDAS_ANCHO));
    expect(sinFe.some((e) => e.atributos['class'] === 'arboles__fe')).toBe(false);
  });

  it('variables: las del motor, o n y altura si no hay', () => {
    const { vistas } = corrida('abb', [50, 30, 70], []);
    expect(vistas[0]?.variables).toBe('n = 0 · altura = 0');
    expect(vistas[1]?.variables).toBe('x\u00a0=\u00a050 · r\u00a0=\u00a0NULL');
    expect(vistas[0]?.descripcion).toMatch(/^ABB vacío\./);
    expect(vistas.at(-1)?.descripcion).toMatch(/^ABB con 3 nodos: 50 \(30, 70\)\./);
  });
});

describe('árbol B y B+: dos modos con su marco', () => {
  const r = azar(77);
  const casos = [
    ...TIPOS_MULTIVIA.flatMap((tipo) =>
      EJEMPLOS_MULTIVIA[tipo].map((e) => ({ tipo, m: e.m, claves: e.claves, ops: e.operaciones })),
    ),
    ...Array.from({ length: 60 }, (_, i) => {
      const claves = Array.from({ length: 1 + r(12) }, () => r(100));
      return {
        tipo: TIPOS_MULTIVIA[i % 2] ?? 'b',
        m: (3 + r(2)) as 3 | 4,
        claves,
        ops: Array.from({ length: r(4) }, () => ({
          tipo: 'eliminar' as const,
          clave: claves[r(claves.length)] ?? 0,
        })),
      };
    }),
  ];

  it('el marco reserva el mayor dibujo de la corrida y no cambia al avanzar', () => {
    for (const { tipo, m, claves, ops } of casos) {
      const pasos = pasosMultivia(tipo, m, claves, ops);
      const marco = marcoMultivia(pasos);
      for (const paso of pasos) {
        for (const modo of ['arriba', 'lado'] as const) {
          const d = dibujoMultivia(paso, modo);
          expect(d.ancho).toBeLessThanOrEqual(marco[modo].ancho);
          expect(d.alto).toBeLessThanOrEqual(marco[modo].alto);
          const el = svgMultivia(paso, modo, marco, 'p');
          expect(el.atributos['viewBox']).toBe(
            `0 0 ${String(marco[modo].ancho)} ${String(marco[modo].alto)}`,
          );
          // Ninguna caja se sale del marco.
          for (const rect of elementos(el).filter(
            (e) => e.atributos['class'] === 'arboles__borde',
          )) {
            expect(Number(rect.atributos['x'])).toBeGreaterThanOrEqual(0);
            expect(
              Number(rect.atributos['x']) + Number(rect.atributos['width']),
            ).toBeLessThanOrEqual(marco[modo].ancho + 0.1);
          }
        }
      }
    }
  });

  it('dos cajas de un mismo nivel nunca se pisan', () => {
    for (const { tipo, m, claves, ops } of casos) {
      for (const paso of pasosMultivia(tipo, m, claves, ops)) {
        for (const modo of ['arriba', 'lado'] as const) {
          const { cajas, altoCaja } = dibujoMultivia(paso, modo);
          for (const a of cajas) {
            for (const b of cajas) {
              if (a === b) continue;
              const separadas =
                a.x + a.w <= b.x ||
                b.x + b.w <= a.x ||
                a.y + altoCaja <= b.y ||
                b.y + altoCaja <= a.y;
              expect(separadas).toBe(true);
            }
          }
        }
      }
    }
  });

  it('B+: guías grises arriba, una flecha por cada hoja que tiene siguiente', () => {
    const ejemplo = EJEMPLOS_MULTIVIA.bmas[0];
    const pasos = pasosMultivia('bmas', ejemplo?.m, ejemplo?.claves, ejemplo?.operaciones);
    const ultimo = pasos.at(-1);
    if (ultimo === undefined) throw new Error('sin pasos');
    const hojas = (n: NodoMulti): NodoMulti[] => (n.hijos ? n.hijos.flatMap(hojas) : [n]);
    const marco = marcoMultivia(pasos);
    for (const modo of ['arriba', 'lado'] as const) {
      const el = elementos(svgMultivia(ultimo, modo, marco, `punta-${modo}`));
      expect(el.filter((e) => e.atributos['class'] === 'arboles__enlace')).toHaveLength(
        hojas(ultimo.arbol).length - 1,
      );
      expect(el.filter((e) => e.atributos['marker-end'] === `url(#punta-${modo})`)).toHaveLength(
        hojas(ultimo.arbol).length - 1,
      );
      expect(
        el.filter((e) => e.etiqueta === 'marker' && e.atributos['id'] === `punta-${modo}`),
      ).toHaveLength(1);
      expect(dibujoMultivia(ultimo, modo).cajas.filter((c) => c.guia).length).toBeGreaterThan(0);
    }
    expect(textosMultivia(ultimo).descripcion).toMatch(/Hojas enlazadas: \[3, 5\] → /);
    // El árbol B no tiene enlaces ni guías.
    const b = pasosMultivia('b', 3, ejemplo?.claves, []).at(-1);
    if (b === undefined) throw new Error('sin pasos');
    expect(
      elementos(svgMultivia(b, 'arriba', marcoMultivia([b]), 'x')).some(
        (e) => e.etiqueta === 'marker',
      ),
    ).toBe(false);
    expect(dibujoMultivia(b, 'lado').cajas.some((c) => c.guia)).toBe(false);
  });

  it('estados: desborde discontinuo, la clave que sube resaltada, el árbol vacío como hueco', () => {
    const pasos = pasosMultivia('b', 3, [10, 20, 5], []);
    const desborde = pasos.find((p) => p.linea === 'insertar.desborde');
    if (desborde === undefined) throw new Error('sin desborde');
    const [caja] = dibujoMultivia(desborde, 'arriba').cajas;
    expect(caja?.estado).toBe('problema');
    expect(caja?.marcadas).toEqual([false, true, false]);
    expect(textosMultivia(desborde).variables).toBe(
      'm = 3 · máx. 2 claves · mín. 1 · x\u00a0=\u00a05 · medio\u00a0=\u00a01',
    );
    const [vacio] = dibujoMultivia(pasos[0] ?? desborde, 'lado').cajas;
    expect(vacio?.estado).toBe('hueco');
    const bmas = pasosMultivia('bmas', 4, [1], [])[0];
    if (bmas === undefined) throw new Error('sin pasos');
    expect(textosMultivia(bmas).variables).toBe('m = 4 · máx. 3 claves · mín. 1 · hojas mín. 2');
  });
});

describe('SVG como datos: solo listas blancas', () => {
  it('una coordenada no finita detiene el dibujo', () => {
    expect(() => num(Number.NaN)).toThrow(/no finita/);
    expect(() => num(Infinity)).toThrow(/no finita/);
    expect(num(12.34)).toBe('12.3');
  });

  it('svg() rechaza etiquetas y atributos fuera de la lista', () => {
    expect(() => svg('script' as 'g', {})).toThrow(/etiqueta/);
    for (const nombre of ['onclick', 'href', 'xlink:href', 'style', 'onload', 'ONCLICK']) {
      expect(() => svg('g', { [nombre]: 'x' }), nombre).toThrow(/atributo/);
    }
    expect(svg('g', { class: 'a', id: undefined })).toEqual({
      etiqueta: 'g',
      atributos: { class: 'a' },
    });
  });

  it('los dibujos de los ejemplos solo usan etiquetas y atributos de la lista, sin manejadores', () => {
    const dibujos: ElementoSvg[] = [];
    for (const tipo of TIPOS_BINARIO) {
      for (const e of EJEMPLOS_BINARIO[tipo]) {
        const { vistas, marco } = corrida(tipo, e.claves, e.operaciones);
        for (const v of vistas) dibujos.push(svgBinario(v, marco, MEDIDAS_ESTRECHO));
      }
    }
    for (const tipo of TIPOS_MULTIVIA) {
      for (const e of EJEMPLOS_MULTIVIA[tipo]) {
        const pasos = pasosMultivia(tipo, e.m, e.claves, e.operaciones);
        const marco = marcoMultivia(pasos);
        for (const p of pasos)
          dibujos.push(svgMultivia(p, 'arriba', marco, 'p'), svgMultivia(p, 'lado', marco, 'q'));
      }
    }
    for (const el of dibujos.flatMap(elementos)) {
      expect(ETIQUETAS_SVG).toContain(el.etiqueta);
      for (const nombre of Object.keys(el.atributos)) {
        expect(ATRIBUTOS_SVG.has(nombre), nombre).toBe(true);
        expect(nombre.toLowerCase().startsWith('on')).toBe(false);
      }
    }
  });
});

describe('«Tus datos»: borde de validación', () => {
  it('árbol binario: claves, operación de la lista y su clave', () => {
    expect(validarDatosArbolBinario('50 30 70', 'buscar', '30')).toEqual({
      ok: true,
      valor: { claves: [50, 30, 70], operaciones: [{ tipo: 'buscar', clave: 30 }] },
    });
    expect(validarDatosArbolBinario('50 30', 'ninguna', 'no importa')).toMatchObject({
      ok: true,
      valor: { operaciones: [] },
    });
    // Un recorrido no usa la clave: no la valida.
    expect(validarDatosArbolBinario('50', 'niveles', '¿?')).toMatchObject({
      ok: true,
      valor: { operaciones: [{ tipo: 'recorrido', orden: 'niveles' }] },
    });
  });

  it.each([
    ['', 'buscar', '1', 'claves'],
    ['1 2 3 4 5 6 7 8 9 10 11 12 13', 'ninguna', '1', 'claves'],
    ['100', 'ninguna', '1', 'claves'],
    ['5', 'recorrido', '1', 'operacion'],
    ['5', '__proto__', '1', 'operacion'],
    ['5', 'Buscar', '1', 'operacion'],
    ['5', 'constructor', '1', 'operacion'],
    ['5', undefined, '1', 'operacion'],
    ['5', 'eliminar', '100', 'clave'],
    ['5', 'insertar', '-1', 'clave'],
    ['5', 'insertar', '', 'clave'],
    ['5', 'insertar', '1e1', 'clave'],
    ['5', 'insertar', '<b>1</b>', 'clave'],
    ['5', 'buscar', '٣', 'clave'],
  ])('%j · %j · %j → falla en %s', (claves, op, clave, campo) => {
    const r = validarDatosArbolBinario(claves, op, clave);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.campo).toBe(campo);
  });

  it('árbol B: claves y orden 3 o 4 (aunque el selector se haya manipulado)', () => {
    expect(validarDatosArbolMultivia('10 20 5', '4')).toEqual({
      ok: true,
      valor: { claves: [10, 20, 5], m: 4, operaciones: [] },
    });
    for (const orden of ['5', '2', '3.0', ' 3', '', null, 3, '__proto__']) {
      const r = validarDatosArbolMultivia('10', orden);
      expect(r.ok, String(orden)).toBe(false);
      if (!r.ok) expect(r.campo).toBe('orden');
    }
    expect(validarDatosArbolMultivia('10 x', '3')).toMatchObject({ ok: false, campo: 'claves' });
  });

  it('el formulario representa una operación; un ejemplo con varias se avisa', () => {
    expect(valorOperacion([])).toBe('ninguna');
    expect(valorOperacion([{ tipo: 'eliminar', clave: 4 }])).toBe('eliminar');
    expect(valorOperacion([{ tipo: 'recorrido', orden: 'postorden' }])).toBe('postorden');
    const dos: OperacionBinaria[] = [
      { tipo: 'eliminar', clave: 20 },
      { tipo: 'eliminar', clave: 40 },
    ];
    expect(valorOperacion(dos)).toBe('ninguna');
    expect(claveInicial([7, 8], [])).toBe(7);
    expect(claveInicial([7, 8], [{ tipo: 'buscar', clave: 8 }])).toBe(8);
    expect(avisoOperaciones(dos, 2)).toBe(
      'Tras construir el árbol, este ejemplo hace: Eliminar 20 → Eliminar 40. Si cambias los datos y pulsas «Usar», se aplica solo lo que diga el formulario.',
    );
    expect(avisoOperaciones(dos.slice(0, 1), 2)).toBe('');
  });
});
