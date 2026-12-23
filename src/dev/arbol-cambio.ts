// Maqueta del árbol de llamadas del cambio de monedas (Hito 11 A0; solo con
// `astro dev`). Lógica pura y provisional: c(m) es la menor cantidad de monedas
// que pagan m, buscada de tres formas (todas, con tabla y con poda). Aquí se
// decide cómo se ve; el motor definitivo vive en src/engines/.
//
// La entrada es una lista cerrada (conjunto y monto): fuera de ella lanza un
// error antes de generar nada.

export type Forma = 'todas' | 'tabla' | 'poda';
export type Orientacion = 'vertical' | 'lateral';

export const FORMAS: Readonly<Record<Forma, string>> = {
  todas: 'Todas',
  tabla: 'Con tabla',
  poda: 'Con poda',
};

/** Conjuntos y su monto máximo: 25 llamadas en «Todas» y 7 columnas. */
export const CONJUNTOS = [
  { id: '1-3-4', monedas: [1, 3, 4], montoMax: 6 },
  { id: '1-2-5', monedas: [1, 2, 5], montoMax: 5 },
] as const;

export const TOPE_LLAMADAS = 25;

export type Conjunto = (typeof CONJUNTOS)[number];

export function conjuntoDe(id: string): Conjunto | undefined {
  return CONJUNTOS.find((c) => c.id === id);
}

