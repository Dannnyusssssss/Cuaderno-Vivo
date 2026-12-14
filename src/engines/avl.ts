// Motor del árbol AVL (Hito 7, Unidad 2.4; DESIGN.md §5, fila «Árbol binario
// (ABB y AVL)»), portado del «MOTOR DE ÁRBOLES» del HTML «Ordenamientos a lápiz
// y papel» con los mismos pasos. Inserta y elimina como un ABB y después revisa
// los factores de equilibrio (fe = altura izquierda − altura derecha) de abajo
// hacia arriba. El primer nodo con |fe| = 2 es z; y es su hijo del lado más
// alto y x el hijo de y que decide el caso: en línea recta (LL, RR) basta una
// rotación simple; en codo (LR, RL), dos.
//
// Cada rotación se ve en dos momentos: antes (z desequilibrado; y, x con su
// insignia) y después (los nodos que se movieron y los enlaces nuevos, que se
// dibujan discontinuos); la doble tiene además el paso intermedio. Los roles z,
// y, x van en `roles` mientras dura la rotación.
//
// Lógica pura: sin DOM, sin azar, sin reloj. Fuera de los topes lanza ErrorArbol
// antes de generar nada.

import {
  comprobarClaves,
  comprobarOperaciones,
  conSigno,
  etiquetaOperacion,
  type NombresLinea,
  type OperacionBinaria,
} from './arbol-comun.ts';
import {
  altura,
  buscarBinario,
  enlacesNuevos,
  factor,
  LINEAS_BUSCAR,
  LINEAS_RECORRIDO,
  pasoInicial,
  recorrer,
  SesionBinaria,
  uno,
  type EjemploArbol,
  type Nodo,
  type PasoArbolBinario,
  type Roles,
} from './abb.ts';

/** Líneas del programa por función (`AVL.cpp` en el Hito 7, B). */
export const LINEAS_AVL = {
  insertar: ['crea', 'menor', 'mayor', 'igual'],
  buscar: LINEAS_BUSCAR,
  eliminar: ['nulo', 'menor', 'mayor', 'sinIzq', 'sinDer', 'minimo', 'copia'],
  balancear: ['revisa', 'fe', 'rotIzqDer', 'rotDer', 'rotDerIzq', 'rotIzq', 'equilibrado'],
  ...LINEAS_RECORRIDO,
} as const;

export type LineaAvl = NombresLinea<typeof LINEAS_AVL>;
export type PasoAvl = PasoArbolBinario<LineaAvl>;

/** Los cuatro casos de desequilibrio (z pesado a…, y pesado a…). */
export type CasoAvl = 'LL' | 'RR' | 'LR' | 'RL';

/** Ejemplos del HTML (el «Ejemplo del documento» es aquí «Ejemplo de clase»). */
export const EJEMPLOS_AVL: readonly EjemploArbol<OperacionBinaria>[] = [
  { nombre: 'LL: 30 20 10', claves: [30, 20, 10], operaciones: [] },
  { nombre: 'RR: 10 20 30', claves: [10, 20, 30], operaciones: [] },
  { nombre: 'LR: 30 10 20', claves: [30, 10, 20], operaciones: [] },
  { nombre: 'RL: 10 30 20', claves: [10, 30, 20], operaciones: [] },
  { nombre: 'Ejemplo de clase', claves: [10, 20, 30, 40, 50, 25, 5], operaciones: [] },
  {
    nombre: 'Eliminar con rotación',
    claves: [30, 20, 40, 10],
    operaciones: [{ tipo: 'eliminar', clave: 40 }],
  },
];

type Sesion = SesionBinaria<LineaAvl>;

function rotarDerecha(s: Sesion, z: Nodo, padre: Nodo | null): Nodo {
  const y = z.izq;
  if (!y) throw new Error('rotarDerecha: z sin hijo izquierdo');
  z.izq = y.der;
  y.der = z;
  s.reemplazar(padre, z, y);
  return y;
}

function rotarIzquierda(s: Sesion, z: Nodo, padre: Nodo | null): Nodo {
  const y = z.der;
  if (!y) throw new Error('rotarIzquierda: z sin hijo derecho');
  z.der = y.izq;
  y.izq = z;
  s.reemplazar(padre, z, y);
  return y;
}

const N = (n: Nodo): string => String(n.clave);

