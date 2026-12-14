// Motor del árbol binario de búsqueda (Hito 7, Unidad 2.4; DESIGN.md §5, fila
// «Árbol binario (ABB y AVL)»), portado del «MOTOR DE ÁRBOLES» del HTML
// «Ordenamientos a lápiz y papel» con los mismos pasos: se construye el árbol
// insertando las claves una por una y luego se encadenan hasta 4 operaciones
// (insertar, buscar, eliminar en sus tres casos, o uno de los cuatro recorridos).
//
// Cada paso trae el estado entero que se dibuja: la foto del árbol (con altura y
// factor de equilibrio de cada nodo), el estado de los nodos marcados, el camino
// recorrido en la operación, lo escrito por un recorrido, el mensaje (que dice
// el porqué de cada decisión), la línea del programa («función.nombre», que la
// unidad traduce a la línea del .cpp) y las variables.
//
// Aquí vive también lo que comparte con el AVL (src/engines/avl.ts): la sesión
// que graba los pasos, la búsqueda y los recorridos.
//
// Lógica pura: sin DOM, sin azar, sin reloj. Fuera de los topes lanza ErrorArbol
// antes de generar nada.

import {
  comprobarClaves,
  comprobarOperaciones,
  ErrorArbol,
  etiquetaOperacion,
  MAX_PASOS_ARBOL,
  type EstadoNodo,
  type Estados,
  type NombresLinea,
  type OperacionBinaria,
  type Recorrido,
  type Variables,
} from './arbol-comun.ts';
import { plural } from './lista-numeros.ts';

// ---------------------------------------------------------------------------
// Nodos y fotos

/** Nodo de trabajo del motor (mutable; nunca sale del motor). */
export interface Nodo {
  readonly id: number;
  clave: number;
  izq: Nodo | null;
  der: Nodo | null;
}

/** Foto de un nodo en un paso: copia propia, con su altura y su factor de equilibrio. */
export interface NodoBinario {
  readonly id: number;
  readonly clave: number;
  /** Niveles del subárbol (una hoja mide 1; NULL, 0). */
  readonly altura: number;
  /** Factor de equilibrio: altura izquierda − altura derecha. */
  readonly fe: number;
  readonly izq: NodoBinario | null;
  readonly der: NodoBinario | null;
}

/** Altura del subárbol (NULL mide 0). */
export function altura(n: Nodo | null): number {
  return n ? 1 + Math.max(altura(n.izq), altura(n.der)) : 0;
}

/** Factor de equilibrio: altura izquierda − altura derecha. */
export const factor = (n: Nodo): number => altura(n.izq) - altura(n.der);

function foto(n: Nodo | null): NodoBinario | null {
  if (!n) return null;
  const izq = foto(n.izq);
  const der = foto(n.der);
  const hi = izq?.altura ?? 0;
  const hd = der?.altura ?? 0;
  return { id: n.id, clave: n.clave, altura: 1 + Math.max(hi, hd), fe: hi - hd, izq, der };
}

function idsDe(n: NodoBinario | null, ids: Set<number>): Set<number> {
  if (n) {
    ids.add(n.id);
    idsDe(n.izq, ids);
    idsDe(n.der, ids);
  }
  return ids;
}

/** Enlaces padre → hijo de una foto, con su lado («3<5»: 5 es el izquierdo de 3). */
function enlaces(n: NodoBinario | null, lista: [number, number, string][] = []) {
  if (n) {
    if (n.izq) lista.push([n.id, n.izq.id, '<']);
    if (n.der) lista.push([n.id, n.der.id, '>']);
    enlaces(n.izq, lista);
    enlaces(n.der, lista);
  }
  return lista;
}

/** Enlaces de `despues` que no estaban en `antes` (los que crea una rotación). */
export function enlacesNuevos(
  antes: NodoBinario | null,
  despues: NodoBinario | null,
): [number, number][] {
  const previos = new Set(enlaces(antes).map(([p, h, l]) => `${String(p)}${l}${String(h)}`));
  return enlaces(despues)
    .filter(([p, h, l]) => !previos.has(`${String(p)}${l}${String(h)}`))
    .map(([p, h]) => [p, h]);
}

