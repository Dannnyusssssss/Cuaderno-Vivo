// Qué se dibuja en un paso de los árboles de la 2.4 (DESIGN.md §5, filas «Árbol
// binario (ABB y AVL)» y «Árbol B y B+»). Lógica pura compartida por el build
// (ArbolBinario.astro, ArbolMultivia.astro) y las islas
// (islands/arbol-binario.ts, islands/arbol-multivia.ts): las dos caras pintan el
// mismo árbol de elementos SVG (src/lib/svg-datos.ts), así que no pueden diferir.
//
// Árbol binario (T1–T3): cada nodo en su columna de inorden y la fila de su
// nivel. La columna sale del rango de la clave entre todas las claves que pasan
// por el árbol en toda la corrida (en un ABB, el inorden es el orden de las
// claves), y las filas reservan el nivel más hondo de la corrida: el dibujo no
// cambia de tamaño ni se corre al avanzar, y el hueco del nuevo ya tiene su
// columna desde el paso 0. Dos dibujos que elige el CSS (columnas de 40 px desde
// 48rem; de 19 px debajo).
//
// Árbol B y B+ (T4–T6): de arriba abajo desde 48rem y de lado debajo; el marco
// de cada modo es el mayor de la corrida (el de arriba abajo, centrado).
//
// Nada depende solo del color: cada estado cambia el grosor o el trazo del
// filete, el mensaje lo dice y la leyenda lo explica.

import {
  EJEMPLOS_ABB,
  LINEAS_ABB,
  pasosAbb,
  type EjemploArbol,
  type NodoBinario,
  type PasoArbolBinario,
} from '../engines/abb.ts';
import {
  TOPES_ARBOL,
  conSigno,
  etiquetaOperacion,
  type EstadoNodo,
  type OperacionBinaria,
  type OperacionClave,
  type Variables,
} from '../engines/arbol-comun.ts';
import {
  EJEMPLOS_ARBOL_B,
  EJEMPLOS_ARBOL_B_MAS,
  LINEAS_ARBOL_B,
  ORDENES_ARBOL_B,
  ocupacion,
  pasosArbolB,
  pasosArbolBMas,
  type EjemploArbolM,
  type NodoMulti,
  type OrdenArbolB,
  type PasoArbolM,
} from '../engines/arbol-b.ts';
import { EJEMPLOS_AVL, LINEAS_AVL, pasosAvl } from '../engines/avl.ts';
import { num, svg, type ElementoSvg } from './svg-datos.ts';
import {
  validarEnteroConSigno,
  validarListaEnteros,
  validarOperacionArbol,
  validarOrdenArbol,
} from './validation.ts';

export const TIPOS_BINARIO = ['abb', 'avl'] as const;
export type TipoBinario = (typeof TIPOS_BINARIO)[number];

export const TIPOS_MULTIVIA = ['b', 'bmas'] as const;
export type TipoMultivia = (typeof TIPOS_MULTIVIA)[number];

export type PasoBinario = PasoArbolBinario<string>;
export type PasoMultivia = PasoArbolM<string>;

/** Los estados que pinta el CSS (styles/arboles.css). */
export type EstadoDibujo = 'camino' | 'actual' | 'encontrado' | 'problema' | 'hueco';

/**
 * Del estado del motor al dibujo: lo que se mira, se crea, se mueve o resulta va
 * con resaltador y filete de 3 px; lo ya escrito por un recorrido, como camino.
 */
const DIBUJO: Readonly<Record<EstadoNodo, EstadoDibujo>> = {
  paso: 'actual',
  nuevo: 'actual',
  mueve: 'actual',
  resultado: 'actual',
  problema: 'problema',
  encontrado: 'encontrado',
  visto: 'camino',
};

/** «insertar.menor», «balancear.rotDer»…: los nombres de línea de una tabla del motor. */
export function nombresLinea(tabla: Readonly<Record<string, readonly string[]>>): string[] {
  return Object.entries(tabla).flatMap(([f, nombres]) => nombres.map((n) => `${f}.${n}`));
}

/** Los nombres de línea de cada bloque (el B+ no tiene programa: ninguno). */
export const NOMBRES_LINEA: Readonly<Record<TipoBinario | TipoMultivia, readonly string[]>> = {
  abb: nombresLinea(LINEAS_ABB),
  avl: nombresLinea(LINEAS_AVL),
  b: nombresLinea(LINEAS_ARBOL_B),
  bmas: [],
};

/**
 * «x = 50 · r = NULL». Cada «nombre = valor» va unido con espacios de no
 * separación: en celular la línea se corta entre variables, no dentro de una.
 */
const textoVariables = (v: Variables): string =>
  Object.entries(v)
    .map(([k, x]) => `${k}\u00a0=\u00a0${String(x)}`)
    .join(' · ');

/** «Eliminar 20 → Eliminar 40». */
export const textoOperaciones = (ops: readonly OperacionBinaria[]): string =>
  ops.map(etiquetaOperacion).join(' → ');

// ---------------------------------------------------------------------------
// Árbol binario: ABB y AVL

