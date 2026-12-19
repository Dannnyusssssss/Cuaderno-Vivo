// Líneas de ABB.cpp, AVL.cpp y ArbolB.cpp (2.4) que corresponden a cada nombre
// de línea de los motores de árboles (LINEAS_ABB, LINEAS_AVL y LINEAS_ARBOL_B,
// «función.nombre»). Como en lineas-hash.ts, se calculan en el build a partir del
// archivo real: el bloque vivo escribe bajo el mensaje la línea que corre de
// verdad, con su archivo, su número y en las dos notaciones.
//
// Cada nombre se busca dentro de un método, que se reconoce por su cabecera
// completa (las funciones públicas y las recursivas privadas se llaman igual:
// insertar(int x) e insertar(NodoArbol* r, int x)), por el texto exacto del
// código, sin el comentario final; si el mismo código aparece dos veces en el
// método (los dos return false; de ArbolB::insertar), se distingue por la línea
// de encima. Si el código cambia y un nombre deja de aparecer exactamente una
// vez, el build se detiene. El árbol B+ no tiene programa (decisión 9 del plan
// del Hito 7): su bloque no muestra línea.

import { leerArchivo } from './ejercicios-cpp.ts';
import { codigoSinComentario, type LineaOrdenamiento } from './lineas-ordenamiento.ts';
import { aCorchetes } from './notacion-cpp.ts';
import { NOMBRES_LINEA } from './vista-arbol.ts';

/** Los árboles con programa en C++. */
export const ARBOLES_CON_CPP = ['abb', 'avl', 'arbol-b'] as const;
export type ArbolConCpp = (typeof ARBOLES_CON_CPP)[number];

export const RUTA_ARBOL: Readonly<Record<ArbolConCpp, string>> = {
  abb: 'estructura-de-datos/2-4-arboles/abb',
  avl: 'estructura-de-datos/2-4-arboles/avl',
  'arbol-b': 'estructura-de-datos/2-4-arboles/arbol-b',
};

export const ARCHIVO_ARBOL: Readonly<Record<ArbolConCpp, string>> = {
  abb: 'ABB.cpp',
  avl: 'AVL.cpp',
  'arbol-b': 'ArbolB.cpp',
};

export interface Busqueda {
  /** La cabecera completa del método, tal como está en la columna 0. */
  readonly metodo: string;
  readonly codigo: string;
  /** El código de la línea de encima, si el mismo código se repite en el método. */
  readonly tras?: string;
}

/** Las búsquedas que comparten el ABB y el AVL (cambia el tipo del nodo). */
function binarias(clase: 'ABB' | 'AVL', nodo: 'NodoArbol' | 'NodoAVL') {
  const ins = `${nodo}* ${clase}::insertar(${nodo}* r, int x) {`;
  const bus = `bool ${clase}::buscar(${nodo}* r, int x) const {`;
  const eli = `${nodo}* ${clase}::eliminar(${nodo}* r, int x) {`;
  const escribe = 'cout << r->getDato() << " ";';
  const recorrido = (metodo: string): Busqueda => ({
    metodo: `void ${clase}::${metodo} const {`,
    codigo: escribe,
  });
  return {
    'insertar.crea': { metodo: ins, codigo: `return new ${nodo}(x);` },
    'insertar.menor': { metodo: ins, codigo: 'r->setIzq(insertar(r->getIzq(), x));' },
    'insertar.mayor': { metodo: ins, codigo: 'r->setDer(insertar(r->getDer(), x));' },
    // Ya estaba: el return r; que devuelve el nodo sin tocarlo.
    'insertar.igual': { metodo: ins, codigo: 'return r;' },
    'buscar.nulo': { metodo: bus, codigo: 'return false;' },
    'buscar.igual': { metodo: bus, codigo: 'return true;' },
    'buscar.menor': { metodo: bus, codigo: 'return buscar(r->getIzq(), x);' },
    'buscar.mayor': { metodo: bus, codigo: 'return buscar(r->getDer(), x);' },
    'eliminar.nulo': { metodo: eli, codigo: 'return NULL;' },
    'eliminar.menor': { metodo: eli, codigo: 'r->setIzq(eliminar(r->getIzq(), x));' },
    'eliminar.mayor': { metodo: eli, codigo: 'r->setDer(eliminar(r->getDer(), x));' },
    'eliminar.sinIzq': { metodo: eli, codigo: 'if (r->getIzq() == NULL) {' },
    'eliminar.sinDer': { metodo: eli, codigo: 'if (r->getDer() == NULL) {' },
    'eliminar.minimo': { metodo: eli, codigo: `${nodo}* suc = minimo(r->getDer());` },
    'eliminar.copia': { metodo: eli, codigo: 'r->setDato(suc->getDato());' },
    'preorden.escribe': recorrido(`preorden(${nodo}* r)`),
    'inorden.escribe': recorrido(`inorden(${nodo}* r)`),
    'postorden.escribe': recorrido(`postorden(${nodo}* r)`),
    'niveles.escribe': recorrido(`imprimirNivel(${nodo}* r, int nivel)`),
  } satisfies Record<string, Busqueda>;
}