/** Estado de un solo nodo (o ninguno si es NULL). */
export const uno = (n: Nodo | null, e: EstadoNodo): Record<number, EstadoNodo> =>
  n ? { [n.id]: e } : {};

// ---------------------------------------------------------------------------
// Pasos

/** Roles de una rotación AVL: z (el desequilibrado), y (su hijo alto) y x (el hijo alto de y). */
export interface Roles {
  readonly z: number;
  readonly y: number;
  readonly x: number;
}

export interface PasoArbolBinario<L extends string> {
  /** Foto del árbol en este paso (null si está vacío). */
  readonly arbol: NodoBinario | null;
  readonly estados: Estados;
  /** Nodos por los que ya pasó la operación (sin los que tienen estado en este paso). */
  readonly camino: readonly number[];
  /** AVL: z, y, x mientras dura una rotación. */
  readonly roles: Roles | null;
  /** AVL: enlaces padre → hijo que acaba de crear la rotación (se dibujan discontinuos). */
  readonly enlacesNuevos: readonly (readonly [number, number])[];
  /** Recorridos: las claves escritas hasta este paso. */
  readonly salida: readonly number[];
  readonly mensaje: string;
  /** La línea del programa que corre («insertar.menor»), o null en los pasos de resumen. */
  readonly linea: L | null;
  /** Índice de la operación (las inserciones de la construcción cuentan); −1 en el paso 0. */
  readonly operacion: number;
  /** «Insertar 50», «Eliminar 20», «Inorden»… */
  readonly etiqueta: string;
  readonly variables: Variables;
}

export interface ExtraPaso {
  readonly roles?: Roles;
  readonly enlacesNuevos?: readonly (readonly [number, number])[];
  readonly variables?: Variables;
}

/** Graba los pasos de un árbol binario: un paso es una foto entera, sin referencias compartidas. */
export class SesionBinaria<L extends string> {
  raiz: Nodo | null = null;
  readonly pasos: PasoArbolBinario<L>[] = [];
  /** Lo escrito por el recorrido en curso. */
  readonly salida: number[] = [];
  private ultimoId = 0;
  private operacion = -1;
  private etiqueta = 'Inicio';
  private base: Variables = {};
  private camino: number[] = [];

  nodo(clave: number): Nodo {
    this.ultimoId++;
    return { id: this.ultimoId, clave, izq: null, der: null };
  }

  /** Empieza una operación nueva: su etiqueta, sus variables fijas y un camino vacío. */
  empezar(etiqueta: string, base: Variables): void {
    this.operacion++;
    this.etiqueta = etiqueta;
    this.base = { ...base };
    this.camino = [];
    this.salida.length = 0;
  }

  foto(): NodoBinario | null {
    return foto(this.raiz);
  }

  paso(
    estados: Record<number, EstadoNodo>,
    mensaje: string,
    linea: L | null,
    extra: ExtraPaso = {},
  ): void {
    if (this.pasos.length >= MAX_PASOS_ARBOL) {
      throw new ErrorArbol('Demasiados pasos para mostrar.');
    }
    const arbol = foto(this.raiz);
    const presentes = idsDe(arbol, new Set());
    this.pasos.push({
      arbol,
      estados: { ...estados },
      camino: this.camino.filter((id) => presentes.has(id) && !(id in estados)),
      roles: extra.roles ? { ...extra.roles } : null,
      enlacesNuevos: (extra.enlacesNuevos ?? []).map(([p, h]) => [p, h] as const),
      salida: [...this.salida],
      mensaje,
      linea,
      operacion: this.operacion,
      etiqueta: this.etiqueta,
      variables: { ...this.base, ...extra.variables },
    });
    for (const [id, e] of Object.entries(estados)) {
      const n = Number(id);
      if (e === 'paso' && !this.camino.includes(n)) this.camino.push(n);
    }
  }