export interface NodoVista {
  readonly id: number;
  readonly clave: number;
  /** El nivel (la raíz, 0). */
  readonly fila: number;
  readonly fe: number;
  readonly padre: number | null;
  readonly estado: EstadoDibujo | null;
  /** z, y, x de una rotación o «✓» si se encontró. */
  readonly insignia: string | null;
  /** La rama que llega desde el padre: camino recorrido o enlace nuevo tras rotar. */
  readonly rama: 'camino' | 'nueva' | null;
}

/** Dónde irá el nodo que se está insertando (punteado, con su clave en gris). */
export interface HuecoVista {
  readonly clave: number;
  readonly fila: number;
  /** El id del padre en el árbol de este paso (null: irá en la raíz). */
  readonly padre: number | null;
}

export interface VistaBinaria {
  readonly tipo: TipoBinario;
  readonly nodos: readonly NodoVista[];
  readonly hueco: HuecoVista | null;
  readonly variables: string;
  /** Texto del árbol para el lector de pantalla (el aria-label del dibujo). */
  readonly descripcion: string;
}

/** Los nodos de una foto con su nivel y su padre, en inorden. */
function enInorden(
  n: NodoBinario | null,
  fila = 0,
  padre: number | null = null,
  lista: { nodo: NodoBinario; fila: number; padre: number | null }[] = [],
) {
  if (n) {
    enInorden(n.izq, fila + 1, n.id, lista);
    lista.push({ nodo: n, fila, padre });
    enInorden(n.der, fila + 1, n.id, lista);
  }
  return lista;
}

/** «50 (30 (20, ·), 70)». */
function aTexto(n: NodoBinario | null): string {
  if (!n) return '·';
  if (!n.izq && !n.der) return String(n.clave);
  return `${String(n.clave)} (${aTexto(n.izq)}, ${aTexto(n.der)})`;
}

/**
 * El hueco del paso k: si su operación crea un nodo más adelante (una inserción),
 * su clave, su nivel y su padre tal como quedarán al crearlo. En el paso 0, el de
 * la primera inserción.
 */
function huecoDe(pasos: readonly PasoBinario[], k: number): HuecoVista | null {
  const paso = pasos[k];
  if (paso === undefined) return null;
  const op = Math.max(paso.operacion, 0);
  const ids = new Set(enInorden(paso.arbol).map((x) => x.nodo.id));
  for (let j = k + 1; j < pasos.length; j++) {
    const q = pasos[j];
    if (q === undefined || q.operacion > op) break;
    if (q.operacion < op) continue;
    const nuevo = enInorden(q.arbol).find((x) => !ids.has(x.nodo.id));
    if (nuevo) return { clave: nuevo.nodo.clave, fila: nuevo.fila, padre: nuevo.padre };
  }
  return null;
}

/** Lo que se dibuja en el paso k de una corrida del ABB o del AVL. */
export function vistaBinaria(
  tipo: TipoBinario,
  pasos: readonly PasoBinario[],
  k: number,
): VistaBinaria {
  const paso = pasos[k];
  if (paso === undefined) throw new Error(`Árbol binario: no hay paso ${String(k)}.`);
  const camino = new Set(paso.camino);
  const nuevos = new Set(paso.enlacesNuevos.map(([p, h]) => `${String(p)}>${String(h)}`));
  const roles = new Map<number, string>();
  if (paso.roles) {
    roles.set(paso.roles.z, 'z');
    roles.set(paso.roles.y, 'y');
    roles.set(paso.roles.x, 'x');
  }
  const estadoDe = (id: number): EstadoDibujo | null => {
    const e = paso.estados[id];
    if (e !== undefined) return DIBUJO[e];
    return camino.has(id) ? 'camino' : null;
  };
  /** Por la rama p → h pasó la operación: los dos en el camino o h es el del paso. */
  const recorrida = (p: number, h: number): boolean => {
    const e = paso.estados[h];
    return camino.has(p) && (camino.has(h) || (e !== undefined && e !== 'visto'));
  };
  const nodos = enInorden(paso.arbol).map(({ nodo, fila, padre }): NodoVista => {
    const estado = estadoDe(nodo.id);
    let rama: NodoVista['rama'] = null;
    if (padre !== null) {
      if (nuevos.has(`${String(padre)}>${String(nodo.id)}`)) rama = 'nueva';
      else if (recorrida(padre, nodo.id)) rama = 'camino';
    }
    return {
      id: nodo.id,
      clave: nodo.clave,
      fila,
      fe: nodo.fe,
      padre,
      estado,
      insignia: roles.get(nodo.id) ?? (estado === 'encontrado' ? '✓' : null),
      rama,
    };
  });
  const hueco = huecoDe(pasos, k);

  const n = nodos.length;
  const altura = paso.arbol?.altura ?? 0;
  const encontrado = nodos.some((x) => x.estado === 'encontrado');
  const vars = textoVariables(paso.variables);
  const variables = [
    vars === '' ? `n = ${String(n)} · altura = ${String(altura)}` : vars,
    ...(encontrado ? ['✓ encontrado'] : []),
  ].join(' · ');

  const nombre = tipo === 'avl' ? 'AVL' : 'ABB';
  const claveDe = new Map(nodos.map((x) => [x.id, x.clave]));
  const con = (e: EstadoDibujo) => nodos.filter((x) => x.estado === e).map((x) => String(x.clave));
  const partes = [
    n === 0 ? `${nombre} vacío.` : `${nombre} con ${String(n)} nodos: ${aTexto(paso.arbol)}.`,
  ];
  const grupos: [EstadoDibujo, string][] = [
    ['actual', 'De este paso'],
    ['problema', tipo === 'avl' ? 'A eliminar o desequilibrado' : 'A eliminar'],
    ['encontrado', 'Encontrado'],
    ['camino', 'Camino recorrido'],
  ];
  for (const [e, texto] of grupos) {
    const claves = con(e);
    if (claves.length > 0) partes.push(`${texto}: ${claves.join(', ')}.`);
  }
  if (tipo === 'avl') {
    const malos = nodos.filter((x) => Math.abs(x.fe) > 1);
    if (malos.length > 0) {
      partes.push(
        `Desequilibrado: ${malos.map((x) => `${String(x.clave)} (fe ${conSigno(x.fe)})`).join(', ')}.`,
      );
    }
  }
  if (paso.roles) {
    const r = paso.roles;
    partes.push(
      `Rotación: z = ${String(claveDe.get(r.z))}, y = ${String(claveDe.get(r.y))}, x = ${String(claveDe.get(r.x))}.`,
    );
  }
  if (hueco) {
    const padre = hueco.padre === null ? undefined : claveDe.get(hueco.padre);
    partes.push(
      padre === undefined
        ? `Hueco para el ${String(hueco.clave)}: irá en la raíz.`
        : `Hueco para el ${String(hueco.clave)}: irá como hijo ${hueco.clave < padre ? 'izquierdo' : 'derecho'} de ${String(padre)}.`,
    );
  }
  return { tipo, nodos, hueco, variables, descripcion: partes.join(' ') };
}