const ABB_ELI = 'NodoArbol* ABB::eliminar(NodoArbol* r, int x) {';
const AVL_ELI = 'NodoAVL* AVL::eliminar(NodoAVL* r, int x) {';
const AVL_BAL = 'NodoAVL* AVL::balancear(NodoAVL* n) {';
const B_INS = 'bool ArbolB::insertar(NodoB* p, int x, int& subida, NodoB*& nuevoDer) {';
const B_BUS = 'bool ArbolB::buscar(NodoB* p, int x) const {';
const B_ELI = 'void ArbolB::eliminar(NodoB* p, int x) {';
const B_ARR = 'void ArbolB::arreglar(NodoB* p, int i) {';

const CODIGO: Readonly<Record<ArbolConCpp, Readonly<Record<string, Busqueda>>>> = {
  abb: {
    ...binarias('ABB', 'NodoArbol'),
    // El sucesor ya copiado: se quita su nodo original del subárbol derecho.
    'eliminar.quitaSucesor': {
      metodo: ABB_ELI,
      codigo: 'r->setDer(eliminar(r->getDer(), suc->getDato()));',
    },
  },
  avl: {
    ...binarias('AVL', 'NodoAVL'),
    // Al volver de la recursión se revisa cada nodo del camino.
    'balancear.revisa': { metodo: AVL_ELI, codigo: 'return balancear(r);' },
    'balancear.fe': { metodo: AVL_BAL, codigo: 'int f = fe(n);' },
    'balancear.rotIzqDer': { metodo: AVL_BAL, codigo: 'n->setIzq(rotarIzquierda(n->getIzq()));' },
    'balancear.rotDer': { metodo: AVL_BAL, codigo: 'return rotarDerecha(n);' },
    'balancear.rotDerIzq': { metodo: AVL_BAL, codigo: 'n->setDer(rotarDerecha(n->getDer()));' },
    'balancear.rotIzq': { metodo: AVL_BAL, codigo: 'return rotarIzquierda(n);' },
    'balancear.equilibrado': { metodo: AVL_BAL, codigo: 'return n;' },
  },
  'arbol-b': {
    'insertar.busca': { metodo: B_INS, codigo: 'if (p->esHoja()) {' },
    'insertar.repetida': {
      metodo: B_INS,
      codigo: 'return false;',
      tras: 'if (i < p->getN() && p->getClave(i) == x)',
    },
    'insertar.baja': { metodo: B_INS, codigo: 'if (insertar(p->getHijo(i), x, s, d)) {' },
    'insertar.hoja': { metodo: B_INS, codigo: 'p->setClave(i, x);' },
    'insertar.desborde': { metodo: B_INS, codigo: 'int medio = m / 2;' },
    // La división muestra dónde aterriza la clave que sube: en el padre…
    'insertar.divide': { metodo: B_INS, codigo: 'p->setClave(i, s);' },
    // …o en una raíz nueva, si se dividió la raíz.
    'insertar.nuevaRaiz': { metodo: 'void ArbolB::insertar(int x) {', codigo: 'raiz = nueva;' },
    'buscar.encontrada': { metodo: B_BUS, codigo: 'return true;' },
    'buscar.noEsta': { metodo: B_BUS, codigo: 'return false;' },
    'buscar.baja': { metodo: B_BUS, codigo: 'return buscar(p->getHijo(i), x);' },
    'eliminar.baja': { metodo: B_ELI, codigo: 'eliminar(p->getHijo(i), x);' },
    'eliminar.noEsta': { metodo: B_ELI, codigo: 'return;', tras: 'if (p->esHoja())' },
    'eliminar.quitaHoja': { metodo: B_ELI, codigo: 'p->setN(p->getN() - 1);' },
    'eliminar.sucesor': { metodo: B_ELI, codigo: 'p->setClave(i, vs);' },
    'eliminar.subdesborde': { metodo: B_ARR, codigo: 'if (p->getHijo(i)->getN() >= minimo)' },
    'eliminar.prestaIzq': { metodo: B_ARR, codigo: 'prestarIzq(p, i);' },
    'eliminar.prestaDer': { metodo: B_ARR, codigo: 'prestarDer(p, i);' },
    'eliminar.fusionIzq': { metodo: B_ARR, codigo: 'fusionar(p, i - 1);' },
    'eliminar.fusionDer': { metodo: B_ARR, codigo: 'fusionar(p, i);' },
    'eliminar.raizVacia': {
      metodo: 'void ArbolB::eliminar(int x) {',
      codigo: 'raiz = vieja->getHijo(0);',
    },
  },
};