  /** Cambia el hijo `viejo` de `padre` por `nuevo` (sin padre, cambia la raíz). */
  reemplazar(padre: Nodo | null, viejo: Nodo, nuevo: Nodo | null): void {
    if (!padre) this.raiz = nuevo;
    else if (padre.izq === viejo) padre.izq = nuevo;
    else padre.der = nuevo;
  }
}

/** El paso 0: el árbol vacío y las claves que se van a insertar. */
export function pasoInicial<L extends string>(s: SesionBinaria<L>, claves: readonly number[]) {
  s.paso(
    {},
    `Árbol vacío. Con «Siguiente →» se insertan las claves una por una, en este orden: ${claves.join(', ')}.`,
    null,
  );
}

// ---------------------------------------------------------------------------
// Buscar y recorrer (iguales en el ABB y en el AVL)

export const LINEAS_BUSCAR = ['nulo', 'igual', 'menor', 'mayor'] as const;

export const LINEAS_RECORRIDO = {
  preorden: ['escribe'],
  inorden: ['escribe'],
  postorden: ['escribe'],
  niveles: ['escribe'],
} as const;

type LineaBuscar = `buscar.${(typeof LINEAS_BUSCAR)[number]}`;
type LineaRecorrido = NombresLinea<typeof LINEAS_RECORRIDO>;

/** Busca x bajando como en un ABB: menor → izquierda, mayor → derecha. */
export function buscarBinario<L extends string>(
  s: SesionBinaria<L | LineaBuscar>,
  x: number,
): void {
  let cur: Nodo | null = s.raiz;
  if (!cur) {
    s.paso({}, `El árbol está vacío (raiz == NULL): ${String(x)} no está.`, 'buscar.nulo', {
      variables: { r: 'NULL' },
    });
    return;
  }
  let comparaciones = 0;
  while (cur) {
    comparaciones++;
    const v: number = cur.clave;
    const r = { variables: { r: v } };
    if (x === v) {
      s.paso(
        uno(cur, 'encontrado'),
        `${String(x)} == ${String(v)}: ✓ encontrado, tras ${plural(comparaciones, 'comparación', 'comparaciones')}.`,
        'buscar.igual',
        r,
      );
      return;
    }
    const izquierda: boolean = x < v;
    const sig: Nodo | null = izquierda ? cur.izq : cur.der;
    s.paso(
      uno(cur, 'paso'),
      `Comparo ${String(x)} con ${String(v)}: ${String(x)} ${izquierda ? '<' : '>'} ${String(v)}. Si está, solo puede estar a la ${izquierda ? 'izquierda (ahí van los menores)' : 'derecha (ahí van los mayores)'}: el otro lado se descarta entero${sig ? '.' : '. Pero ahí no hay nodo (NULL).'}`,
      izquierda ? 'buscar.menor' : 'buscar.mayor',
      r,
    );
    cur = sig;
  }
  s.paso(
    {},
    `Llegué a un hueco (NULL): ${String(x)} no está en el árbol (si estuviera, tendría que estar justo aquí). Hizo ${plural(comparaciones, 'comparación', 'comparaciones')}.`,
    'buscar.nulo',
    { variables: { r: 'NULL' } },
  );
}

const INTRO_RECORRIDO: Readonly<Record<Recorrido, string>> = {
  preorden:
    'Preorden (N-I-D): primero el nodo, luego todo su subárbol izquierdo y al final el derecho.',
  inorden:
    'Inorden (I-N-D): primero todo el subárbol izquierdo, luego el nodo y al final el derecho. En un árbol de búsqueda sale de menor a mayor: a la izquierda de cada nodo están sus menores y a la derecha sus mayores.',
  postorden:
    'Postorden (I-D-N): primero los dos subárboles y al final el nodo. Es el orden para liberar un árbol: cada nodo se borra después que sus hijos.',
  niveles: 'Por niveles: de arriba hacia abajo y, en cada nivel, de izquierda a derecha.',
};