/** Las columnas y las filas que reserva el dibujo de una corrida. */
export interface MarcoBinario {
  /** Las claves de toda la corrida, de menor a mayor: la columna es la posición. */
  readonly claves: readonly number[];
  readonly filas: number;
}

export function marcoBinario(vistas: readonly VistaBinaria[]): MarcoBinario {
  const claves = new Set<number>();
  let filas = 1;
  for (const v of vistas) {
    for (const x of v.nodos) {
      claves.add(x.clave);
      filas = Math.max(filas, x.fila + 1);
    }
    if (v.hueco) {
      claves.add(v.hueco.clave);
      filas = Math.max(filas, v.hueco.fila + 1);
    }
  }
  return { claves: [...claves].sort((a, b) => a - b), filas };
}

/** Medidas de un dibujo: ancho de columna, alto de fila y el nodo (px). */
export interface MedidasBinario {
  readonly col: number;
  readonly fila: number;
  readonly ancho: number;
  readonly alto: number;
  readonly lado: number;
  readonly arriba: number;
}

/** Desde 48rem: columnas de 40 px (T1). */
export const MEDIDAS_ANCHO: MedidasBinario = {
  col: 40,
  fila: 58,
  ancho: 34,
  alto: 26,
  lado: 10,
  arriba: 12,
};

/** Por debajo: columnas de 19 px; 12 nodos caben a 320 px (T1). */
export const MEDIDAS_ESTRECHO: MedidasBinario = {
  col: 19,
  fila: 44,
  ancho: 28,
  alto: 24,
  lado: 10,
  arriba: 10,
};

/**
 * El dibujo de un paso. Dos claves vecinas en inorden nunca están en la misma
 * fila (una es antecesora de la otra), así que entre dos nodos de una fila hay
 * al menos dos columnas: el nodo puede ser más ancho que su columna sin pisar a
 * nadie. Las ramas van primero y los nodos encima, cada uno con un fondo opaco
 * (el resaltador es translúcido).
 */