/** «fe(30) = 2 − 0 = +2». */
const feDe = (n: Nodo): string =>
  `fe(${N(n)}) = ${String(altura(n.izq))} − ${String(altura(n.der))} = ${conSigno(factor(n))}`;

const LADO = { L: 'izquierda', R: 'derecha' } as const;

function porqueCaso(caso: CasoAvl, fy: number): string {
  const [a, b] = [LADO[caso[0] as 'L' | 'R'], LADO[caso[1] as 'L' | 'R']];
  if (caso === 'LL' || caso === 'RR') {
    const empate =
      fy === 0
        ? ` (y tiene fe = 0: sus dos lados pesan igual, algo que solo pasa al eliminar; se trata como línea recta y una rotación simple basta)`
        : '';
    const giro = caso === 'LL' ? 'a la derecha' : 'a la izquierda';
    return `De z a y se baja por la ${a} y de y a x también por la ${b}: están en línea recta. Caso ${caso === 'LL' ? 'Izquierda-Izquierda' : 'Derecha-Derecha'}${empate}: basta una rotación simple ${giro} sobre z.`;
  }
  const [primera, segunda] =
    caso === 'LR' ? ['a la izquierda', 'a la derecha'] : ['a la derecha', 'a la izquierda'];
  return `De z a y se baja por la ${a}, pero de y a x por la ${b}: hacen un codo. Caso ${caso === 'LR' ? 'Izquierda-Derecha' : 'Derecha-Izquierda'}: una rotación simple sobre z no lo arregla (el codo solo cambiaría de lado). Primero se endereza con una rotación ${primera} sobre y, y luego una ${segunda} sobre z.`;
}

/**
 * Recorre `camino` (de la raíz al padre del cambio) de abajo hacia arriba y
 * rota donde |fe| = 2. Con `soloUna` (inserción) para tras la primera rotación.
 * Devuelve si rotó.
 */
function balancear(s: Sesion, camino: Nodo[], soloUna: boolean): boolean {
  let roto = false;
  for (let i = camino.length - 1; i >= 0; i--) {
    const z = camino[i];
    if (!z) continue;
    const padre = camino[i - 1] ?? null;
    const fz = factor(z);
    if (fz <= 1 && fz >= -1) continue;
    const cual = roto ? 'el siguiente' : 'el primero';
    roto = true;
    const izquierda = fz > 1;
    const y = izquierda ? z.izq : z.der;
    if (!y) throw new Error('balancear: z desequilibrado sin hijo alto');
    const fy = factor(y);
    const caso: CasoAvl = izquierda ? (fy >= 0 ? 'LL' : 'LR') : fy <= 0 ? 'RR' : 'RL';
    const x = caso === 'LL' || caso === 'RL' ? y.izq : y.der;
    if (!x) throw new Error('balancear: y sin el hijo x');
    const roles: Roles = { z: z.id, y: y.id, x: x.id };
    const vars = { z: z.clave, y: y.clave, 'fe(z)': conSigno(fz), 'fe(y)': conSigno(fy), caso };
    s.paso(
      { [z.id]: 'problema', [y.id]: 'mueve' },
      `¡Desequilibrio en ${N(z)}! ${feDe(z)}: pasa de ±1. z = ${N(z)} es ${cual} con |fe| = 2 subiendo desde el cambio; y = ${N(y)} es su hijo del lado más alto (${feDe(y)}) y x = ${N(x)} es el hijo más alto de y (si empatan, el del mismo lado que y). ${porqueCaso(caso, fy)}`,
      'balancear.fe',
      { roles, variables: vars },
    );
    let antes = s.foto();
    if (caso === 'LL' || caso === 'RR') {
      const t2 = caso === 'LL' ? y.der : y.izq;
      const sube = caso === 'LL' ? rotarDerecha(s, z, padre) : rotarIzquierda(s, z, padre);
      const lado = caso === 'LL' ? 'derecho' : 'izquierdo';
      const otro = caso === 'LL' ? 'izquierdo' : 'derecho';
      s.paso(
        { [sube.id]: 'resultado', [z.id]: 'mueve' },
        `Rotación simple ${caso === 'LL' ? 'a la derecha' : 'a la izquierda'} sobre z = ${N(z)}: y = ${N(y)} sube a su lugar y z baja como su hijo ${lado}. ${t2 ? `El antiguo subárbol ${lado} de y (${N(t2)}) pasa a ser el hijo ${otro} de z: sus claves están entre y y z, así que el orden se conserva.` : `y no tenía hijo ${lado}, así que no hay subárbol que pasar de lado.`} Ahora ${feDe(y)} y ${feDe(z)}.`,
        caso === 'LL' ? 'balancear.rotDer' : 'balancear.rotIzq',
        { roles, enlacesNuevos: enlacesNuevos(antes, s.foto()), variables: vars },
      );
    } else {
      const lr = caso === 'LR';
      const medio = lr ? rotarIzquierda(s, y, z) : rotarDerecha(s, y, z);
      s.paso(
        { [z.id]: 'problema', [medio.id]: 'mueve' },
        `1.ª rotación, ${lr ? 'a la izquierda' : 'a la derecha'} sobre y = ${N(y)}: x = ${N(x)} sube en lugar de y. Ahora z, x e y quedan en línea recta hacia la ${lr ? 'izquierda' : 'derecha'}: el codo se volvió el caso ${lr ? 'Izquierda-Izquierda' : 'Derecha-Derecha'}.`,
        lr ? 'balancear.rotIzqDer' : 'balancear.rotDerIzq',
        { roles, enlacesNuevos: enlacesNuevos(antes, s.foto()), variables: vars },
      );
      antes = s.foto();
      const sube = lr ? rotarDerecha(s, z, padre) : rotarIzquierda(s, z, padre);
      s.paso(
        { [sube.id]: 'resultado', [z.id]: 'mueve', [y.id]: 'mueve' },
        `2.ª rotación, ${lr ? 'a la derecha' : 'a la izquierda'} sobre z = ${N(z)}: x = ${N(x)} sube a la raíz del subárbol, con ${lr ? `y = ${N(y)} a su izquierda y z = ${N(z)} a su derecha` : `z = ${N(z)} a su izquierda e y = ${N(y)} a su derecha`}. Los hijos que tenía x se reparten: el izquierdo pasa a ${lr ? 'y' : 'z'} y el derecho a ${lr ? 'z' : 'y'}. Ahora ${feDe(sube)}.`,
        lr ? 'balancear.rotDer' : 'balancear.rotIzq',
        { roles, enlacesNuevos: enlacesNuevos(antes, s.foto()), variables: vars },
      );
    }
    if (soloUna) return true;
  }
  return roto;
}

