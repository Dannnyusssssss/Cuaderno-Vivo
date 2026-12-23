// Motor del cambio de monedas (3.1; DESIGN.md §5, «Árbol de llamadas: cambio de
// monedas»): c(m) es la menor cantidad de monedas que pagan m.
//
// Primero, los métodos sobre un conjunto cualquiera (voraz, tabla de programación
// dinámica y las cuentas de llamadas de cada forma de buscar). Después, el árbol
// de llamadas de dos conjuntos fijos en sus tres formas: todas (búsqueda
// exhaustiva), con tabla (memoización) y con poda (backtracking), con sus pasos,
// sus mensajes y la geometría del dibujo en las dos orientaciones.
//
// Lógica pura: sin DOM, sin azar, sin reloj y sin módulos de Node. Todo conjunto
// trae la moneda de 1, así que todo monto se puede pagar. La entrada se valida
// aquí (lista blanca y topes): fuera de ellos lanza ErrorCambio antes de generar
// nada. El build y la isla usan las mismas funciones.

import {
  recorridoEn,
  type EstadoLlamada,
  type Evento,
  type Orientacion,
} from './arbol-llamadas.ts';
import { comprobarEntero, comprobarLista, en, plural } from './lista-numeros.ts';

export class ErrorCambio extends Error {
  constructor(mensaje: string) {
    super(mensaje);
    this.name = 'ErrorCambio';
  }
}

const error = (mensaje: string) => new ErrorCambio(`Cambio de monedas: ${mensaje}`);

/** Topes de los métodos; `montoConteo`, el de contar llamadas (crecen de forma exponencial). */
export const TOPES_CAMBIO = { monedas: 4, valor: 99, monto: 99, montoConteo: 30 } as const;

/** Una copia del conjunto: de menor a mayor, sin repetir y con la moneda de 1. */
function comprobarMonedas(entrada: unknown): number[] {
  const monedas = comprobarLista(
    entrada,
    { min: 1, max: TOPES_CAMBIO.valor, minCantidad: 1, maxCantidad: TOPES_CAMBIO.monedas },
    error,
  );
  if (monedas[0] !== 1) throw error('la primera moneda es la de 1.');
  if (monedas.some((c, i) => i > 0 && c <= en(monedas, i - 1))) {
    throw error('las monedas van de menor a mayor, sin repetir.');
  }
  return monedas;
}

// ---------------------------------------------------------------------------
// Los métodos

/** Voraz: las monedas que toma, en orden (siempre la mayor que cabe). */
export function vorazDeCambio(monedas: unknown, monto: unknown): number[] {
  const conjunto = comprobarMonedas(monedas);
  let queda = comprobarEntero(monto, 0, TOPES_CAMBIO.monto, error);
  const tomadas: number[] = [];
  for (const moneda of [...conjunto].reverse()) {
    while (moneda <= queda) {
      queda -= moneda;
      tomadas.push(moneda);
    }
  }
  return tomadas;
}

/** Programación dinámica: c(0)…c(m), de abajo arriba. */
export function tablaDeCambio(monedas: unknown, monto: unknown): number[] {
  const conjunto = comprobarMonedas(monedas);
  const m = comprobarEntero(monto, 0, TOPES_CAMBIO.monto, error);
  const dp = [0];
  for (let j = 1; j <= m; j++) {
    dp.push(1 + Math.min(...conjunto.filter((c) => c <= j).map((c) => en(dp, j - c))));
  }
  return dp;
}

/** Un pago con c(m) monedas, de mayor a menor, leído de la tabla. */
export function pagoMinimo(monedas: unknown, monto: unknown): number[] {
  const conjunto = comprobarMonedas(monedas).reverse();
  const dp = tablaDeCambio(monedas, monto);
  const pago: number[] = [];
  for (let queda = dp.length - 1; queda > 0;) {
    const resto = queda;
    const moneda = conjunto.find((c) => c <= resto && en(dp, resto - c) + 1 === en(dp, resto));
    if (moneda === undefined) throw error('la tabla no cuadra.');
    pago.push(moneda);
    queda -= moneda;
  }
  return pago.sort((a, b) => b - a);
}