export function svgBinario(
  vista: VistaBinaria,
  marco: MarcoBinario,
  m: MedidasBinario,
): ElementoSvg {
  const avl = vista.tipo === 'avl';
  // Con el fe el nodo crece 12 px; la fila también, para que la rama se siga viendo.
  const altoNodo = avl ? m.alto + 12 : m.alto;
  const fila = avl ? m.fila + 12 : m.fila;
  const columnas = Math.max(1, marco.claves.length);
  const ancho = 2 * m.lado + columnas * m.col + (m.ancho - m.col);
  const alto = m.arriba + (marco.filas - 1) * fila + altoNodo + 6;
  const xDe = (clave: number) => {
    const col = marco.claves.indexOf(clave);
    // El marco reúne las claves de toda la corrida: una que falte es un error del código.
    if (col === -1)
      throw new Error(`Árbol binario: la clave ${String(clave)} no está en el marco.`);
    return m.lado + col * m.col + m.col / 2 + (m.ancho - m.col) / 2;
  };
  const yDe = (f: number) => m.arriba + f * fila + altoNodo / 2;
  const posicion = new Map(vista.nodos.map((x) => [x.id, { x: xDe(x.clave), y: yDe(x.fila) }]));

  const rama = (de: number | null, x2: number, y2: number, estado: string | null) => {
    const p = de === null ? undefined : posicion.get(de);
    if (p === undefined) return [];
    return [
      svg('line', {
        class: 'arboles__rama',
        'data-estado': estado ?? undefined,
        x1: num(p.x),
        y1: num(p.y),
        x2: num(x2),
        y2: num(y2),
      }),
    ];
  };
  const caja = (x: number, y: number) => ({
    x: num(x - m.ancho / 2),
    y: num(y - altoNodo / 2),
    width: num(m.ancho),
    height: num(altoNodo),
    rx: '6',
  });
  const nodo = (
    x: number,
    y: number,
    clave: number,
    estado: EstadoDibujo | null,
    fe: number | null,
    insignia: string | null,
  ) =>
    svg('g', { class: 'arboles__nodo', 'data-estado': estado ?? undefined }, [
      svg('rect', { class: 'arboles__fondo', ...caja(x, y) }),
      svg('rect', { class: 'arboles__forma', ...caja(x, y) }),
      svg(
        'text',
        {
          class: 'arboles__clave',
          x: num(x),
          y: num(fe === null ? y : y - 6),
          'dominant-baseline': 'central',
        },
        [],
        String(clave),
      ),
      ...(fe === null
        ? []
        : [
            svg(
              'text',
              {
                class: 'arboles__fe',
                'data-desequilibrado': Math.abs(fe) > 1 ? '' : undefined,
                x: num(x),
                y: num(y + 9),
                'dominant-baseline': 'central',
              },
              [],
              conSigno(fe),
            ),
          ]),
      ...(insignia === null
        ? []
        : [
            svg(
              'g',
              { class: 'arboles__insignia', 'data-insignia': insignia === '✓' ? 'acierto' : 'rol' },
              [
                svg('circle', {
                  cx: num(x + m.ancho / 2 - 1),
                  cy: num(y - altoNodo / 2 + 1),
                  r: '8',
                }),
                svg(
                  'text',
                  {
                    x: num(x + m.ancho / 2 - 1),
                    y: num(y - altoNodo / 2 + 1),
                    'dominant-baseline': 'central',
                  },
                  [],
                  insignia,
                ),
              ],
            ),
          ]),
    ]);

  const h = vista.hueco;
  const hx = h ? xDe(h.clave) : 0;
  const hy = h ? yDe(h.fila) : 0;
  const ramas = [
    ...vista.nodos.flatMap((x) => {
      const p = posicion.get(x.id);
      return p ? rama(x.padre, p.x, p.y, x.rama) : [];
    }),
    ...(h ? rama(h.padre, hx, hy, 'hueco') : []),
  ];
  const nodos = [
    ...(h ? [nodo(hx, hy, h.clave, 'hueco', null, null)] : []),
    ...vista.nodos.map((x) => {
      const p = posicion.get(x.id) ?? { x: 0, y: 0 };
      return nodo(p.x, p.y, x.clave, x.estado, avl ? x.fe : null, x.insignia);
    }),
  ];
  return svg(
    'svg',
    {
      class: 'arboles__dibujo',
      viewBox: `0 0 ${num(ancho)} ${num(alto)}`,
      width: num(ancho),
      height: num(alto),
      role: 'img',
      'aria-label': vista.descripcion,
    },
    [...ramas, ...nodos],
  );
}

export const LEYENDA_BINARIO: Readonly<Record<TipoBinario, readonly string[]>> = {
  abb: [
    'filete de color: camino recorrido (en un recorrido, lo ya escrito)',
    'resaltador y filete grueso: el nodo de este paso',
    'contorno grueso y ✓: encontrado',
    'filete discontinuo: el nodo a eliminar',
    'punteado gris: dónde irá el nuevo',
  ],
  avl: [
    'número de abajo: factor de equilibrio (fe) = altura izq. − altura der.',
    'filete de color: camino recorrido (en un recorrido, lo ya escrito)',
    'resaltador y filete grueso: el nodo de este paso',
    'filete discontinuo y fe en negrita: a eliminar o desequilibrado',
    'z, y, x: los nodos de la rotación; rama discontinua: enlace nuevo',
    'contorno grueso y ✓: encontrado',
    'punteado gris: dónde irá el nuevo',
  ],
};

export const EJEMPLOS_BINARIO: Readonly<
  Record<TipoBinario, readonly EjemploArbol<OperacionBinaria>[]>
> = { abb: EJEMPLOS_ABB, avl: EJEMPLOS_AVL };

export function pasosBinario(
  tipo: TipoBinario,
  claves: unknown,
  operaciones: unknown,
): PasoBinario[] {
  return tipo === 'abb' ? pasosAbb(claves, operaciones) : pasosAvl(claves, operaciones);
}

/** Lo que ofrece el selector «Operación» de «Tus datos» (lista blanca). */
export const OPERACIONES_FORMULARIO = [
  { valor: 'ninguna', texto: 'Solo construir' },
  { valor: 'buscar', texto: 'Buscar' },
  { valor: 'insertar', texto: 'Insertar' },
  { valor: 'eliminar', texto: 'Eliminar' },
  { valor: 'preorden', texto: 'Preorden' },
  { valor: 'inorden', texto: 'Inorden' },
  { valor: 'postorden', texto: 'Postorden' },
  { valor: 'niveles', texto: 'Por niveles' },
] as const;
export type OperacionFormulario = (typeof OPERACIONES_FORMULARIO)[number]['valor'];
const VALORES_OPERACION = OPERACIONES_FORMULARIO.map((o) => o.valor);