function porque(orden: Recorrido, n: Nodo, nivel: number): string {
  switch (orden) {
    case 'preorden':
      return 'al llegar a él, antes de bajar a sus hijos';
    case 'inorden':
      return n.izq
        ? 'ahora que terminé su subárbol izquierdo, antes del derecho'
        : 'enseguida: no tiene subárbol izquierdo que terminar antes';
    case 'postorden':
      return n.izq || n.der
        ? 'porque ya terminé sus subárboles'
        : 'enseguida: es hoja, no tiene subárboles que esperar';
    case 'niveles':
      return `(nivel ${String(nivel)}, contando la raíz como 1)`;
  }
}

/** Uno de los cuatro recorridos, nodo por nodo. */
export function recorrer<L extends string>(
  s: SesionBinaria<L | LineaRecorrido>,
  orden: Recorrido,
): void {
  if (!s.raiz) {
    s.paso({}, 'El árbol está vacío: el recorrido no escribe nada.', null);
    return;
  }
  const vistos: number[] = [];
  const visitar = (n: Nodo, nivel: number) => {
    const estados: Record<number, EstadoNodo> = {};
    for (const id of vistos) estados[id] = 'visto';
    estados[n.id] = 'paso';
    vistos.push(n.id);
    s.salida.push(n.clave);
    s.paso(
      estados,
      `Escribo ${String(n.clave)} ${porque(orden, n, nivel)}. Orden hasta ahora: ${s.salida.join(' → ')}.`,
      `${orden}.escribe`,
    );
  };
  s.paso({}, INTRO_RECORRIDO[orden], null);
  const pre = (n: Nodo | null) => {
    if (!n) return;
    visitar(n, 0);
    pre(n.izq);
    pre(n.der);
  };
  const ino = (n: Nodo | null) => {
    if (!n) return;
    ino(n.izq);
    visitar(n, 0);
    ino(n.der);
  };
  const pos = (n: Nodo | null) => {
    if (!n) return;
    pos(n.izq);
    pos(n.der);
    visitar(n, 0);
  };
  if (orden === 'preorden') pre(s.raiz);
  else if (orden === 'inorden') ino(s.raiz);
  else if (orden === 'postorden') pos(s.raiz);
  else {
    const cola: [Nodo, number][] = [[s.raiz, 1]];
    // for…of sigue también por lo que se agrega a la cola durante el recorrido.
    for (const [n, nivel] of cola) {
      visitar(n, nivel);
      if (n.izq) cola.push([n.izq, nivel + 1]);
      if (n.der) cola.push([n.der, nivel + 1]);
    }
  }
  s.paso(
    {},
    `Resultado final: ${s.salida.join(', ')}.${orden === 'inorden' ? ' Salió de menor a mayor, como debe en un árbol de búsqueda.' : ''}`,
    null,
  );
}

// ---------------------------------------------------------------------------
// ABB

/** Líneas del programa por función (`ABB.cpp` en el Hito 7, B). */
export const LINEAS_ABB = {
  insertar: ['crea', 'menor', 'mayor', 'igual'],
  buscar: LINEAS_BUSCAR,
  eliminar: ['nulo', 'menor', 'mayor', 'sinIzq', 'sinDer', 'minimo', 'copia', 'quitaSucesor'],
  ...LINEAS_RECORRIDO,
} as const;

export type LineaAbb = NombresLinea<typeof LINEAS_ABB>;
export type PasoAbb = PasoArbolBinario<LineaAbb>;

export interface EjemploArbol<O> {
  readonly nombre: string;
  readonly claves: readonly number[];
  readonly operaciones: readonly O[];
}

/** Ejemplos del HTML («Para eliminar» encadena los tres casos: hoja, un hijo y dos hijos). */
export const EJEMPLOS_ABB: readonly EjemploArbol<OperacionBinaria>[] = [
  { nombre: 'Equilibrado', claves: [50, 30, 70, 20, 40, 60, 80], operaciones: [] },
  { nombre: 'Torcido', claves: [10, 20, 30, 40, 50], operaciones: [] },
  {
    nombre: 'Para eliminar',
    claves: [50, 30, 70, 20, 40, 60, 80, 35, 65],
    operaciones: [
      { tipo: 'eliminar', clave: 20 },
      { tipo: 'eliminar', clave: 40 },
      { tipo: 'eliminar', clave: 50 },
    ],
  },
];

