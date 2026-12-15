// Editor «Tu grafo» (Hito 7 C1; SECURITY.md \u00A720.2): el borde de validación
// (etiqueta, peso, vértice elegido, interruptor) y las operaciones del editor.
// Unitarios, entradas hostiles (prototipos, getters, iteradores, Unicode y
// caracteres de control, colisiones, límites) y fuzz contra un modelo de
// referencia escrito aparte. Lo que el editor acepta, el motor lo admite.

import { afterEach, describe, expect, it } from 'vitest';
import {
  EJEMPLOS_BIPARTITO,
  EJEMPLOS_DIJKSTRA,
  EJEMPLOS_RECORRIDOS,
  EJEMPLOS_REPRESENTACION,
  EJEMPLO_CLASE,
  ETIQUETA_VERTICE,
  TOPES_GRAFO,
  comprobarGrafo,
  type EjemploGrafo,
} from '../src/engines/grafo-comun.ts';
import {
  agregarArista,
  agregarVertice,
  cambiarDirigido,
  contador,
  editorDesdeEjemplo,
  elegirEjemplo,
  entradaGrafo,
  fichaArista,
  quitarArista,
  quitarVertice,
  usarGrafo,
  type Cambio,
  type EstadoEditor,
} from '../src/lib/editor-grafo.ts';
import {
  MAX_CARACTERES_ETIQUETA,
  MAX_CARACTERES_PESO,
  validarEtiquetaVertice,
  validarInterruptor,
  validarPesoArista,
  validarVerticeElegido,
  type Resultado,
} from '../src/lib/validation.ts';

const { pesoMin, pesoMax, maxVertices, maxAristas } = TOPES_GRAFO;
const peso = (x: unknown) => validarPesoArista(x, pesoMin, pesoMax);

/** El valor de un resultado que debe ser ok (falla el test si no). */
function valor<T>(r: Resultado<T>): T {
  if (!r.ok) throw new Error(`Se esperaba ok y llegó: ${r.error}`);
  return r.valor;
}
function fallo<T>(r: Resultado<T>): string {
  if (r.ok) throw new Error('Se esperaba un error y llegó ok.');
  return r.error;
}
const estadoDe = (r: Resultado<Cambio>): EstadoEditor => valor(r).estado;

/** Caracteres que un mensaje nunca debe pintar tal cual (control, invisibles, bidi). */
const PELIGROSOS =
  /[\u0000-\u001F\u007F-\u009F\u00AD\u200B-\u200F\u2028-\u202E\u2060-\u206F\uFEFF]/u;