/** El valor del selector que representa una lista de operaciones (si es una sola). */
export function valorOperacion(ops: readonly OperacionBinaria[]): OperacionFormulario {
  const [op] = ops;
  if (op === undefined || ops.length !== 1) return 'ninguna';
  return op.tipo === 'recorrido' ? op.orden : op.tipo;
}

/** La clave que muestra el campo «Clave»: la de la única operación, o la primera clave. */
export function claveInicial(claves: readonly number[], ops: readonly OperacionBinaria[]): number {
  const [op] = ops;
  if (op !== undefined && ops.length === 1 && op.tipo !== 'recorrido') return op.clave;
  return claves[0] ?? 0;
}

export interface DatosArbolBinario {
  readonly claves: readonly number[];
  readonly operaciones: readonly OperacionBinaria[];
}

/** Qué campo de «Tus datos» falló: es el que la isla marca con aria-invalid. */
export type CampoArbol = 'claves' | 'operacion' | 'clave' | 'orden';

export type ResultadoDatos<T> =
  | { readonly ok: true; readonly valor: T }
  | { readonly ok: false; readonly error: string; readonly campo: CampoArbol };

/**
 * Valida los tres campos en el orden en que se ven: las claves (TOPES_ARBOL), la
 * operación (solo las de la lista blanca, aunque el selector se haya manipulado)
 * y, si la operación la usa, la clave (de 0 a 99). Devuelve el primer error y de
 * qué campo es.
 */
export function validarDatosArbolBinario(
  claves: unknown,
  operacion: unknown,
  clave: unknown,
): ResultadoDatos<DatosArbolBinario> {
  const lista = validarListaEnteros(claves, TOPES_ARBOL);
  if (!lista.ok) return { ok: false, error: lista.error, campo: 'claves' };
  const op = validarOperacionArbol(operacion, VALORES_OPERACION);
  if (!op.ok) return { ok: false, error: `Operación: ${op.error}`, campo: 'operacion' };
  const elegida = op.valor;
  if (elegida === 'ninguna') return { ok: true, valor: { claves: lista.valor, operaciones: [] } };
  if (
    elegida === 'preorden' ||
    elegida === 'inorden' ||
    elegida === 'postorden' ||
    elegida === 'niveles'
  ) {
    return {
      ok: true,
      valor: {
        claves: lista.valor,
        operaciones: [{ tipo: 'recorrido', orden: elegida }],
      },
    };
  }
  const x = validarEnteroConSigno(clave, TOPES_ARBOL.min, TOPES_ARBOL.max);
  if (!x.ok) return { ok: false, error: `Clave: ${x.error}`, campo: 'clave' };
  return {
    ok: true,
    valor: {
      claves: lista.valor,
      operaciones: [{ tipo: elegida, clave: x.valor }],
    },
  };
}

/** Bajo los campos: qué encadena un ejemplo que el formulario no puede escribir. */
export function avisoOperaciones(ops: readonly OperacionBinaria[], desde: number): string {
  if (ops.length < desde) return '';
  return `Tras construir el árbol, este ejemplo hace: ${textoOperaciones(ops)}. Si cambias los datos y pulsas «Usar», se aplica solo lo que diga el formulario.`;
}

/** «Al terminar: 40 pasos · claves 50 30 70 · Eliminar 20 → Eliminar 40». */
export function rotuloFinal(
  pasos: number,
  claves: readonly number[],
  ops: readonly OperacionBinaria[],
  m?: number,
): string {
  return [
    `Al terminar: ${String(pasos)} pasos`,
    ...(m === undefined ? [] : [`m = ${String(m)}`]),
    `claves ${claves.join(' ')}`,
    ...(ops.length > 0 ? [textoOperaciones(ops)] : []),
  ].join(' · ');
}

// ---------------------------------------------------------------------------
// Árbol B y B+

export type ModoMultivia = 'arriba' | 'lado';

export interface CajaDibujo {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly nodo: NodoMulti;
  readonly estado: EstadoDibujo | null;
  /** B+: un nodo de arriba, con copias que solo guían. */
  readonly guia: boolean;
  /** Por clave: la que sube, baja, se copia o se quita en este paso. */
  readonly marcadas: readonly boolean[];
}

interface Segmento {
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
}

export interface DibujoMultivia {
  readonly ancho: number;
  readonly alto: number;
  readonly celda: number;
  readonly altoCaja: number;
  readonly cajas: readonly CajaDibujo[];
  readonly ramas: readonly Segmento[];
  /** B+: de cada hoja a la siguiente. */
  readonly enlaces: readonly Segmento[];
}

function estadoCaja(paso: PasoMultivia, nodo: NodoMulti): EstadoDibujo | null {
  const e = paso.estados[nodo.id];
  if (e !== undefined) return DIBUJO[e];
  if (paso.camino.includes(nodo.id)) return 'camino';
  // Un nodo sin claves es el hueco de una fusión (o el árbol vacío).
  return nodo.claves.length === 0 ? 'hueco' : null;
}