/** «insertar.menor», «balancear.rotDer»…: los nombres que usa el motor de ese árbol. */
export function nombresDeArbol(arbol: ArbolConCpp): readonly string[] {
  return NOMBRES_LINEA[arbol === 'arbol-b' ? 'b' : arbol];
}

/**
 * Las líneas del archivo del árbol para cada nombre que usa su motor. Lanza (y
 * detiene el build) si un nombre del motor no tiene búsqueda, si una cabecera no
 * aparece exactamente una vez o si el código no aparece exactamente una vez en su
 * método. `texto` sirve a los tests para probar un archivo cambiado.
 */
export function lineasDeArbol(
  arbol: ArbolConCpp,
  texto: string = leerArchivo(RUTA_ARBOL[arbol], ARCHIVO_ARBOL[arbol]),
): LineaOrdenamiento[] {
  return lineasPorMetodo(ARCHIVO_ARBOL[arbol], texto, nombresDeArbol(arbol), CODIGO[arbol]);
}

/**
 * Para cada nombre, la línea de `texto` que su búsqueda encuentra exactamente
 * una vez dentro de su método. Lanza si un nombre no tiene búsqueda, si una
 * cabecera no aparece exactamente una vez o si el código no aparece exactamente
 * una vez en su método. La usan también las líneas de los grafos (lineas-grafos.ts).
 */
export function lineasPorMetodo(
  archivo: string,
  texto: string,
  nombres: readonly string[],
  busquedas: Readonly<Record<string, Busqueda>>,
): LineaOrdenamiento[] {
  const lineas = texto.replace(/\r\n?/g, '\n').split('\n');
  const conCorchetes = aCorchetes(lineas.join('\n')).split('\n');
  const codigos = lineas.map(codigoSinComentario);
  const error = (detalle: string) => new Error(`${archivo}: ${detalle}`);

  /** Índices (desde 0) de las líneas del cuerpo del método, sin la cabecera. */
  const cuerpo = (metodo: string): number[] => {
    const inicios = lineas.map((l, n) => (l.trimEnd() === metodo ? n : -1)).filter((n) => n !== -1);
    const [inicio] = inicios;
    if (inicio === undefined || inicios.length !== 1) {
      throw error(`la cabecera «${metodo}» aparece ${String(inicios.length)} veces y debe ser 1.`);
    }
    const fin = lineas.findIndex((l, n) => n > inicio && l.trimEnd() === '}');
    if (fin === -1) throw error(`el método «${metodo}» no se cierra.`);
    return Array.from({ length: fin - inicio - 1 }, (_, k) => inicio + 1 + k);
  };

  return nombres.map((nombre) => {
    const busqueda = busquedas[nombre];
    if (busqueda === undefined) throw error(`el motor usa «${nombre}» y no tiene línea.`);
    const { metodo, codigo, tras } = busqueda;
    const halladas = cuerpo(metodo).filter(
      (n) => codigos[n] === codigo && (tras === undefined || codigos[n - 1] === tras),
    );
    const [elegida] = halladas;
    if (elegida === undefined || halladas.length !== 1) {
      throw error(
        `«${nombre}» busca «${codigo}» una sola vez en «${metodo}» y aparece ${String(halladas.length)}.`,
      );
    }
    return {
      nombre,
      numero: elegida + 1,
      punteros: codigos[elegida] ?? '',
      corchetes: codigoSinComentario(conCorchetes[elegida] ?? ''),
    };
  });
}