function mulberry(semilla: number): () => number {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Un grafo vacío salvo los vértices dados (a partir de un ejemplo y quitando). */
function grafoCon(vertices: readonly string[], dirigido: boolean, ponderado = true): EstadoEditor {
  const [primero = 'A', ...resto] = vertices;
  let e = editorDesdeEjemplo({
    nombre: 'base',
    origen: primero,
    grafo: { vertices: [primero], aristas: [], dirigido, ponderado },
  });
  for (const v of resto) e = estadoDe(agregarVertice(e, v));
  return e;
}

// ---------------------------------------------------------------------------
// Borde: etiqueta de vértice

describe('validarEtiquetaVertice', () => {
  it.each([
    ['A', 'A'],
    ['ZZZ', 'ZZZ'],
    ['ab', 'AB'],
    ['xYz', 'XYZ'],
    ['  c\t', 'C'],
    ['\tQR ', 'QR'],
  ])('acepta %j como %j', (entrada, esperada) => {
    expect(validarEtiquetaVertice(entrada)).toEqual({ ok: true, valor: esperada });
  });

  it.each([
    ['vacía', ''],
    ['solo espacios', '   '],
    ['cuatro letras', 'ABCD'],
    ['espacio en medio', 'A B'],
    ['cifra', 'A1'],
    ['solo cifras', '12'],
    ['guion', 'A-B'],
    ['HTML', '<b>'],
    ['comillas', '"A"'],
    ['ñ', 'Ñ'],
    ['tilde', 'É'],
    ['letra con tilde combinada', 'A\u0301'],
    ['ß (toUpperCase daría SS)', 'ß'],
    ['ı sin punto (toUpperCase daría I)', 'ı'],
    ['ligadura ﬀ', 'ﬀ'],
    ['A de ancho completo', '\uFF21'],
    ['A cirílica', '\u0410'],
    ['alfa griega', '\u0391'],
    ['A matemática (fuera del plano básico)', '\uD835\uDC00'],
    ['emoji', '😀'],
    ['espacio de ancho cero', 'A\u200B'],
    ['marca de inversión', '\u202EAB'],
    ['aislante bidi', '\u2066A\u2069'],
    ['NUL', 'A\u0000'],
    ['salto de línea', 'A\nB'],
    ['retorno', '\rA'],
    ['DEL', 'A\u007F'],
    ['espacio duro alrededor', '\u00A0A'],
    ['separador de línea alrededor', 'A\u2028'],
    ['BOM', '\uFEFFA'],
    ['guion suave', 'A\u00ADB'],
    ['sustituto suelto', 'A\uD800'],
    ['largo', 'A'.repeat(MAX_CARACTERES_ETIQUETA + 1)],
    ['una letra con espacios de más', `${' '.repeat(MAX_CARACTERES_ETIQUETA)}A`],
    ['enorme', 'A'.repeat(1_000_000)],
  ])('rechaza %s', (_, entrada) => {
    const e = fallo(validarEtiquetaVertice(entrada));
    expect(e).not.toMatch(PELIGROSOS);
    expect(e.length).toBeLessThan(140);
  });

  it.each([
    ['número', 5],
    ['null', null],
    ['undefined', undefined],
    ['lista', ['A']],
    ['String envuelto', new String('A')],
    ['objeto con toString', { toString: () => 'A' }],
    ['símbolo', Symbol('A')],
    ['booleano', true],
  ])('rechaza lo que no es texto: %s', (_, entrada) => {
    expect(validarEtiquetaVertice(entrada).ok).toBe(false);
  });

  it('nombra los caracteres invisibles como U+XXXX y dice cómo arreglar la tilde', () => {
    expect(fallo(validarEtiquetaVertice('A\u200B'))).toContain('U+200B');
    expect(fallo(validarEtiquetaVertice('\u202EAB'))).toContain('U+202E');
    expect(fallo(validarEtiquetaVertice('\u0410'))).toContain('U+0410');
    expect(fallo(validarEtiquetaVertice('😀'))).toContain('U+1F600');
    expect(fallo(validarEtiquetaVertice('AÑ'))).toBe(
      '«Ñ» (posición 2) no se admite: usa letras sin tilde ni ñ.',
    );
    expect(fallo(validarEtiquetaVertice('ABCD'))).toContain('más de 3 letras');
    // La posición es la del campo, con los espacios del principio.
    expect(fallo(validarEtiquetaVertice('  é'))).toBe(
      '«é» (posición 3) no se admite: usa letras sin tilde ni ñ.',
    );
    // × y ÷ están entre las letras latinas con tilde, pero no son letras.
    expect(fallo(validarEtiquetaVertice('A×B'))).toBe(
      '«×» (posición 2) no se admite: de 1 a 3 letras de la A a la Z.',
    );
    expect(fallo(validarEtiquetaVertice('÷'))).toContain('de la A a la Z');
  });

  it('equivale a ^[A-Za-z]{1,3}$ con espacios ASCII alrededor, en todas las cadenas cortas de un alfabeto de bordes', () => {
    // Vecinos de los extremos de A–Z y a–z, espacio, tabulador y otros alfabetos.
    const alfabeto = [
      'A',
      'Z',
      'a',
      'z',
      '@',
      '[',
      '`',
      '{',
      ' ',
      '\t',
      'Ñ',
      'ß',
      '\u200B',
      '1',
      '\u00A0',
    ];
    let casos = 0;
    const visitar = (s: string): void => {
      casos += 1;
      const r = validarEtiquetaVertice(s);
      const m = /^[ \t]*([A-Za-z]{1,3})[ \t]*$/.exec(s);
      if (m?.[1] === undefined) {
        expect(r.ok, JSON.stringify(s)).toBe(false);
      } else {
        expect(r, JSON.stringify(s)).toEqual({ ok: true, valor: m[1].toUpperCase() });
        expect(ETIQUETA_VERTICE.test(m[1].toUpperCase())).toBe(true);
      }
    };
    const generar = (prefijo: string, largo: number): void => {
      visitar(prefijo);
      if (largo === 0) return;
      for (const c of alfabeto) generar(prefijo + c, largo - 1);
    };
    generar('', 4);
    expect(casos).toBe(1 + 15 + 15 ** 2 + 15 ** 3 + 15 ** 4);
  });
});

// ---------------------------------------------------------------------------
// Borde: peso de una arista

describe('validarPesoArista', () => {
  it.each([
    ['1', 1],
    ['99', 99],
    [' 7 ', 7],
    ['\t42', 42],
    ['07', 7],
    ['007', 7],
  ])('acepta %j como %d', (entrada, esperado) => {
    expect(peso(entrada)).toEqual({ ok: true, valor: esperado });
  });

  it.each([
    ['0', 'cada arista cuesta al menos 1'],
    ['100', 'fuera del rango'],
    ['999', 'fuera del rango'],
    ['-5', 'sin negativos'],
    ['0007', 'con 3 cifras como máximo'],
    ['-05', 'sin negativos'],
    ['1-2', 'sin signos, decimales'],
    ['5-', 'sin signos, decimales'],
    ['5 -', 'sin signos, decimales'],
    ['-', 'sin signos, decimales'],
    ['+5', 'sin signos'],
    ['1.5', 'sin signos, decimales'],
    ['1,5', 'sin signos, decimales'],
    ['1e1', 'sin signos, decimales'],
    ['0x1', 'sin signos, decimales'],
    ['1 2', 'sin espacios en medio'],
    [' 4\t5 ', 'sin espacios en medio'],
    ['\u0665', 'sin signos, decimales'],
    ['\uFF15', 'sin signos, decimales'],
    ['\u00A05', 'sin signos, decimales'],
    ['5\u200B', 'sin signos, decimales'],
    ['Infinity', 'sin signos, decimales'],
    ['NaN', 'sin signos, decimales'],
    ['', 'Escribe el peso'],
    ['  ', 'Escribe el peso'],
    ['9'.repeat(MAX_CARACTERES_PESO + 1), 'solo un peso'],
    ['9'.repeat(1_000_000), 'solo un peso'],
  ])('rechaza %j y dice por qué', (entrada, motivo) => {
    const e = fallo(peso(entrada));
    expect(e).toContain(motivo);
    expect(e).not.toMatch(PELIGROSOS);
  });

  it.each([
    ['número (el campo da texto)', 7],
    ['null', null],
    ['String envuelto', new String('7')],
    ['objeto con valueOf', { valueOf: (): number => 7 }],
    ['lista', ['7']],
  ])('rechaza lo que no es texto: %s', (_, entrada) => {
    expect(peso(entrada).ok).toBe(false);
  });

  it('equivale a un entero ASCII de 1 a 3 cifras entre 1 y 99, en todas las cadenas cortas de un alfabeto de bordes', () => {
    const alfabeto = ['0', '1', '9', ' ', '\t', '-', '+', '.', 'e', '/', ':', '\u0665'];
    let casos = 0;
    const visitar = (s: string): void => {
      casos += 1;
      const m = /^[ \t]*([0-9]{1,3})[ \t]*$/.exec(s);
      const n = m?.[1] === undefined ? NaN : Number(m[1]);
      const esperado = n >= 1 && n <= 99;
      const r = peso(s);
      expect(r.ok, JSON.stringify(s)).toBe(esperado);
      if (r.ok) expect(r.valor).toBe(n);
    };
    const generar = (prefijo: string, largo: number): void => {
      visitar(prefijo);
      if (largo === 0) return;
      for (const c of alfabeto) generar(prefijo + c, largo - 1);
    };
    generar('', 4);
    expect(casos).toBe(1 + 12 + 12 ** 2 + 12 ** 3 + 12 ** 4);
  });

  it('lanza si las opciones son un error del código', () => {
    expect(() => validarPesoArista('5', 0, 99)).toThrow('Opciones');
    expect(() => validarPesoArista('5', 10, 5)).toThrow('Opciones');
    expect(() => validarPesoArista('5', 1, 1000)).toThrow('Opciones');
    expect(() => validarPesoArista('5', 1.5, 9)).toThrow('Opciones');
  });
});

// ---------------------------------------------------------------------------
// Borde: vértice elegido e interruptor

describe('validarVerticeElegido y validarInterruptor', () => {
  const vs = ['A', 'B', 'CD'];
  it('solo un texto idéntico a un vértice de la lista', () => {
    expect(validarVerticeElegido('CD', vs, 'el origen')).toEqual({ ok: true, valor: 'CD' });
    for (const x of [
      'a',
      ' A',
      'A ',
      'C',
      'D',
      'ABC',
      '',
      'A\u0000',
      '\u0410',
      '__proto__',
      'constructor',
    ]) {
      expect(fallo(validarVerticeElegido(x, vs, 'el origen'))).toBe(
        'Elige el origen de la lista de vértices.',
      );
    }
    for (const x of [0, null, undefined, new String('A'), ['A'], { toString: () => 'A' }]) {
      expect(validarVerticeElegido(x, vs, 'el origen').ok).toBe(false);
    }
  });

  it('el interruptor da solo true o false', () => {
    expect(validarInterruptor(true)).toEqual({ ok: true, valor: true });
    expect(validarInterruptor(false)).toEqual({ ok: true, valor: false });
    for (const x of ['true', 'false', 'on', 1, 0, null, undefined, new Boolean(true), {}]) {
      expect(validarInterruptor(x).ok).toBe(false);
    }
  });
});

// ---------------------------------------------------------------------------
// Editor: ejemplos

const TODOS: readonly EjemploGrafo[] = [
  ...EJEMPLOS_REPRESENTACION,
  ...EJEMPLOS_RECORRIDOS,
  ...EJEMPLOS_DIJKSTRA,
  ...EJEMPLOS_BIPARTITO,
];

describe('ejemplos en el editor', () => {
  it.each(TODOS.map((e) => [e.nombre, e] as const))(
    '«%s» se carga y vuelve al motor igual',
    (_, ejemplo) => {
      const e = editorDesdeEjemplo(ejemplo);
      expect(comprobarGrafo(entradaGrafo(e))).toEqual(comprobarGrafo(ejemplo.grafo));
      expect(valor(usarGrafo(e, ejemplo.origen)).origen).toBe(ejemplo.origen);
      expect(Object.isFrozen(e) && Object.isFrozen(e.vertices) && Object.isFrozen(e.aristas)).toBe(
        true,
      );
      for (const a of e.aristas) expect(Object.isFrozen(a)).toBe(true);
    },
  );

  it('el ejemplo de clase: contador y fichas', () => {
    const e = editorDesdeEjemplo(EJEMPLO_CLASE);
    expect(contador(e)).toBe('6 de 8 vértices · 9 de 20 aristas');
    expect(e.aristas.map((a) => fichaArista(a, e.dirigido))).toEqual([
      'A–B · 7',
      'A–C · 9',
      'A–F · 14',
      'B–C · 10',
      'B–D · 15',
      'C–D · 11',
      'C–F · 2',
      'D–E · 6',
      'E–F · 9',
    ]);
    expect(contador(grafoCon(['A'], false))).toBe('1 de 8 vértices · 0 de 20 aristas');
  });

  it('elegirEjemplo: lista blanca por el nombre exacto', () => {
    const r = valor(elegirEjemplo('Ejemplo de clase', TODOS));
    expect(r.aviso).toBe('Cargaste «Ejemplo de clase»: 6 de 8 vértices · 9 de 20 aristas.');
    for (const x of [
      'ejemplo de clase',
      ' Ejemplo de clase',
      'Ejemplo',
      '',
      0,
      null,
      new String('Ejemplo de clase'),
    ]) {
      expect(fallo(elegirEjemplo(x, TODOS))).toBe('Elige uno de los ejemplos.');
    }
  });

  it('un ejemplo del repo inválido es un error del código: lanza', () => {
    const malo = {
      nombre: 'malo',
      origen: 'A',
      grafo: {
        vertices: ['A'],
        aristas: [{ desde: 'A', hacia: 'A' }],
        dirigido: false,
        ponderado: false,
      },
    };
    expect(() => editorDesdeEjemplo(malo)).toThrow('Sin lazos');
  });
});

// ---------------------------------------------------------------------------
// Editor: vértices

describe('vértices', () => {
  it('agrega en orden alfabético, en mayúsculas, y avisa', () => {
    const r = valor(agregarVertice(grafoCon(['A', 'C'], false), ' b '));
    expect(r.estado.vertices).toEqual(['A', 'B', 'C']);
    expect(r.aviso).toBe('Agregaste el vértice B, todavía sin aristas.');
  });

  it('rechaza el repetido (también escrito en minúsculas) y dice por qué', () => {
    const e = grafoCon(['A', 'B'], false);
    for (const x of ['A', 'a', ' a\t']) {
      expect(fallo(agregarVertice(e, x))).toBe(
        'El vértice A ya está: cada vértice lleva un nombre distinto, porque las aristas y las tablas lo nombran por él.',
      );
    }
  });

  it('tope de 8 vértices', () => {
    const ocho = grafoCon(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'], false);
    expect(ocho.vertices).toHaveLength(maxVertices);
    expect(fallo(agregarVertice(ocho, 'I'))).toBe(
      'Ya hay 8 vértices, el tope del editor: quita uno para agregar otro.',
    );
    // El repetido se dice antes que el tope: es el motivo más preciso.
    expect(fallo(agregarVertice(ocho, 'A'))).toContain('ya está');
  });

  it('quitar un vértice quita sus aristas y lo explica', () => {
    let e = grafoCon(['A', 'B', 'C', 'D'], false);
    e = estadoDe(agregarArista(e, { desde: 'A', hacia: 'C', peso: '3' }));
    e = estadoDe(agregarArista(e, { desde: 'C', hacia: 'D', peso: '4' }));
    e = estadoDe(agregarArista(e, { desde: 'A', hacia: 'B', peso: '5' }));
    const r = valor(quitarVertice(e, 'C'));
    expect(r.estado.vertices).toEqual(['A', 'B', 'D']);
    expect(r.estado.aristas).toEqual([{ desde: 'A', hacia: 'B', peso: 5 }]);
    expect(r.aviso).toBe(
      'Quitaste el vértice C y sus 2 aristas (A–C y C–D): una arista no puede quedar sin uno de sus extremos.',
    );
    expect(valor(quitarVertice(e, 'B')).aviso).toContain('y su arista (A–B)');
    expect(valor(quitarVertice(grafoCon(['A', 'B'], false), 'B')).aviso).toBe(
      'Quitaste el vértice B (no tenía aristas).',
    );
  });

  it('no deja el grafo sin vértices; quitar uno que no está es un error', () => {
    expect(fallo(quitarVertice(grafoCon(['A'], false), 'A'))).toBe(
      'Un grafo necesita al menos un vértice: agrega otro antes de quitar A.',
    );
    expect(fallo(quitarVertice(grafoCon(['A', 'B'], false), 'Z'))).toBe(
      'Elige el vértice que quitas de la lista de vértices.',
    );
    // La «✕» manda la etiqueta exacta: en minúsculas no es un vértice.
    expect(quitarVertice(grafoCon(['A', 'B'], false), 'b').ok).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Editor: aristas

describe('aristas', () => {
  const nd = () => grafoCon(['A', 'B', 'C'], false);
  const di = () => grafoCon(['A', 'B', 'C'], true);

  it('agrega con su peso y avisa', () => {
    const r = valor(agregarArista(nd(), { desde: 'B', hacia: 'A', peso: ' 07 ' }));
    expect(r.estado.aristas).toEqual([{ desde: 'B', hacia: 'A', peso: 7 }]);
    expect(r.aviso).toBe('Agregaste la arista B–A · 7.');
    expect(valor(agregarArista(di(), { desde: 'A', hacia: 'B', peso: '1' })).aviso).toBe(
      'Agregaste la arista A→B · 1.',
    );
  });

  it('sin lazos, y dice por qué', () => {
    expect(fallo(agregarArista(nd(), { desde: 'A', hacia: 'A', peso: '3' }))).toBe(
      'Sin lazos: una arista de A a A no se admite (los grafos de esta unidad son simples: cada arista une dos vértices distintos).',
    );
  });

  it('repetida: en el mismo sentido, y al revés en un no dirigido', () => {
    const e = estadoDe(agregarArista(nd(), { desde: 'A', hacia: 'B', peso: '7' }));
    expect(fallo(agregarArista(e, { desde: 'A', hacia: 'B', peso: '9' }))).toBe(
      'La arista A–B ya está (pesa 7). Quítala primero si quieres cambiar su peso.',
    );
    expect(fallo(agregarArista(e, { desde: 'B', hacia: 'A', peso: '9' }))).toBe(
      'La arista B–A ya está como A–B (pesa 7): sin flechas, las dos son la misma. Quítala primero si quieres cambiar su peso.',
    );
  });

  it('en un dirigido, A→B y B→A son dos aristas distintas', () => {
    let e = estadoDe(agregarArista(di(), { desde: 'A', hacia: 'B', peso: '7' }));
    e = estadoDe(agregarArista(e, { desde: 'B', hacia: 'A', peso: '9' }));
    expect(e.aristas).toHaveLength(2);
    expect(fallo(agregarArista(e, { desde: 'A', hacia: 'B', peso: '9' }))).toBe(
      'La arista A→B ya está (pesa 7). Quítala primero si quieres cambiar su peso.',
    );
  });

  it('vértice inexistente y peso fuera de rango', () => {
    expect(fallo(agregarArista(nd(), { desde: 'Z', hacia: 'A', peso: '3' }))).toBe(
      'Elige el vértice «Desde» de la lista de vértices.',
    );
    expect(fallo(agregarArista(nd(), { desde: 'A', hacia: 'a', peso: '3' }))).toBe(
      'Elige el vértice «Hacia» de la lista de vértices.',
    );
    expect(fallo(agregarArista(nd(), { desde: 'A', hacia: 'B', peso: '100' }))).toContain(
      'fuera del rango',
    );
    expect(fallo(agregarArista(nd(), { desde: 'A', hacia: 'B' }))).toContain('Escribe el peso');
    expect(fallo(agregarArista(nd(), { desde: 'A', hacia: 'B', peso: 7 }))).toContain(
      'Escribe el peso',
    );
  });

  it('sin pesos, el peso no se lee', () => {
    const e = grafoCon(['A', 'B'], false, false);
    const r = valor(agregarArista(e, { desde: 'A', hacia: 'B', peso: 'basura' }));
    expect(r.estado.aristas).toEqual([{ desde: 'A', hacia: 'B', peso: null }]);
    expect(r.aviso).toBe('Agregaste la arista A–B.');
    expect(fallo(agregarArista(r.estado, { desde: 'B', hacia: 'A' }))).toBe(
      'La arista B–A ya está como A–B: sin flechas, las dos son la misma.',
    );
    expect(entradaGrafo(r.estado).aristas).toEqual([{ desde: 'A', hacia: 'B' }]);
  });

  it('tope de 20 aristas', () => {
    let e = grafoCon(['A', 'B', 'C', 'D', 'E', 'F', 'G'], false);
    let n = 0;
    outer: for (const u of e.vertices) {
      for (const v of e.vertices) {
        if (u < v) {
          e = estadoDe(agregarArista(e, { desde: u, hacia: v, peso: String(n + 1) }));
          n += 1;
          if (n === maxAristas) break outer;
        }
      }
    }
    expect(e.aristas).toHaveLength(maxAristas);
    expect(fallo(agregarArista(e, { desde: 'F', hacia: 'G', peso: '1' }))).toBe(
      'Ya hay 20 aristas, el tope del editor: quita una para agregar otra.',
    );
    expect(contador(e)).toBe('7 de 8 vértices · 20 de 20 aristas');
  });

  it('colisiones de nombres: AB–C y A–BC son aristas distintas', () => {
    let e = grafoCon(['A', 'AB', 'BC', 'C'], false);
    e = estadoDe(agregarArista(e, { desde: 'AB', hacia: 'C', peso: '1' }));
    e = estadoDe(agregarArista(e, { desde: 'A', hacia: 'BC', peso: '2' }));
    expect(e.aristas).toHaveLength(2);
    expect(comprobarGrafo(entradaGrafo(e)).aristas).toHaveLength(2);
  });

  it('quitar una arista: en un no dirigido, en cualquier sentido; en un dirigido, el suyo', () => {
    let e = estadoDe(agregarArista(nd(), { desde: 'A', hacia: 'B', peso: '7' }));
    e = estadoDe(agregarArista(e, { desde: 'B', hacia: 'C', peso: '8' }));
    const r = valor(quitarArista(e, { desde: 'A', hacia: 'B' }));
    expect(r.estado.aristas).toEqual([{ desde: 'B', hacia: 'C', peso: 8 }]);
    expect(r.aviso).toBe('Quitaste la arista A–B · 7.');
    expect(fallo(quitarArista(e, { desde: 'C', hacia: 'A' }))).toBe(
      'No hay una arista C–A que quitar.',
    );
    expect(quitarArista(e, { desde: 'Z', hacia: 'A' }).ok).toBe(false);
    // A–B y B–A son la misma sin flechas: se quita la que está, escrita como está.
    const alReves = valor(quitarArista(e, { desde: 'B', hacia: 'A' }));
    expect(alReves.estado.aristas).toEqual([{ desde: 'B', hacia: 'C', peso: 8 }]);
    expect(alReves.aviso).toBe('Quitaste la arista A–B · 7.');
    const d = estadoDe(agregarArista(di(), { desde: 'A', hacia: 'B', peso: '7' }));
    expect(fallo(quitarArista(d, { desde: 'B', hacia: 'A' }))).toBe(
      'No hay una arista B→A que quitar.',
    );
    expect(valor(quitarArista(d, { desde: 'A', hacia: 'B' })).estado.aristas).toEqual([]);
  });

  it('prioridad de los errores: extremos, lazo, repetida, tope y peso, en ese orden', () => {
    let e = grafoCon(['A', 'B', 'C', 'D', 'E', 'F', 'G'], false);
    let n = 0;
    for (const u of e.vertices) {
      for (const v of e.vertices) {
        if (u < v && n < maxAristas) {
          e = estadoDe(agregarArista(e, { desde: u, hacia: v, peso: '5' }));
          n += 1;
        }
      }
    }
    expect(e.aristas).toHaveLength(maxAristas);
    const mal = 'cien';
    expect(fallo(agregarArista(e, { desde: 'Z', hacia: 'A', peso: mal }))).toContain('«Desde»');
    expect(fallo(agregarArista(e, { desde: 'A', hacia: 'A', peso: mal }))).toContain('Sin lazos');
    expect(fallo(agregarArista(e, { desde: 'B', hacia: 'A', peso: mal }))).toContain('ya está');
    expect(fallo(agregarArista(e, { desde: 'F', hacia: 'G', peso: mal }))).toContain(
      'el tope del editor',
    );
    const menos = estadoDe(quitarArista(e, { desde: 'A', hacia: 'B' }));
    expect(fallo(agregarArista(menos, { desde: 'F', hacia: 'G', peso: mal }))).toContain(
      'sin signos, decimales',
    );
  });
});

// ---------------------------------------------------------------------------
// Editor: dirigido / no dirigido

describe('cambiarDirigido', () => {
  it('a dirigido: cada arista en el sentido en que se agregó', () => {
    let e = grafoCon(['A', 'B', 'C'], false);
    e = estadoDe(agregarArista(e, { desde: 'B', hacia: 'A', peso: '7' }));
    const r = valor(cambiarDirigido(e, true));
    expect(r.estado.dirigido).toBe(true);
    expect(r.estado.aristas).toEqual([{ desde: 'B', hacia: 'A', peso: 7 }]);
    expect(r.aviso).toBe('Ahora es dirigido: cada arista va en el sentido en que la agregaste.');
    expect(fichaArista(r.estado.aristas[0] ?? { desde: '', hacia: '', peso: null }, true)).toBe(
      'B→A · 7',
    );
  });

  it('a no dirigido: rechaza si A→B y B→A se volverían la misma, nombrando cada par', () => {
    let e = grafoCon(['A', 'B', 'C', 'D'], true);
    for (const [u, v] of [
      ['A', 'B'],
      ['B', 'A'],
      ['C', 'D'],
      ['A', 'C'],
      ['D', 'C'],
    ] as const) {
      e = estadoDe(agregarArista(e, { desde: u, hacia: v, peso: '5' }));
    }
    expect(fallo(cambiarDirigido(e, false))).toBe(
      'No se pueden quitar las flechas: A→B con B→A y C→D con D→C serían, cada par, la misma arista sin flecha, repetida. Quita una de cada par primero.',
    );
    e = estadoDe(quitarArista(e, { desde: 'B', hacia: 'A' }));
    expect(fallo(cambiarDirigido(e, false))).toBe(
      'No se pueden quitar las flechas: C→D y D→C serían la misma arista C–D, repetida. Quita una de las dos primero.',
    );
    e = estadoDe(quitarArista(e, { desde: 'D', hacia: 'C' }));
    const r = valor(cambiarDirigido(e, false));
    expect(r.estado.dirigido).toBe(false);
    expect(r.aviso).toBe('Ahora es no dirigido: cada arista se recorre en los dos sentidos.');
    expect(() => comprobarGrafo(entradaGrafo(r.estado))).not.toThrow();
  });

  it('ida y vuelta conserva las aristas; el mismo valor no cambia nada', () => {
    const e = editorDesdeEjemplo(EJEMPLO_CLASE);
    const d = estadoDe(cambiarDirigido(e, true));
    expect(estadoDe(cambiarDirigido(d, false))).toEqual(e);
    const igual = valor(cambiarDirigido(e, false));
    expect(igual.estado).toBe(e);
    expect(igual.aviso).toBe('El grafo ya es no dirigido.');
  });

  it('el interruptor solo acepta booleanos', () => {
    const e = editorDesdeEjemplo(EJEMPLO_CLASE);
    for (const x of ['true', 1, null, new Boolean(true)]) {
      expect(fallo(cambiarDirigido(e, x))).toBe('El interruptor está encendido o apagado.');
    }
  });
});

// ---------------------------------------------------------------------------
// Editor: usar el grafo

describe('usarGrafo', () => {
  it('da el grafo del motor y el origen elegido', () => {
    const e = editorDesdeEjemplo(EJEMPLO_CLASE);
    const r = valor(usarGrafo(e, 'C'));
    expect(r.origen).toBe('C');
    expect(r.grafo).toEqual(EJEMPLO_CLASE.grafo);
    expect(fallo(usarGrafo(e, 'Z'))).toBe('Elige el origen de la lista de vértices.');
    expect(usarGrafo(e, null).ok).toBe(false);
  });

  it('la copia que da no comparte nada con el estado', () => {
    const e = editorDesdeEjemplo(EJEMPLO_CLASE);
    const r = valor(usarGrafo(e, 'A'));
    expect(r.grafo.vertices).not.toBe(e.vertices);
    expect(r.grafo.aristas[0]).not.toBe(e.aristas[0]);
  });

  it('segunda barrera: un estado fabricado a mano que el motor no admite no pasa', () => {
    const fabricado: EstadoEditor = {
      vertices: ['A', 'B'],
      aristas: [
        { desde: 'A', hacia: 'B', peso: 5 },
        { desde: 'B', hacia: 'A', peso: 6 },
      ],
      dirigido: false,
      ponderado: true,
    };
    expect(fallo(usarGrafo(fabricado, 'A'))).toBe('La arista B–A está repetida.');
    const lazo: EstadoEditor = {
      vertices: ['A'],
      aristas: [{ desde: 'A', hacia: 'A', peso: 1 }],
      dirigido: true,
      ponderado: true,
    };
    expect(fallo(usarGrafo(lazo, 'A'))).toContain('Sin lazos');
  });
});

// ---------------------------------------------------------------------------
// Entradas hostiles

describe('entradas hostiles', () => {
  const base = () => grafoCon(['A', 'B', 'C'], false);

  afterEach(() => {
    // Nada de lo que se contamina debe quedar para el resto de los tests.
    for (const k of ['desde', 'hacia', 'peso']) {
      Reflect.deleteProperty(Object.prototype, k);
    }
  });

  it('la arista debe ser un objeto plano', () => {
    class Arista {
      desde = 'A';
      hacia = 'B';
      peso = '3';
    }
    for (const x of [
      null,
      undefined,
      'A-B',
      ['A', 'B', '3'],
      new Arista(),
      new Map([['desde', 'A']]),
      5,
      () => 0,
    ]) {
      expect(fallo(agregarArista(base(), x))).toBe('Elige los dos extremos de la arista.');
    }
    const sinProto = Object.assign(Object.create(null) as Record<string, unknown>, {
      desde: 'A',
      hacia: 'B',
      peso: '3',
    });
    expect(agregarArista(base(), sinProto).ok).toBe(true);
  });

  it('no lee propiedades heredadas ni contaminadas en Object.prototype', () => {
    const heredada = Object.create({ desde: 'A', hacia: 'B', peso: '3' }) as unknown;
    expect(agregarArista(base(), heredada).ok).toBe(false);
    Object.defineProperty(Object.prototype, 'peso', { value: '5', configurable: true });
    expect(fallo(agregarArista(base(), { desde: 'A', hacia: 'B' }))).toContain('Escribe el peso');
    Object.defineProperty(Object.prototype, 'desde', { value: 'A', configurable: true });
    expect(agregarArista(base(), { hacia: 'B', peso: '3' }).ok).toBe(false);
  });

  it('__proto__ de un JSON no se toma como dato', () => {
    const json = JSON.parse('{"__proto__": {"desde": "A", "hacia": "B", "peso": "3"}}') as unknown;
    expect(agregarArista(base(), json).ok).toBe(false);
    const json2 = JSON.parse(
      '{"desde": "A", "hacia": "B", "peso": "3", "__proto__": null}',
    ) as unknown;
    expect(agregarArista(base(), json2).ok).toBe(true);
  });

  it('nunca ejecuta getters: ni de la arista ni del peso', () => {
    let llamadas = 0;
    const conGetter = {
      get desde() {
        llamadas += 1;
        return 'A';
      },
      hacia: 'B',
      peso: '3',
    };
    expect(agregarArista(base(), conGetter).ok).toBe(false);
    const pesoGetter = {
      desde: 'A',
      hacia: 'B',
      get peso() {
        llamadas += 1;
        return '3';
      },
    };
    expect(agregarArista(base(), pesoGetter).ok).toBe(false);
    expect(quitarArista(base(), conGetter).ok).toBe(false);
    expect(llamadas).toBe(0);
  });

  it('no usa los métodos ni iteradores del prototipo de String (no se pueden secuestrar)', () => {
    const originales = {
      iterador: Object.getOwnPropertyDescriptor(String.prototype, Symbol.iterator),
      toUpperCase: Object.getOwnPropertyDescriptor(String.prototype, 'toUpperCase'),
      trim: Object.getOwnPropertyDescriptor(String.prototype, 'trim'),
      normalize: Object.getOwnPropertyDescriptor(String.prototype, 'normalize'),
    };
    const lanzar = () => {
      throw new Error('secuestrado');
    };
    try {
      for (const k of ['toUpperCase', 'trim', 'normalize'] as const) {
        Object.defineProperty(String.prototype, k, {
          value: lanzar,
          configurable: true,
          writable: true,
        });
      }
      Object.defineProperty(String.prototype, Symbol.iterator, {
        value: lanzar,
        configurable: true,
        writable: true,
      });
      expect(validarEtiquetaVertice(' ab ')).toEqual({ ok: true, valor: 'AB' });
      expect(peso(' 42 ')).toEqual({ ok: true, valor: 42 });
      expect(estadoDe(agregarVertice(base(), 'd')).vertices).toContain('D');
    } finally {
      for (const [k, d] of [
        [Symbol.iterator, originales.iterador],
        ['toUpperCase', originales.toUpperCase],
        ['trim', originales.trim],
        ['normalize', originales.normalize],
      ] as const) {
        if (d) Object.defineProperty(String.prototype, k, d);
      }
    }
    expect('ab'.toUpperCase()).toBe('AB');
  });

  it('un String con iterador propio o un objeto que se hace pasar por texto no pasa', () => {
    const falso = Object.assign(new String('A'), {
      [Symbol.iterator]: function* () {
        for (;;) yield 'A';
      },
    });
    expect(agregarVertice(base(), falso).ok).toBe(false);
    expect(agregarArista(base(), { desde: falso, hacia: 'B', peso: '3' }).ok).toBe(false);
    expect(agregarArista(base(), { desde: 'A', hacia: 'B', peso: falso }).ok).toBe(false);
  });

  it('una trampa de Proxy no puede colar un valor que no pase el borde', () => {
    let lecturas = 0;
    let prototipos = 0;
    let claves = 0;
    const cambiante = new Proxy(
      { desde: 'A', hacia: 'B', peso: '3' },
      {
        getPrototypeOf(t) {
          prototipos += 1;
          return Reflect.getPrototypeOf(t);
        },
        ownKeys(t) {
          claves += 1;
          return Reflect.ownKeys(t);
        },
        getOwnPropertyDescriptor(t, k) {
          lecturas += 1;
          const d = Reflect.getOwnPropertyDescriptor(t, k);
          // Devuelve un valor distinto cada vez: lo que se valida es lo que se usa.
          return d && k === 'peso' ? { ...d, value: lecturas > 3 ? '1000' : '3' } : d;
        },
      },
    );
    // Cada propiedad se lee una sola vez: lo que pasó el borde es lo que se guarda.
    const r = valor(agregarArista(base(), cambiante));
    expect(lecturas).toBe(3);
    // Se mira el prototipo una vez y nunca se enumeran sus claves.
    expect(prototipos).toBe(1);
    expect(claves).toBe(0);
    expect(r.estado.aristas).toEqual([{ desde: 'A', hacia: 'B', peso: 3 }]);
    expect(() => comprobarGrafo(entradaGrafo(r.estado))).not.toThrow();
  });

  it('las entradas no se tocan y los estados no se pueden cambiar', () => {
    const e = editorDesdeEjemplo(EJEMPLO_CLASE);
    const antes = JSON.stringify(e);
    const entrada = { desde: 'A', hacia: 'E', peso: '3' };
    const copia = JSON.stringify(entrada);
    const nuevo = estadoDe(agregarArista(e, entrada));
    expect(JSON.stringify(e)).toBe(antes);
    expect(JSON.stringify(entrada)).toBe(copia);
    expect(nuevo.aristas).toHaveLength(10);
    expect(() => {
      (nuevo.vertices as string[]).push('Z');
    }).toThrow(TypeError);
    expect(() => {
      (nuevo.aristas[0] as { peso: number }).peso = 0;
    }).toThrow(TypeError);
    // El estado nuevo no comparte las aristas sin cambiar con el viejo por referencia mutable.
    expect(Object.isFrozen(nuevo.aristas[0])).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Fuzz: operaciones al azar contra un modelo de referencia escrito aparte

/** Reglas del editor escritas de otra forma (regex y conjuntos), para comparar. */
const Modelo = {
  etiqueta(x: unknown): string | null {
    if (typeof x !== 'string' || x.length > MAX_CARACTERES_ETIQUETA) return null;
    const m = /^[ \t]*([A-Za-z]{1,3})[ \t]*$/.exec(x);
    return m?.[1] === undefined ? null : m[1].toUpperCase();
  },
  peso(x: unknown): number | null {
    if (typeof x !== 'string' || x.length > MAX_CARACTERES_PESO) return null;
    const m = /^[ \t]*([0-9]{1,3})[ \t]*$/.exec(x);
    const n = m?.[1] === undefined ? NaN : Number(m[1]);
    return n >= pesoMin && n <= pesoMax ? n : null;
  },
  clave(u: string, v: string, dirigido: boolean): string {
    return dirigido || u < v ? `${u}|${v}` : `${v}|${u}`;
  },
};

/** La primera regla que falla, o null si ninguna. */
function primero(reglas: readonly (readonly [boolean, RegExp])[]): RegExp | null {
  return reglas.find(([falla]) => falla)?.[1] ?? null;
}

describe('fuzz del editor', () => {
  const TEXTOS = [
    'A'.repeat(MAX_CARACTERES_ETIQUETA + 1),
    '\uD83D',
    'A',
    'B',
    'C',
    'D',
    'E',
    'F',
    'G',
    'H',
    'I',
    'AB',
    'abc',
    ' x ',
    'ZZZ',
    'ABCD',
    '',
    ' ',
    'Ñ',
    'é',
    '\u0410',
    '\u200B',
    'A\u0000',
    '<i>',
    '1',
    '0',
    '7',
    '99',
    '100',
    '-3',
    '07',
    ' 42\t',
    '1.5',
    '\u0663',
    '\u202E',
    'a b',
    '😀',
  ];

  it('mil secuencias de 40 operaciones: el editor y el modelo aceptan lo mismo, y todo estado lo admite el motor', () => {
    const azar = mulberry(20261214);
    const elegir = <T>(xs: readonly T[]): T => {
      const x = xs[Math.floor(azar() * xs.length)];
      if (x === undefined) throw new Error('lista vacía');
      return x;
    };
    const algo = (e: EstadoEditor): unknown => {
      const r = azar();
      if (r < 0.55 && e.vertices.length > 0) return elegir(e.vertices);
      if (r < 0.9) return elegir(TEXTOS);
      const raros: unknown[] = [null, 5, undefined, ['A'], { x: 1 }, new String('A'), true];
      return raros[Math.floor(azar() * raros.length)];
    };
    let aceptadas = 0;
    let rechazadas = 0;
    for (let s = 0; s < 1000; s++) {
      let estado = editorDesdeEjemplo(elegir(TODOS));
      if (azar() < 0.3) estado = grafoCon(['A'], azar() < 0.5, azar() < 0.7);
      for (let k = 0; k < 40; k++) {
        const antes = JSON.stringify(estado);
        const op = Math.floor(azar() * 6);
        const vs = new Set(estado.vertices);
        const claves = new Set(
          estado.aristas.map((a) => Modelo.clave(a.desde, a.hacia, estado.dirigido)),
        );
        let r: Resultado<Cambio>;
        // El motivo del rechazo según el modelo (la primera regla que falla), o null.
        let motivo: RegExp | null;
        const esVertice = (x: unknown): x is string => typeof x === 'string' && vs.has(x);
        if (op === 0) {
          const x = algo(estado);
          r = agregarVertice(estado, x);
          const v = Modelo.etiqueta(x);
          motivo = primero([
            [v === null, /etiqueta|letras/],
            [v !== null && vs.has(v), /ya está/],
            [vs.size >= maxVertices, /el tope del editor/],
          ]);
        } else if (op === 1) {
          const x = algo(estado);
          r = quitarVertice(estado, x);
          motivo = primero([
            [!esVertice(x), /de la lista de vértices/],
            [vs.size <= 1, /al menos un vértice/],
          ]);
        } else if (op === 2 || op === 3) {
          const desde = algo(estado);
          const hacia = algo(estado);
          const p = elegir(TEXTOS);
          r = agregarArista(estado, { desde, hacia, peso: p });
          const ambos = esVertice(desde) && esVertice(hacia);
          motivo = primero([
            [!esVertice(desde), /«Desde»/],
            [!esVertice(hacia), /«Hacia»/],
            [ambos && desde === hacia, /Sin lazos/],
            [ambos && claves.has(Modelo.clave(desde, hacia, estado.dirigido)), /ya está/],
            [claves.size >= maxAristas, /el tope del editor/],
            [estado.ponderado && Modelo.peso(p) === null, /peso/i],
          ]);
          if (r.ok && estado.ponderado) {
            expect(r.valor.estado.aristas.at(-1)?.peso).toBe(Modelo.peso(p));
          }
        } else if (op === 4) {
          const a = estado.aristas.length > 0 && azar() < 0.7 ? elegir(estado.aristas) : null;
          const entrada = a
            ? { desde: a.desde, hacia: a.hacia }
            : { desde: algo(estado), hacia: algo(estado) };
          r = quitarArista(estado, entrada);
          const { desde, hacia } = entrada;
          motivo = primero([
            [!esVertice(desde) || !esVertice(hacia), /de la lista de vértices/],
            [
              esVertice(desde) &&
                esVertice(hacia) &&
                !claves.has(Modelo.clave(desde, hacia, estado.dirigido)),
              /No hay una arista/,
            ],
          ]);
        } else {
          const d = azar() < 0.9 ? azar() < 0.5 : elegir(['true', 1, null]);
          r = cambiarDirigido(estado, d);
          const pares = estado.aristas.some((a) =>
            estado.aristas.some((b) => b.desde === a.hacia && b.hacia === a.desde),
          );
          motivo = primero([
            [typeof d !== 'boolean', /interruptor/],
            [d === false && estado.dirigido && pares, /No se pueden quitar las flechas/],
          ]);
        }
        const donde = `semilla ${String(s)}, paso ${String(k)}, operación ${String(op)}`;
        expect(r.ok, donde).toBe(motivo === null);
        if (!r.ok && motivo !== null) expect(r.error, donde).toMatch(motivo);
        // La entrada nunca cambia, acepte o no.
        expect(JSON.stringify(estado)).toBe(antes);
        if (r.ok) {
          aceptadas += 1;
          estado = r.valor.estado;
          expect(r.valor.aviso).not.toMatch(PELIGROSOS);
          // Invariantes del estado.
          expect(
            Object.isFrozen(estado) &&
              Object.isFrozen(estado.vertices) &&
              Object.isFrozen(estado.aristas),
          ).toBe(true);
          expect([...estado.vertices]).toEqual([...new Set(estado.vertices)].sort());
          expect(estado.vertices.length).toBeGreaterThanOrEqual(1);
          expect(estado.vertices.length).toBeLessThanOrEqual(maxVertices);
          expect(estado.aristas.length).toBeLessThanOrEqual(maxAristas);
          for (const v of estado.vertices) expect(ETIQUETA_VERTICE.test(v)).toBe(true);
          for (const a of estado.aristas) {
            expect(a.peso === null).toBe(!estado.ponderado);
          }
          // El motor lo admite (segunda barrera) y vuelve igual.
          const g = comprobarGrafo(entradaGrafo(estado));
          expect(g.vertices).toEqual(estado.vertices);
          expect(g.aristas).toHaveLength(estado.aristas.length);
          expect(valor(usarGrafo(estado, estado.vertices[0])).grafo).toEqual(entradaGrafo(estado));
        } else {
          rechazadas += 1;
          expect(r.error).not.toMatch(PELIGROSOS);
          expect(r.error.length).toBeGreaterThan(10);
        }
      }
    }
    // El fuzz ejercita los dos caminos de verdad.
    expect(aceptadas).toBeGreaterThan(8000);
    expect(rechazadas).toBeGreaterThan(8000);
  });

  it('cadenas al azar en el borde: nunca lanza, y lo aceptado cumple la regla del motor', () => {
    const azar = mulberry(7);
    const piezas = [
      'A',
      'z',
      'm',
      ' ',
      '\t',
      '0',
      '5',
      '9',
      '-',
      '.',
      'Ñ',
      '\u0301',
      '\u200B',
      '\uD83D',
      '\uDE00',
      '\u0000',
      '\n',
      '\uFF21',
      '\u0665',
    ];
    for (let i = 0; i < 20000; i++) {
      let s = '';
      const largo = Math.floor(azar() * 7);
      for (let j = 0; j < largo; j++) s += piezas[Math.floor(azar() * piezas.length)] ?? '';
      const et = validarEtiquetaVertice(s);
      expect(et.ok).toBe(Modelo.etiqueta(s) !== null);
      if (et.ok) expect(ETIQUETA_VERTICE.test(et.valor)).toBe(true);
      else expect(et.error).not.toMatch(PELIGROSOS);
      const p = peso(s);
      expect(p.ok ? p.valor : null).toBe(Modelo.peso(s));
      if (!p.ok) expect(p.error).not.toMatch(PELIGROSOS);
    }
  });

  it('todo grafo válido del dominio se puede armar con el editor, arista por arista', () => {
    const azar = mulberry(99);
    const letras = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'AB', 'XYZ', 'Q'];
    for (let s = 0; s < 300; s++) {
      const n = 1 + Math.floor(azar() * maxVertices);
      const vs = [
        ...new Set(
          Array.from({ length: n }, () => letras[Math.floor(azar() * letras.length)] ?? 'A'),
        ),
      ];
      const dirigido = azar() < 0.5;
      const ponderado = azar() < 0.7;
      let e = grafoCon(vs, dirigido, ponderado);
      const pares: [string, string][] = [];
      for (const u of vs)
        for (const v of vs) if (u !== v && (dirigido || u < v)) pares.push([u, v]);
      const objetivo = pares.filter(() => azar() < 0.4).slice(0, maxAristas);
      for (const [u, v] of objetivo) {
        const p = String(1 + Math.floor(azar() * pesoMax));
        e = estadoDe(agregarArista(e, { desde: u, hacia: v, peso: p }));
      }
      expect(e.aristas).toHaveLength(objetivo.length);
      expect(() => comprobarGrafo(entradaGrafo(e))).not.toThrow();
    }
  });
});