function cajaDe(paso: PasoMultivia, nodo: NodoMulti, x: number, y: number, w: number): CajaDibujo {
  const marcado = paso.estados[nodo.id] !== undefined;
  return {
    x,
    y,
    w,
    nodo,
    estado: estadoCaja(paso, nodo),
    guia: paso.tipo === 'bmas' && nodo.hijos !== null,
    marcadas: nodo.claves.map((k) => marcado && paso.destacadas.includes(k)),
  };
}

/** Enlaces entre hojas por `siguiente` (B+). */
function enlacesDe(
  cajas: readonly CajaDibujo[],
  segmento: (a: CajaDibujo, b: CajaDibujo) => Segmento,
): Segmento[] {
  const porId = new Map(cajas.map((c) => [c.nodo.id, c]));
  return cajas.flatMap((a) => {
    const b = a.nodo.siguiente === null ? undefined : porId.get(a.nodo.siguiente);
    return b ? [segmento(a, b)] : [];
  });
}

/** De arriba abajo (≥ 48rem): las ramas salen de los bordes entre claves. */
function dibujoArriba(paso: PasoMultivia): DibujoMultivia {
  const celda = 26;
  const alto = 28;
  const hueco = 14;
  const nivel = 58;
  const borde = 12;
  const medida = new Map<number, { nw: number; sw: number }>();
  const medir = (x: NodoMulti): number => {
    const nw = Math.max(1, x.claves.length) * celda;
    let sw = nw;
    if (x.hijos) {
      const s = x.hijos.reduce((t, h) => t + medir(h), 0) + hueco * (x.hijos.length - 1);
      sw = Math.max(nw, s);
    }
    medida.set(x.id, { nw, sw });
    return sw;
  };
  const total = medir(paso.arbol);
  const cajas: CajaDibujo[] = [];
  const ramas: Segmento[] = [];
  let maxNivel = 0;
  const colocar = (x: NodoMulti, izq: number, d: number): CajaDibujo => {
    const md = medida.get(x.id) ?? { nw: celda, sw: celda };
    const caja = cajaDe(paso, x, izq + md.sw / 2 - md.nw / 2, borde + d * nivel, md.nw);
    cajas.push(caja);
    maxNivel = Math.max(maxNivel, d);
    if (x.hijos) {
      const suma =
        x.hijos.reduce((t, h) => t + (medida.get(h.id)?.sw ?? 0), 0) + hueco * (x.hijos.length - 1);
      let xi = izq + (md.sw - suma) / 2;
      x.hijos.forEach((h, i) => {
        const hc = colocar(h, xi, d + 1);
        ramas.push({ x1: caja.x + i * celda, y1: caja.y + alto, x2: hc.x + hc.w / 2, y2: hc.y });
        xi += (medida.get(h.id)?.sw ?? 0) + hueco;
      });
    }
    return caja;
  };
  colocar(paso.arbol, borde, 0);
  return {
    ancho: total + 2 * borde,
    alto: 2 * borde + maxNivel * nivel + alto,
    celda,
    altoCaja: alto,
    cajas,
    ramas,
    enlaces: enlacesDe(cajas, (a, b) => ({
      x1: a.x + a.w + 1,
      y1: a.y + alto / 2,
      x2: b.x - 1,
      y2: b.y + alto / 2,
    })),
  };
}

/** De lado (< 48rem): un nivel por columna, las hojas apiladas. */
function dibujoLado(paso: PasoMultivia): DibujoMultivia {
  const celda = 24;
  const alto = 26;
  const borde = 10;
  const entreCols = 20;
  const entreHojas = paso.tipo === 'bmas' ? 16 : 8;
  const anchoNivel: number[] = [];
  const medir = (x: NodoMulti, d: number): void => {
    anchoNivel[d] = Math.max(anchoNivel[d] ?? 0, Math.max(1, x.claves.length) * celda);
    for (const h of x.hijos ?? []) medir(h, d + 1);
  };
  medir(paso.arbol, 0);
  const xNivel: number[] = [];
  let acum = borde;
  anchoNivel.forEach((w, d) => {
    xNivel[d] = acum;
    acum += w + entreCols;
  });
  const cajas: CajaDibujo[] = [];
  const ramas: Segmento[] = [];
  let fila = 0;
  const colocar = (x: NodoMulti, d: number): CajaDibujo => {
    const w = Math.max(1, x.claves.length) * celda;
    const xs = xNivel[d] ?? borde;
    if (!x.hijos || x.hijos.length === 0) {
      const caja = cajaDe(paso, x, xs, borde + fila * (alto + entreHojas), w);
      fila += 1;
      cajas.push(caja);
      return caja;
    }
    const hijos = x.hijos.map((h) => colocar(h, d + 1));
    const primero = hijos[0];
    const ultimo = hijos.at(-1);
    const y = primero && ultimo ? (primero.y + ultimo.y) / 2 : borde;
    const caja = cajaDe(paso, x, xs, y, w);
    cajas.push(caja);
    for (const h of hijos) {
      ramas.push({ x1: caja.x + caja.w, y1: caja.y + alto / 2, x2: h.x, y2: h.y + alto / 2 });
    }
    return caja;
  };
  colocar(paso.arbol, 0);
  return {
    ancho: acum - entreCols + borde,
    alto: borde * 2 + fila * (alto + entreHojas) - entreHojas,
    celda,
    altoCaja: alto,
    cajas,
    ramas,
    enlaces: enlacesDe(cajas, (a, b) => ({
      x1: a.x + 10,
      y1: a.y + alto + 1,
      x2: b.x + 10,
      y2: b.y - 1,
    })),
  };
}