/** Cuántas llamadas hace cada forma de buscar c(m). */
export interface CuentasCambio {
  /** Búsqueda exhaustiva: L(m) = 1 + Σ L(m − c), con L(0) = 1. */
  readonly todas: number;
  /** Memoización: cada monto se calcula una vez y prueba todas sus monedas. */
  readonly tabla: number;
  /** Backtracking, de la moneda mayor a la menor, sin repetir combinaciones. */
  readonly sinPoda: number;
  /** El mismo backtracking, dejando lo que no puede mejorar. */
  readonly poda: number;
}

/**
 * Las cuentas para la teoría, sin generar el árbol. El tope de `montoConteo` va
 * antes de contar: con 30, la exhaustiva ya hace 2 550 408 llamadas.
 */
export function cuentasDeCambio(monedas: unknown, monto: unknown): CuentasCambio {
  const conjunto = comprobarMonedas(monedas);
  const m = comprobarEntero(monto, 0, TOPES_CAMBIO.montoConteo, error);
  const exhaustiva = [1];
  let tabla = 1;
  for (let j = 1; j <= m; j++) {
    const caben = conjunto.filter((c) => c <= j);
    exhaustiva.push(caben.reduce((suma, c) => suma + en(exhaustiva, j - c), 1));
    tabla += caben.length;
  }
  return {
    todas: en(exhaustiva, m),
    tabla,
    sinPoda: contarVueltaAtras(conjunto, m, false),
    poda: contarVueltaAtras(conjunto, m, true),
  };
}

function contarVueltaAtras(conjunto: readonly number[], monto: number, podar: boolean): number {
  const monedas = [...conjunto].reverse();
  let llamadas = 0;
  let mejor = Number.POSITIVE_INFINITY;
  const probar = (m: number, usadas: number, desde: number): void => {
    llamadas++;
    if (m === 0) {
      mejor = Math.min(mejor, usadas);
      return;
    }
    if (podar && usadas + 1 >= mejor) return;
    monedas.forEach((moneda, i) => {
      if (i >= desde && moneda <= m) probar(m - moneda, usadas + 1, i);
    });
  };
  probar(monto, 0, 0);
  return llamadas;
}

// ---------------------------------------------------------------------------
// El árbol de llamadas

export type FormaCambio = 'todas' | 'tabla' | 'poda';

export const FORMAS_CAMBIO: Readonly<Record<FormaCambio, string>> = {
  todas: 'Todas',
  tabla: 'Con tabla',
  poda: 'Con poda',
};

export const esFormaCambio = (x: unknown): x is FormaCambio =>
  typeof x === 'string' && Object.hasOwn(FORMAS_CAMBIO, x);

/** Conjuntos y su monto máximo: hasta 25 llamadas en «Todas» y 7 columnas. */
export const CONJUNTOS_CAMBIO = [
  { id: '1-3-4', monedas: [1, 3, 4], montoMax: 6 },
  { id: '1-2-5', monedas: [1, 2, 5], montoMax: 5 },
] as const;

export const TOPE_LLAMADAS_CAMBIO = 25;

export type ConjuntoCambio = (typeof CONJUNTOS_CAMBIO)[number];

export function conjuntoDeCambio(id: unknown): ConjuntoCambio | undefined {
  return CONJUNTOS_CAMBIO.find((c) => c.id === id);
}