export function insertarAbb(s: SesionBinaria<LineaAbb>, x: number): void {
  if (!s.raiz) {
    s.raiz = s.nodo(x);
    s.paso(
      uno(s.raiz, 'nuevo'),
      `El árbol está vacío (raiz == NULL): se crea el nodo ${String(x)} y queda como raíz.`,
      'insertar.crea',
      { variables: { r: 'NULL' } },
    );
    return;
  }
  let cur: Nodo = s.raiz;
  for (;;) {
    const v = cur.clave;
    if (x === v) {
      s.paso(
        uno(cur, 'paso'),
        `${String(x)} == ${String(v)}: ya está en el árbol. En un ABB no se repiten claves (cada una tiene un solo lugar posible), así que no se inserta.`,
        'insertar.igual',
        { variables: { r: v } },
      );
      return;
    }
    const izquierda = x < v;
    const sig: Nodo | null = izquierda ? cur.izq : cur.der;
    s.paso(
      uno(cur, 'paso'),
      `Comparo ${String(x)} con ${String(v)}: ${String(x)} ${izquierda ? '<' : '>'} ${String(v)} → voy a la ${izquierda ? 'izquierda (ahí van los menores)' : 'derecha (ahí van los mayores)'}${sig ? '.' : ', y ahí no hay nadie (NULL): ese es su lugar.'}`,
      izquierda ? 'insertar.menor' : 'insertar.mayor',
      { variables: { r: v } },
    );
    if (!sig) {
      const n = s.nodo(x);
      if (izquierda) cur.izq = n;
      else cur.der = n;
      s.paso(
        uno(n, 'nuevo'),
        `Se crea el nodo ${String(x)} como hijo ${izquierda ? 'izquierdo' : 'derecho'} de ${String(v)}. Un ABB siempre inserta en un hueco: el nuevo queda como hoja y ningún otro nodo se mueve.`,
        'insertar.crea',
        { variables: { r: 'NULL' } },
      );
      return;
    }
    cur = sig;
  }
}