/** «30: +1, 50: +1». */
const factores = (camino: readonly Nodo[]): string =>
  [...camino]
    .reverse()
    .map((n) => `${N(n)}: ${conSigno(factor(n))}`)
    .join(', ');

export function insertarAvl(s: Sesion, x: number): void {
  if (!s.raiz) {
    s.raiz = s.nodo(x);
    s.paso(
      uno(s.raiz, 'nuevo'),
      `Árbol vacío (raiz == NULL): ${String(x)} es la raíz. Un solo nodo está equilibrado (fe = 0).`,
      'insertar.crea',
      { variables: { r: 'NULL' } },
    );
    return;
  }
  const camino: Nodo[] = [];
  let cur: Nodo = s.raiz;
  for (;;) {
    const v = cur.clave;
    if (x === v) {
      s.paso(
        uno(cur, 'paso'),
        `${String(x)} == ${String(v)}: ya existe. Como en un ABB, no se repiten claves: no se inserta.`,
        'insertar.igual',
        { variables: { r: v } },
      );
      return;
    }
    const izquierda = x < v;
    const sig: Nodo | null = izquierda ? cur.izq : cur.der;
    camino.push(cur);
    s.paso(
      uno(cur, 'paso'),
      `Bajo como en un ABB: ${String(x)} ${izquierda ? '<' : '>'} ${String(v)} → ${izquierda ? 'izquierda' : 'derecha'}${sig ? '.' : ', y ahí no hay nadie (NULL): ese es su lugar.'}`,
      izquierda ? 'insertar.menor' : 'insertar.mayor',
      { variables: { r: v } },
    );
    if (!sig) {
      const n = s.nodo(x);
      if (izquierda) cur.izq = n;
      else cur.der = n;
      s.paso(
        uno(n, 'nuevo'),
        `Se inserta ${String(x)} como hoja. Su llegada puede haber alargado una rama: ahora se recalculan, de abajo hacia arriba, las alturas y los fe de sus antecesores. El primero que llegue a ±2 será z.`,
        'insertar.crea',
        { variables: { r: 'NULL' } },
      );
      break;
    }
    cur = sig;
  }
  if (!balancear(s, camino, true)) {
    s.paso(
      {},
      `Subiendo hasta la raíz, todos los fe quedan entre −1 y 1 (${factores(camino)}): el árbol sigue equilibrado y no hace falta rotar.`,
      'balancear.equilibrado',
    );
  } else {
    s.paso(
      {},
      'Equilibrado otra vez: todos los fe están entre −1 y 1. En la inserción basta una rotación (simple o doble): tras ella, el subárbol vuelve a la altura que tenía antes de insertar, así que nada más arriba cambia.',
      null,
    );
  }
}