export interface NodoCambio {
  readonly id: number;
  readonly m: number;
  /** Lo que vale c(m) (en «Con poda» la llamada no lo devuelve: no se dibuja). */
  readonly valor: number;
  /** Monedas usadas en este camino. */
  readonly usadas: number;
  readonly profundidad: number;
  readonly padre: number | null;
  readonly hijos: readonly number[];
  readonly vecesAntes: number;
  readonly clase: 'normal' | 'tabla' | 'podada' | 'solucion';
  /** La mejor solución conocida justo al entrar en esta llamada. */
  readonly mejor: number | null;
  /** La primera hoja de su rama y el centro de sus hijos (eje de las hojas). */
  readonly primera: number;
  readonly centro: number;
}

export interface ArbolCambio {
  readonly forma: FormaCambio;
  readonly conjunto: ConjuntoCambio;
  readonly monto: number;
  readonly nodos: readonly NodoCambio[];
  readonly eventos: readonly Evento[];
  readonly hojas: number;
  readonly profundidad: number;
}

type Mutable<T> = { -readonly [K in keyof T]: T[K] };
type NodoMutable = Omit<Mutable<NodoCambio>, 'hijos'> & { hijos: number[] };

/** Valida la forma, el conjunto y el monto contra la lista cerrada y genera el árbol. */
export function arbolDeCambio(forma: unknown, idConjunto: unknown, entrada: unknown): ArbolCambio {
  const conjunto = conjuntoDeCambio(idConjunto);
  if (conjunto === undefined || !esFormaCambio(forma)) {
    throw error('conjunto o forma fuera de la lista.');
  }
  const monto = comprobarEntero(entrada, 1, conjunto.montoMax, error);
  const nodos: NodoMutable[] = [];
  const eventos: Evento[] = [];
  const vistas = new Map<number, number>();
  const calculados = new Set<number>();
  const valores = tablaDeCambio(conjunto.monedas, monto);
  // Con poda, de mayor a menor: la primera solución es la del voraz.
  const monedas: readonly number[] =
    forma === 'poda' ? [...conjunto.monedas].reverse() : conjunto.monedas;
  let hojas = 0;
  let mejor: number | null = null;

  const llamar = (m: number, usadas: number, desde: number, padre: NodoMutable | null): void => {
    if (nodos.length >= TOPE_LLAMADAS_CAMBIO) {
      throw error(`más de ${String(TOPE_LLAMADAS_CAMBIO)} llamadas.`);
    }
    const veces = vistas.get(m) ?? 0;
    vistas.set(m, veces + 1);
    const nodo: NodoMutable = {
      id: nodos.length,
      m,
      valor: en(valores, m),
      usadas,
      profundidad: usadas,
      padre: padre?.id ?? null,
      hijos: [],
      vecesAntes: veces,
      clase: 'normal',
      mejor,
      primera: hojas,
      centro: 0,
    };
    nodos.push(nodo);
    padre?.hijos.push(nodo.id);
    eventos.push({ tipo: 'llamar', id: nodo.id });

    if (m === 0) {
      if (forma === 'poda') {
        nodo.clase = 'solucion';
        // Siempre mejora: si no pudiera, se habría podado la llamada de arriba.
        mejor = usadas;
      }
    } else if (forma === 'tabla' && calculados.has(m)) {
      nodo.clase = 'tabla';
    } else if (forma === 'poda' && mejor !== null && usadas + 1 >= mejor) {
      nodo.clase = 'podada';
    } else {
      monedas.forEach((moneda, i) => {
        if (i < desde || moneda > m) return;
        llamar(m - moneda, usadas + 1, forma === 'poda' ? i : 0, nodo);
      });
      calculados.add(m);
    }
    const primerHijo = nodos[nodo.hijos[0] ?? -1];
    const ultimoHijo = nodos[nodo.hijos.at(-1) ?? -1];
    nodo.centro =
      primerHijo === undefined || ultimoHijo === undefined
        ? hojas++
        : (primerHijo.centro + ultimoHijo.centro) / 2;
    eventos.push({ tipo: 'volver', id: nodo.id });
  };
  llamar(monto, 0, 0, null);
  return {
    forma,
    conjunto,
    monto,
    nodos,
    eventos,
    hojas,
    profundidad: Math.max(...nodos.map((n) => n.profundidad)),
  };
}