export function eliminarAbb(s: SesionBinaria<LineaAbb>, x: number): void {
  let cur = s.raiz;
  let padre: Nodo | null = null;
  while (cur && cur.clave !== x) {
    const izquierda = x < cur.clave;
    s.paso(
      uno(cur, 'paso'),
      `Busco ${String(x)}: ${String(x)} ${izquierda ? '<' : '>'} ${String(cur.clave)} → ${izquierda ? 'izquierda' : 'derecha'}.`,
      izquierda ? 'eliminar.menor' : 'eliminar.mayor',
      { variables: { r: cur.clave } },
    );
    padre = cur;
    cur = izquierda ? cur.izq : cur.der;
  }
  if (!cur) {
    s.paso(
      {},
      `Llegué a un hueco (NULL): ${String(x)} no está en el árbol, no hay nada que eliminar.`,
      'eliminar.nulo',
      { variables: { r: 'NULL' } },
    );
    return;
  }
  const r = { variables: { r: x } };
  if (!cur.izq && !cur.der) {
    s.paso(
      uno(cur, 'problema'),
      `${String(x)} es una hoja (caso 1, sin hijos): se quita y su padre pasa a apuntar a NULL.`,
      'eliminar.sinIzq',
      r,
    );
    s.reemplazar(padre, cur, null);
    s.paso({}, 'Listo: el nodo desapareció y ningún otro se movió.', 'eliminar.sinIzq', r);
    return;
  }
  if (!cur.izq || !cur.der) {
    const hijo = cur.izq ?? cur.der;
    if (!hijo) throw new Error('eliminarAbb: caso 2 sin hijo');
    const lado = cur.izq ? 'eliminar.sinDer' : 'eliminar.sinIzq';
    s.paso(
      uno(cur, 'problema'),
      `${String(x)} tiene un solo hijo, ${String(hijo.clave)} (caso 2): ese hijo sube a su lugar con todo su subárbol. El orden se conserva, porque ese subárbol ya estaba del mismo lado que ${String(x)} respecto de los nodos de arriba.`,
      lado,
      r,
    );
    s.reemplazar(padre, cur, hijo);
    s.paso(
      uno(hijo, 'resultado'),
      `Listo: ${String(hijo.clave)} ocupa el lugar de ${String(x)} (con todo su subárbol).`,
      lado,
      r,
    );
    return;
  }
  s.paso(
    uno(cur, 'problema'),
    `${String(x)} tiene dos hijos (caso 3): no se puede quitar sin dejar dos subárboles sueltos. Se reemplaza por su sucesor inorden, el menor del subárbol derecho: es mayor que todo lo de la izquierda y menor que todo lo demás de la derecha, así que puede ocupar su lugar sin romper la regla del ABB.`,
    'eliminar.minimo',
    r,
  );
  let padreSuc = cur;
  let suc = cur.der;
  s.paso(
    { [cur.id]: 'problema', [suc.id]: 'paso' },
    `Un paso a la derecha (${String(suc.clave)}) y después siempre a la izquierda: el menor de un subárbol está en su extremo izquierdo.`,
    'eliminar.minimo',
    r,
  );
  while (suc.izq) {
    padreSuc = suc;
    suc = suc.izq;
    s.paso(
      { [cur.id]: 'problema', [suc.id]: 'paso' },
      `Sigo a la izquierda: ${String(suc.clave)}.`,
      'eliminar.minimo',
      r,
    );
  }
  const vs = suc.clave;
  s.paso(
    { [cur.id]: 'problema', [suc.id]: 'mueve' },
    `El sucesor es ${String(vs)}: no tiene hijo izquierdo (si lo tuviera, habría uno menor). Su clave se copia sobre ${String(x)}.`,
    'eliminar.minimo',
    r,
  );
  cur.clave = vs;
  s.paso(
    { [cur.id]: 'resultado', [suc.id]: 'problema' },
    `Ahora el nodo dice ${String(vs)}, y el nodo original del ${String(vs)} sobra. Quitarlo es fácil: como no tiene hijo izquierdo, es el caso 1 (hoja) o el 2 (solo hijo derecho).`,
    'eliminar.copia',
    r,
  );
  const hijoSuc = suc.der;
  s.reemplazar(padreSuc, suc, hijoSuc);
  s.paso(
    uno(cur, 'resultado'),
    `Listo: se quitó el ${String(vs)} repetido${hijoSuc ? `, y su hijo ${String(hijoSuc.clave)} subió a su lugar` : ''}. ${String(x)} ya no está en el árbol.`,
    'eliminar.quitaSucesor',
    r,
  );
}

/**
 * Pasos del ABB: el paso 0 (vacío), la inserción de cada clave y después cada
 * operación pedida. Las claves repetidas no se insertan (lo dice su paso).
 */
export function pasosAbb(claves: unknown, operaciones: unknown = []): PasoAbb[] {
  const c = comprobarClaves(claves);
  const ops = comprobarOperaciones(operaciones, true);
  const s = new SesionBinaria<LineaAbb>();
  pasoInicial(s, c);
  for (const x of c) {
    s.empezar(`Insertar ${String(x)}`, { x });
    insertarAbb(s, x);
  }
  for (const op of ops) {
    if (op.tipo === 'recorrido') {
      s.empezar(etiquetaOperacion(op), {});
      recorrer(s, op.orden);
      continue;
    }
    s.empezar(etiquetaOperacion(op), { x: op.clave });
    if (op.tipo === 'insertar') insertarAbb(s, op.clave);
    else if (op.tipo === 'buscar') buscarBinario(s, op.clave);
    else eliminarAbb(s, op.clave);
  }
  return s.pasos;
}