export function dibujoMultivia(paso: PasoMultivia, modo: ModoMultivia): DibujoMultivia {
  return modo === 'arriba' ? dibujoArriba(paso) : dibujoLado(paso);
}

/** El tamaño que reserva cada modo: el mayor de la corrida. */
export type MarcoMultivia = Readonly<Record<ModoMultivia, { ancho: number; alto: number }>>;

export function marcoMultivia(pasos: readonly PasoMultivia[]): MarcoMultivia {
  const marco = { arriba: { ancho: 0, alto: 0 }, lado: { ancho: 0, alto: 0 } };
  for (const paso of pasos) {
    for (const modo of ['arriba', 'lado'] as const) {
      const d = dibujoMultivia(paso, modo);
      marco[modo].ancho = Math.max(marco[modo].ancho, d.ancho);
      marco[modo].alto = Math.max(marco[modo].alto, d.alto);
    }
  }
  return marco;
}

/** «[10] ([5, 6], [12, 20])». */
function aTextoM(n: NodoMulti): string {
  const propio = `[${n.claves.join(', ')}]`;
  return n.hijos ? `${propio} (${n.hijos.map(aTextoM).join(', ')})` : propio;
}

function hojasEnOrden(n: NodoMulti, lista: NodoMulti[] = []): NodoMulti[] {
  if (n.hijos) for (const h of n.hijos) hojasEnOrden(h, lista);
  else lista.push(n);
  return lista;
}

function todos(n: NodoMulti, lista: NodoMulti[] = []): NodoMulti[] {
  lista.push(n);
  for (const h of n.hijos ?? []) todos(h, lista);
  return lista;
}

/** Variables y descripción de un paso del árbol B o B+. */
export function textosMultivia(paso: PasoMultivia): { variables: string; descripcion: string } {
  const o = ocupacion(paso.m);
  const base = [
    `m = ${String(paso.m)}`,
    `máx. ${String(o.max)} claves`,
    `mín. ${String(o.min)}`,
    ...(paso.tipo === 'bmas' ? [`hojas mín. ${String(o.minHoja)}`] : []),
  ].join(' · ');
  const vars = textoVariables(paso.variables);
  const variables = vars === '' ? base : `${base} · ${vars}`;

  const nombre = paso.tipo === 'bmas' ? 'B+' : 'B';
  const partes = [`Árbol ${nombre} de orden ${String(paso.m)}: ${aTextoM(paso.arbol)}.`];
  const nodos = todos(paso.arbol);
  const grupos: [EstadoDibujo, string][] = [
    ['actual', 'De este paso'],
    ['problema', 'Con desborde o subdesborde'],
    ['encontrado', 'Encontrada en'],
    ['camino', 'Camino recorrido'],
  ];
  for (const [e, texto] of grupos) {
    const con = nodos
      .filter((n) => estadoCaja(paso, n) === e)
      .map((n) => `[${n.claves.join(', ')}]`);
    if (con.length > 0) partes.push(`${texto}: ${con.join(', ')}.`);
  }
  if (paso.destacadas.length > 0) partes.push(`Clave que se mueve: ${paso.destacadas.join(', ')}.`);
  const hojas = hojasEnOrden(paso.arbol);
  if (paso.tipo === 'bmas' && hojas.length > 1) {
    partes.push(`Hojas enlazadas: ${hojas.map((h) => `[${h.claves.join(', ')}]`).join(' → ')}.`);
  }
  return { variables, descripcion: partes.join(' ') };
}