// ---------------------------------------------------------------------------
// Estado en un paso

export interface EstadoCambio {
  readonly paso: number;
  readonly total: number;
  readonly estados: readonly EstadoLlamada[];
  readonly cuenta: string;
  readonly mensaje: string;
  readonly pila: string;
}

const c = (m: number) => `c(${String(m)})`;

export function estadoDelCambio(arbol: ArbolCambio, pasoEntrada: number): EstadoCambio {
  const { paso, total, estados, entraron, enPila, ultimo } = recorridoEn(
    arbol.nodos.length,
    arbol.eventos,
    pasoEntrada,
  );
  const vistos = arbol.nodos.filter((n) => entraron.has(n.id));
  const soluciones = vistos.filter((n) => n.clase === 'solucion').map((n) => n.usadas);
  const extra = {
    todas: () => plural(vistos.filter((n) => n.vecesAntes > 0).length, 'repetida', 'repetidas'),
    tabla: () => `${String(vistos.filter((n) => n.clase === 'tabla').length)} de la tabla`,
    poda: () =>
      `${plural(vistos.filter((n) => n.clase === 'podada').length, 'podada', 'podadas')} · ${
        soluciones.length === 0
          ? 'mejor: ninguna todavía'
          : `mejor: ${plural(Math.min(...soluciones), 'moneda', 'monedas')}`
      }`,
  }[arbol.forma]();
  return {
    paso,
    total,
    estados,
    cuenta: `Paso ${String(paso)} de ${String(total)} · ${plural(vistos.length, 'llamada', 'llamadas')} de ${String(arbol.nodos.length)} · ${extra}`,
    mensaje: mensajeDe(arbol, ultimo),
    pila:
      enPila.length > 0
        ? enPila.map((id) => c(en(arbol.nodos, id).m)).join(' → ')
        : paso === 0
          ? 'nada todavía.'
          : 'nada: ya terminó.',
  };
}

function mensajeDe(arbol: ArbolCambio, ultimo: Evento | undefined): string {
  const nodo = arbol.nodos[ultimo?.id ?? -1];
  if (ultimo === undefined || nodo === undefined) {
    return `Al empezar no hay ninguna llamada. Pulsa «Siguiente» para llamar a ${c(arbol.monto)}.`;
  }
  const yo = c(nodo.m);
  const padre = nodo.padre === null ? undefined : arbol.nodos[nodo.padre];
  const poda = arbol.forma === 'poda';
  if (ultimo.tipo === 'volver') {
    if (padre === undefined) {
      return `${yo} termina: lo mínimo ${nodo.valor === 1 ? 'es' : 'son'} ${plural(nodo.valor, 'moneda', 'monedas')}. Hicieron falta ${String(arbol.nodos.length)} llamadas.`;
    }
    if (poda) {
      const moneda = String(padre.m - nodo.m);
      return `${yo} vuelve a ${c(padre.m)}: se quita la moneda de ${moneda} y ${
        padre.hijos.at(-1) === nodo.id ? 'ya no queda otra por probar' : 'se prueba la siguiente'
      }.`;
    }
    return `${yo} vuelve con ${String(nodo.valor)} a ${c(padre.m)}: con la moneda de ${String(padre.m - nodo.m)} ${nodo.valor === 0 ? 'sería' : 'serían'} ${String(nodo.valor)} + 1 = ${String(nodo.valor + 1)}.`;
  }
  if (nodo.clase === 'tabla') {
    return `Se llama a ${yo}: ya está en la tabla, vale ${String(nodo.valor)}. No se vuelve a calcular.`;
  }
  if (nodo.clase === 'podada') {
    return `Se llama a ${yo} con u = ${String(nodo.usadas)}: falta al menos una moneda más y ya hay una solución con ${String(nodo.mejor ?? 0)}. No puede mejorarla: se poda.`;
  }
  if (nodo.clase === 'solucion') {
    const antes = nodo.mejor;
    return `Solución completa: no falta nada por pagar y ${nodo.usadas === 1 ? 'se usó' : 'se usaron'} ${plural(nodo.usadas, 'moneda', 'monedas')}. ${
      antes === null
        ? 'Es la primera, así que es la mejor hasta ahora.'
        : `Mejora la anterior, de ${String(antes)}.`
    }`;
  }
  const repetida =
    arbol.forma === 'todas' && nodo.vecesAntes > 0
      ? ` Ojo: ${yo} ya se había calculado; se repite el trabajo.`
      : '';
  if (nodo.m === 0) {
    return `Se llama a ${yo}: es el caso base, no falta nada por pagar. Devuelve 0.${repetida}`;
  }
  const siguiente = arbol.nodos[nodo.hijos[0] ?? -1];
  const primero =
    siguiente === undefined ? '' : ` Primero prueba la moneda de ${String(nodo.m - siguiente.m)}.`;
  return `Se llama a ${yo}${poda ? ` con u = ${String(nodo.usadas)}` : ''}: ${nodo.m === 1 ? 'falta' : 'faltan'} ${String(nodo.m)} por pagar.${primero}${repetida}`;
}