export function eliminarAvl(s: Sesion, x: number): void {
  const camino: Nodo[] = [];
  let cur = s.raiz;
  while (cur && cur.clave !== x) {
    const izquierda = x < cur.clave;
    s.paso(
      uno(cur, 'paso'),
      `Busco ${String(x)}: ${String(x)} ${izquierda ? '<' : '>'} ${String(cur.clave)} → ${izquierda ? 'izquierda' : 'derecha'}.`,
      izquierda ? 'eliminar.menor' : 'eliminar.mayor',
      { variables: { r: cur.clave } },
    );
    camino.push(cur);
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
  const padre = camino.at(-1) ?? null;
  if (!cur.izq || !cur.der) {
    const hijo = cur.izq ?? cur.der;
    s.paso(
      uno(cur, 'problema'),
      hijo
        ? `${String(x)} tiene un solo hijo (${String(hijo.clave)}): como en un ABB, ese hijo sube a su lugar.`
        : `${String(x)} es hoja: como en un ABB, se quita sin más.`,
      cur.izq ? 'eliminar.sinDer' : 'eliminar.sinIzq',
      r,
    );
    s.reemplazar(padre, cur, hijo);
  } else {
    s.paso(
      uno(cur, 'problema'),
      `${String(x)} tiene dos hijos: como en un ABB, se reemplaza por su sucesor inorden (el menor del subárbol derecho), que puede ocupar su lugar sin romper el orden.`,
      'eliminar.minimo',
      r,
    );
    camino.push(cur);
    let padreSuc = cur;
    let suc = cur.der;
    while (suc.izq) {
      camino.push(suc);
      padreSuc = suc;
      suc = suc.izq;
    }
    s.paso(
      { [cur.id]: 'problema', [suc.id]: 'mueve' },
      `El sucesor es ${String(suc.clave)} (un paso a la derecha y luego todo a la izquierda). Se copia sobre ${String(x)} y se quita su nodo original, que no tiene hijo izquierdo.`,
      'eliminar.copia',
      r,
    );
    cur.clave = suc.clave;
    s.reemplazar(padreSuc, suc, suc.der);
  }
  s.paso(
    {},
    'Nodo eliminado. Ahora se revisan los fe de abajo hacia arriba. Al eliminar, una rama se acorta, y una rotación también puede acortar su subárbol y desequilibrar a otro antecesor: puede hacer falta más de una rotación.',
    'balancear.revisa',
  );
  const roto = balancear(s, camino, false);
  s.paso(
    {},
    roto
      ? 'Revisado hasta la raíz: todos los fe están entre −1 y 1. El árbol está equilibrado otra vez.'
      : 'Revisado hasta la raíz: ningún fe pasó de ±1, no hizo falta rotar.',
    roto ? null : 'balancear.equilibrado',
  );
}

/**
 * Pasos del AVL: el paso 0 (vacío), la inserción de cada clave (con sus
 * rotaciones) y después cada operación pedida.
 */
export function pasosAvl(claves: unknown, operaciones: unknown = []): PasoAvl[] {
  const c = comprobarClaves(claves);
  const ops = comprobarOperaciones(operaciones, true);
  const s: Sesion = new SesionBinaria<LineaAvl>();
  pasoInicial(s, c);
  for (const x of c) {
    s.empezar(`Insertar ${String(x)}`, { x });
    insertarAvl(s, x);
  }
  for (const op of ops) {
    if (op.tipo === 'recorrido') {
      s.empezar(etiquetaOperacion(op), {});
      recorrer(s, op.orden);
      continue;
    }
    s.empezar(etiquetaOperacion(op), { x: op.clave });
    if (op.tipo === 'insertar') insertarAvl(s, op.clave);
    else if (op.tipo === 'buscar') buscarBinario(s, op.clave);
    else eliminarAvl(s, op.clave);
  }
  return s.pasos;
}