/** El dibujo de un paso en un modo, en el marco de su corrida (el de arriba, centrado). */
export function svgMultivia(
  paso: PasoMultivia,
  modo: ModoMultivia,
  marco: MarcoMultivia,
  idMarcador: string,
): ElementoSvg {
  const d = dibujoMultivia(paso, modo);
  const { ancho, alto } = marco[modo];
  const dx = modo === 'arriba' ? (ancho - d.ancho) / 2 : 0;
  const linea = (s: Segmento, clase: string, extra: Record<string, string> = {}) =>
    svg('line', {
      class: clase,
      x1: num(s.x1 + dx),
      y1: num(s.y1),
      x2: num(s.x2 + dx),
      y2: num(s.y2),
      ...extra,
    });
  const cajas = d.cajas.map((c) => {
    const x = c.x + dx;
    return svg(
      'g',
      {
        class: 'arboles__caja',
        'data-estado': c.estado ?? undefined,
        'data-guia': c.guia ? '' : undefined,
      },
      [
        svg('rect', {
          class: 'arboles__fondo',
          x: num(x),
          y: num(c.y),
          width: num(c.w),
          height: num(d.altoCaja),
          rx: '6',
        }),
        ...c.nodo.claves.flatMap((_, i) =>
          c.marcadas[i] === true
            ? [
                svg('rect', {
                  class: 'arboles__marca',
                  x: num(x + i * d.celda),
                  y: num(c.y),
                  width: num(d.celda),
                  height: num(d.altoCaja),
                }),
              ]
            : [],
        ),
        svg('rect', {
          class: 'arboles__borde',
          x: num(x),
          y: num(c.y),
          width: num(c.w),
          height: num(d.altoCaja),
          rx: '6',
        }),
        ...c.nodo.claves.flatMap((k, i) => [
          ...(i > 0
            ? [
                svg('line', {
                  class: 'arboles__separador',
                  x1: num(x + i * d.celda),
                  y1: num(c.y + 4),
                  x2: num(x + i * d.celda),
                  y2: num(c.y + d.altoCaja - 4),
                }),
              ]
            : []),
          svg(
            'text',
            {
              class: 'arboles__clave',
              'data-marcada': c.marcadas[i] === true ? '' : undefined,
              x: num(x + i * d.celda + d.celda / 2),
              y: num(c.y + d.altoCaja / 2),
              'dominant-baseline': 'central',
            },
            [],
            String(k),
          ),
        ]),
      ],
    );
  });
  const flecha = `url(#${idMarcador})`;
  return svg(
    'svg',
    {
      class: 'arboles__dibujo',
      viewBox: `0 0 ${num(ancho)} ${num(alto)}`,
      width: num(ancho),
      height: num(alto),
      role: 'img',
      'aria-label': textosMultivia(paso).descripcion,
    },
    [
      ...(d.enlaces.length > 0
        ? [
            svg('defs', {}, [
              svg(
                'marker',
                {
                  id: idMarcador,
                  class: 'arboles__punta',
                  viewBox: '0 0 10 10',
                  refX: '9',
                  refY: '5',
                  markerWidth: '7',
                  markerHeight: '7',
                  markerUnits: 'userSpaceOnUse',
                  orient: 'auto',
                },
                [svg('path', { d: 'M0,0 L10,5 L0,10 z' })],
              ),
            ]),
          ]
        : []),
      ...d.ramas.map((s) => linea(s, 'arboles__rama')),
      ...d.enlaces.map((s) => linea(s, 'arboles__enlace', { 'marker-end': flecha })),
      ...cajas,
    ],
  );
}

export const LEYENDA_MULTIVIA: Readonly<Record<TipoMultivia, readonly string[]>> = {
  b: [
    'caja con divisiones: un nodo y sus claves',
    'filete de color: camino recorrido',
    'filete grueso: el nodo de este paso',
    'filete discontinuo: desborde o subdesborde',
    'caja vacía discontinua: el hueco de una fusión',
    'resaltador: la clave que sube, baja o se quita',
    'contorno grueso: encontrada',
  ],
  bmas: [
    'caja con divisiones: un nodo y sus claves',
    'arriba, claves grises: copias que solo guían; los datos están en las hojas',
    'flechas entre hojas: el enlace a la hoja siguiente',
    'filete grueso: el nodo de este paso; filete de color: camino',
    'filete discontinuo: desborde o subdesborde',
    'resaltador: la clave que sube, se copia o se quita',
    'contorno grueso: encontrada',
  ],
};

export const EJEMPLOS_MULTIVIA: Readonly<Record<TipoMultivia, readonly EjemploArbolM[]>> = {
  b: EJEMPLOS_ARBOL_B,
  bmas: EJEMPLOS_ARBOL_B_MAS,
};

export function pasosMultivia(
  tipo: TipoMultivia,
  m: unknown,
  claves: unknown,
  operaciones: unknown,
): PasoMultivia[] {
  return tipo === 'b'
    ? pasosArbolB(m, claves, operaciones)
    : pasosArbolBMas(m, claves, operaciones);
}

export interface DatosArbolMultivia {
  readonly claves: readonly number[];
  readonly m: OrdenArbolB;
  readonly operaciones: readonly OperacionClave[];
}

/** Las claves (TOPES_ARBOL) y el orden m (solo 3 o 4, aunque el selector se haya manipulado). */
export function validarDatosArbolMultivia(
  claves: unknown,
  orden: unknown,
): ResultadoDatos<DatosArbolMultivia> {
  const lista = validarListaEnteros(claves, TOPES_ARBOL);
  if (!lista.ok) return { ok: false, error: lista.error, campo: 'claves' };
  const m = validarOrdenArbol(orden, ORDENES_ARBOL_B);
  if (!m.ok) return { ok: false, error: `Orden m: ${m.error}`, campo: 'orden' };
  return { ok: true, valor: { claves: lista.valor, m: m.valor, operaciones: [] } };
}

export const TOPE_TEXTO = `hasta ${String(TOPES_ARBOL.maxCantidad)} claves de ${String(TOPES_ARBOL.min)} a ${String(TOPES_ARBOL.max)}`;