export function descripcionDelCambio(arbol: ArbolCambio, estado: EstadoCambio): string {
  return `Árbol de llamadas de ${c(arbol.monto)} con monedas de ${arbol.conjunto.monedas.join(', ')}, ${FORMAS_CAMBIO[arbol.forma].toLowerCase()}. ${estado.cuenta}.`;
}

// ---------------------------------------------------------------------------
// Pintura: la misma lista de elementos para el build y para el navegador

export const MEDIDAS_CAMBIO = {
  vertical: { ancho: 56, alto: 54, hoja: 60, nivel: 76, lineas: [16, 32, 47] },
  lateral: { ancho: 32, alto: 44, hoja: 50, nivel: 36, lineas: [14, 26, 39] },
  /** De lado y en «Todas» no hay tercera línea: el nodo es más bajo. */
  lateralBajo: { alto: 32, hoja: 38 },
  /** De lado, «tabla» y «poda» van en un nodo más ancho: nunca tienen nada a su derecha. */
  anchoRotulo: 40,
  margen: 2,
} as const;

export interface Pieza {
  readonly etiqueta: 'g' | 'rect' | 'text' | 'path';
  readonly atributos: Readonly<Record<string, string | number>>;
  readonly texto?: string;
  readonly hijos?: readonly Pieza[];
}

export interface Pintura {
  readonly ancho: number;
  readonly alto: number;
  readonly piezas: readonly Pieza[];
}

/** Las líneas escritas en un nodo que ya se llamó. */
export function lineasDelNodo(
  arbol: ArbolCambio,
  nodo: NodoCambio,
  estado: EstadoLlamada,
  o: Orientacion,
): string[] {
  const devuelto = estado === 'hecha' || estado === 'vuelve';
  const lineas = [c(nodo.m)];
  if (arbol.forma === 'poda') lineas.push(`u=${String(nodo.usadas)}`);
  else lineas.push(devuelto || nodo.clase === 'tabla' ? `= ${String(nodo.valor)}` : '…');
  if (nodo.clase === 'tabla') lineas.push('tabla');
  else if (nodo.clase === 'podada') lineas.push('poda');
  else if (nodo.clase === 'solucion') lineas.push('✓');
  else if (arbol.forma === 'todas' && nodo.vecesAntes > 0 && o === 'vertical') {
    lineas.push(`${String(nodo.vecesAntes + 1)}.ª vez`);
  }
  return lineas;
}