export interface Nodo {
  readonly id: number;
  readonly m: number;
  /** Lo que devuelve c(m) (en «Con poda» no se dibuja). */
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

export interface Evento {
  readonly tipo: 'llamar' | 'volver';
  readonly id: number;
}

export interface Arbol {
  readonly forma: Forma;
  readonly conjunto: Conjunto;
  readonly monto: number;
  readonly nodos: readonly Nodo[];
  readonly eventos: readonly Evento[];
  readonly hojas: number;
  readonly profundidad: number;
}

type Mutable<T> = { -readonly [K in keyof T]: T[K] };
type NodoMutable = Omit<Mutable<Nodo>, 'hijos'> & { hijos: number[] };

export function crearArbol(forma: Forma, idConjunto: string, monto: number): Arbol {
  const conjunto = conjuntoDe(idConjunto);
  if (conjunto === undefined || !Object.hasOwn(FORMAS, forma)) {
    throw new Error('Cambio de monedas: conjunto o forma fuera de la lista.');
  }
  if (!Number.isSafeInteger(monto) || monto < 1 || monto > conjunto.montoMax) {
    throw new Error(`Cambio de monedas: el monto va de 1 a ${String(conjunto.montoMax)}.`);
  }
  const nodos: NodoMutable[] = [];
  const eventos: Evento[] = [];
  const vistas = new Map<number, number>();
  const tabla = new Map<number, number>();
  // Con poda, de mayor a menor: la primera solución es la del voraz.
  const monedas: readonly number[] =
    forma === 'poda' ? [...conjunto.monedas].reverse() : conjunto.monedas;
  let hojas = 0;
  let mejor: number | null = null;

  const llamar = (m: number, usadas: number, desde: number, padre: NodoMutable | null) => {
    if (nodos.length >= TOPE_LLAMADAS) {
      throw new Error(`Cambio de monedas: más de ${String(TOPE_LLAMADAS)} llamadas.`);
    }
    const veces = vistas.get(m) ?? 0;
    vistas.set(m, veces + 1);
    const nodo: NodoMutable = {
      id: nodos.length,
      m,
      valor: 0,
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

    const guardado = tabla.get(m);
    if (m === 0) {
      if (forma === 'poda') {
        nodo.clase = 'solucion';
        mejor = mejor === null ? usadas : Math.min(mejor, usadas);
      }
    } else if (forma === 'tabla' && guardado !== undefined) {
      nodo.clase = 'tabla';
      nodo.valor = guardado;
    } else if (forma === 'poda' && mejor !== null && usadas + 1 >= mejor) {
      nodo.clase = 'podada';
    } else {
      let menor = Number.POSITIVE_INFINITY;
      monedas.forEach((moneda, i) => {
        if (i < desde || moneda > m) return;
        const hijo = llamar(m - moneda, usadas + 1, forma === 'poda' ? i : 0, nodo);
        menor = Math.min(menor, hijo.valor + 1);
      });
      nodo.valor = menor;
      if (forma === 'tabla') tabla.set(m, menor);
    }
    const primerHijo = nodos[nodo.hijos[0] ?? -1];
    const ultimoHijo = nodos[nodo.hijos.at(-1) ?? -1];
    nodo.centro =
      primerHijo === undefined || ultimoHijo === undefined
        ? hojas++
        : (primerHijo.centro + ultimoHijo.centro) / 2;
    eventos.push({ tipo: 'volver', id: nodo.id });
    return nodo;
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

/** c(0)…c(m) por programación dinámica (para la tabla de la cara estática). */
export function tablaDeCambio(monedas: readonly number[], monto: number): number[] {
  const dp = [0];
  for (let j = 1; j <= monto; j++) {
    dp.push(1 + Math.min(...monedas.filter((c) => c <= j).map((c) => dp[j - c] ?? 0)));
  }
  return dp;
}

// ---------------------------------------------------------------------------
// Estado en un paso

export type EstadoNodo = 'pendiente' | 'en-pila' | 'activa' | 'vuelve' | 'hecha';

export interface Estado {
  readonly paso: number;
  readonly total: number;
  readonly estados: readonly EstadoNodo[];
  readonly cuenta: string;
  readonly mensaje: string;
  readonly pila: string;
}

const c = (m: number) => `c(${String(m)})`;
const plural = (n: number, uno: string, varios: string) => `${String(n)} ${n === 1 ? uno : varios}`;

export function estadoEn(arbol: Arbol, pasoEntrada: number): Estado {
  const total = arbol.eventos.length;
  const paso = Math.min(Math.max(pasoEntrada, 0), total);
  const hechos = arbol.eventos.slice(0, paso);
  const entro = new Set(hechos.filter((e) => e.tipo === 'llamar').map((e) => e.id));
  const volvio = new Set(hechos.filter((e) => e.tipo === 'volver').map((e) => e.id));
  const ultimo = hechos.at(-1);
  const vistos = arbol.nodos.filter((n) => entro.has(n.id));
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
  const enPila = vistos.filter((n) => !volvio.has(n.id));
  return {
    paso,
    total,
    estados: arbol.nodos.map((n): EstadoNodo => {
      if (!entro.has(n.id)) return 'pendiente';
      if (ultimo?.id === n.id) return ultimo.tipo === 'llamar' ? 'activa' : 'vuelve';
      return volvio.has(n.id) ? 'hecha' : 'en-pila';
    }),
    cuenta: `Paso ${String(paso)} de ${String(total)} · ${plural(vistos.length, 'llamada', 'llamadas')} de ${String(arbol.nodos.length)} · ${extra}`,
    mensaje: mensajeDe(arbol, ultimo),
    pila:
      enPila.length > 0
        ? enPila.map((n) => c(n.m)).join(' → ')
        : paso === 0
          ? 'nada todavía.'
          : 'nada: ya terminó.',
  };
}

function mensajeDe(arbol: Arbol, ultimo: Evento | undefined): string {
  const nodo = arbol.nodos[ultimo?.id ?? -1];
  if (ultimo === undefined || nodo === undefined) {
    return `Al empezar no hay ninguna llamada. Pulsa «Siguiente» para llamar a ${c(arbol.monto)}.`;
  }
  const yo = c(nodo.m);
  const padre = nodo.padre === null ? undefined : arbol.nodos[nodo.padre];
  const poda = arbol.forma === 'poda';
  if (ultimo.tipo === 'volver') {
    if (padre === undefined) {
      const final = poda
        ? Math.min(...arbol.nodos.filter((n) => n.clase === 'solucion').map((n) => n.usadas))
        : nodo.valor;
      return `${yo} termina: lo mínimo son ${plural(final, 'moneda', 'monedas')}. Hicieron falta ${String(arbol.nodos.length)} llamadas.`;
    }
    if (poda) {
      const moneda = String(padre.m - nodo.m);
      return `${yo} vuelve a ${c(padre.m)}: se quita la moneda de ${moneda} y ${
        padre.hijos.at(-1) === nodo.id ? 'ya no queda otra por probar' : 'se prueba la siguiente'
      }.`;
    }
    return `${yo} vuelve con ${String(nodo.valor)} a ${c(padre.m)}: con la moneda de ${String(padre.m - nodo.m)} serían ${String(nodo.valor)} + 1 = ${String(nodo.valor + 1)}.`;
  }
  if (nodo.clase === 'tabla') {
    return `Se llama a ${yo}: ya está en la tabla, vale ${String(nodo.valor)}. No se vuelve a calcular.`;
  }
  if (nodo.clase === 'podada') {
    return `Se llama a ${yo} con u = ${String(nodo.usadas)}: falta al menos una moneda más y ya hay una solución con ${String(nodo.mejor ?? 0)}. No puede mejorarla: se poda.`;
  }
  if (nodo.clase === 'solucion') {
    const antes = nodo.mejor;
    return `Solución completa: no falta nada por pagar y se usaron ${plural(nodo.usadas, 'moneda', 'monedas')}. ${
      antes === null
        ? 'Es la primera, así que es la mejor hasta ahora.'
        : `Mejora la anterior, de ${String(antes)}.`
    }`;
  }
  if (nodo.m === 0)
    return `Se llama a ${yo}: es el caso base, no falta nada por pagar. Devuelve 0.`;
  const repetida =
    arbol.forma === 'todas' && nodo.vecesAntes > 0
      ? ` Ojo: ${yo} ya se había calculado; se repite el trabajo.`
      : '';
  const siguiente = arbol.nodos[nodo.hijos[0] ?? -1];
  const primero =
    siguiente === undefined ? '' : ` Primero prueba la moneda de ${String(nodo.m - siguiente.m)}.`;
  return `Se llama a ${yo}${poda ? ` con u = ${String(nodo.usadas)}` : ''}: ${nodo.m === 1 ? 'falta' : 'faltan'} ${String(nodo.m)} por pagar.${primero}${repetida}`;
}

export function descripcionDe(arbol: Arbol, estado: Estado): string {
  return `Árbol de llamadas de ${c(arbol.monto)} con monedas de ${arbol.conjunto.monedas.join(', ')}, ${FORMAS[arbol.forma].toLowerCase()}. ${estado.cuenta}.`;
}

// ---------------------------------------------------------------------------
// Pintura: la misma lista de elementos para el build y para el navegador

export const MEDIDAS = {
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
export function lineasDe(arbol: Arbol, nodo: Nodo, estado: EstadoNodo, o: Orientacion): string[] {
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

export function pintar(arbol: Arbol, estado: Estado, orientacion: Orientacion): Pintura {
  const vertical = orientacion === 'vertical';
  const m = vertical
    ? MEDIDAS.vertical
    : {
        ...MEDIDAS.lateral,
        ...(arbol.forma === 'todas' ? MEDIDAS.lateralBajo : {}),
      };
  // De lado, el padre va en la fila de su primer hijo y las demás ramas, en codo:
  // con 4 px entre columnas, unas ramas rectas no se distinguirían.
  const caja = (n: Nodo) => {
    const eje = (vertical ? n.centro : n.primera) * m.hoja;
    const nivel = n.profundidad * m.nivel;
    return {
      x: MEDIDAS.margen + (vertical ? eje : nivel),
      y: MEDIDAS.margen + (vertical ? nivel : eje),
      width:
        !vertical && (n.clase === 'tabla' || n.clase === 'podada') ? MEDIDAS.anchoRotulo : m.ancho,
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
        ...lineasDe(arbol, n, e, orientacion).map((texto, i): Pieza => ({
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
    ancho: vertical ? largoHojas + MEDIDAS.margen * 2 : derecha + MEDIDAS.margen,
    alto: (vertical ? largoNiveles : largoHojas) + MEDIDAS.margen * 2,
    // Primero las ramas: los nodos quedan encima.
    piezas: [...ramas, ...cajas],
  };
}