export function pinturaDelCambio(
  arbol: ArbolCambio,
  estado: EstadoCambio,
  orientacion: Orientacion,
): Pintura {
  const vertical = orientacion === 'vertical';
  const m = vertical
    ? MEDIDAS_CAMBIO.vertical
    : {
        ...MEDIDAS_CAMBIO.lateral,
        ...(arbol.forma === 'todas' ? MEDIDAS_CAMBIO.lateralBajo : {}),
      };
  // De lado, el padre va en la fila de su primer hijo y las demás ramas, en codo:
  // con 4 px entre columnas, unas ramas rectas no se distinguirían.
  const caja = (n: NodoCambio) => {
    const eje = (vertical ? n.centro : n.primera) * m.hoja;
    const nivel = n.profundidad * m.nivel;
    return {
      x: MEDIDAS_CAMBIO.margen + (vertical ? eje : nivel),
      y: MEDIDAS_CAMBIO.margen + (vertical ? nivel : eje),
      width:
        !vertical && (n.clase === 'tabla' || n.clase === 'podada')
          ? MEDIDAS_CAMBIO.anchoRotulo
          : m.ancho,
      height: m.alto,
    };
  };
  const ramas: Pieza[] = [];
  const cajas: Pieza[] = [];
  for (const n of arbol.nodos) {
    const e = estado.estados[n.id];
    if (e === undefined) continue;
    const r = caja(n);
    if (e === 'pendiente') {
      cajas.push({ etiqueta: 'rect', atributos: { class: 'arbol__hueco', ...r, rx: 8 } });
      continue;
    }
    const padre = n.padre === null ? undefined : arbol.nodos[n.padre];
    if (padre !== undefined) {
      const p = caja(padre);
      const medio = r.y + r.height / 2;
      const d = vertical
        ? `M${String(p.x + p.width / 2)} ${String(p.y + p.height)}L${String(r.x + r.width / 2)} ${String(r.y)}`
        : r.y !== p.y
          ? `M${String(p.x + p.width / 2)} ${String(p.y + p.height)}V${String(medio)}H${String(r.x)}`
          : `M${String(p.x + p.width)} ${String(p.y + p.height / 2)}L${String(r.x)} ${String(medio)}`;
      ramas.push({
        etiqueta: 'path',
        atributos: {
          class: 'arbol__rama',
          d,
          'data-hijo': n.id,
          ...(n.clase === 'podada' ? { 'data-podada': '' } : {}),
        },
      });
    }
    const repetida = n.clase === 'tabla' || (arbol.forma === 'todas' && n.vecesAntes > 0);
    const clases = ['arbol__llamada', 'arbol__valor', 'arbol__vez'];
    cajas.push({
      etiqueta: 'g',
      atributos: {
        class: 'arbol__nodo',
        'data-nodo': n.id,
        'data-estado': e,
        'data-clase': n.clase,
        ...(repetida ? { 'data-repetida': '' } : {}),
      },
      hijos: [
        { etiqueta: 'rect', atributos: { ...r, rx: 8 } },
        ...lineasDelNodo(arbol, n, e, orientacion).map((texto, i): Pieza => ({
          etiqueta: 'text',
          atributos: {
            class: clases[i] ?? '',
            x: r.x + r.width / 2,
            y: r.y + (m.lineas[i] ?? 0),
          },
          texto,
        })),
      ],
    });
  }
  const largoHojas = (arbol.hojas - 1) * m.hoja + (vertical ? m.ancho : m.alto);
  const derecha = Math.max(...arbol.nodos.map((n) => caja(n).x + caja(n).width));
  const largoNiveles = arbol.profundidad * m.nivel + m.alto;
  return {
    ancho: vertical ? largoHojas + MEDIDAS_CAMBIO.margen * 2 : derecha + MEDIDAS_CAMBIO.margen,
    alto: (vertical ? largoNiveles : largoHojas) + MEDIDAS_CAMBIO.margen * 2,
    // Primero las ramas: los nodos quedan encima.
    piezas: [...ramas, ...cajas],
  };
}
