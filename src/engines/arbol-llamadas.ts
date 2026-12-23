// Motor del árbol de llamadas de Fibonacci (DOMAIN.md §3, 1.2; DESIGN.md §5,
// «Árbol de llamadas»): todas las llamadas de fib(n) recursivo, en el orden en
// que ocurren, con las repetidas marcadas (las que calculan un n que ya se había
// calculado, también los casos base), los pasos (cada llamada entra y, tras sus
// hijos, vuelve) y la geometría del dibujo en las dos orientaciones. El recorrido
// por pasos (`recorridoEn`) lo comparte el árbol del cambio de monedas.
//
// Lógica pura: sin DOM, sin azar, sin reloj. La entrada se valida aquí (lista
// blanca de enteros y tope): fuera de 1..6 lanza ErrorArbol antes de generar
// nada, así nada crece sin tope. El build y la isla usan las mismas funciones.

export class ErrorArbol extends Error {
  constructor(mensaje: string) {
    super(mensaje);
    this.name = 'ErrorArbol';
  }
}

/** Topes (decisión del usuario, Hito 4): fib(6) son 25 llamadas y 50 pasos. */
export const TOPES_ARBOL = { nMin: 1, nMax: 6, pasos: 200 } as const;

export interface Llamada {
  readonly id: number;
  readonly n: number;
  readonly valor: number;
  readonly profundidad: number;
  readonly padre: number | null;
  readonly hijos: readonly number[];
  /** Cuántas veces se había llamado ya a fib(n) antes (0: la primera; más: repetida). */
  readonly vecesAntes: number;
  /** Posición en el eje de las hojas: la hoja por su índice; el padre, al medio de sus hijos. */
  readonly eje: number;
}

export interface Evento {
  readonly tipo: 'llamar' | 'volver';
  readonly id: number;
}

export interface Arbol {
  readonly n: number;
  readonly llamadas: readonly Llamada[];
  readonly eventos: readonly Evento[];
  readonly hojas: number;
  readonly profundidad: number;
}

/** Valida n (entero de 1 a 6) y genera el árbol entero. */
export function arbolDeFibonacci(entrada: unknown): Arbol {
  if (
    typeof entrada !== 'number' ||
    !Number.isSafeInteger(entrada) ||
    entrada < TOPES_ARBOL.nMin ||
    entrada > TOPES_ARBOL.nMax
  ) {
    throw new ErrorArbol(
      `n va de ${String(TOPES_ARBOL.nMin)} a ${String(TOPES_ARBOL.nMax)}: más llamadas no caben.`,
    );
  }
  const n = entrada;
  const llamadas: {
    id: number;
    n: number;
    valor: number;
    profundidad: number;
    padre: number | null;
    hijos: number[];
    vecesAntes: number;
    eje: number;
  }[] = [];
  const eventos: Evento[] = [];
  const vistas = new Map<number, number>();
  let hojas = 0;
  const llamar = (k: number, profundidad: number, padre: number | null) => {
    const veces = vistas.get(k) ?? 0;
    vistas.set(k, veces + 1);
    const llamada = {
      id: llamadas.length,
      n: k,
      valor: k,
      profundidad,
      padre,
      hijos: [] as number[],
      vecesAntes: veces,
      eje: 0,
    };
    llamadas.push(llamada);
    eventos.push({ tipo: 'llamar', id: llamada.id });
    if (k <= 1) {
      llamada.eje = hojas++;
    } else {
      const a = llamar(k - 1, profundidad + 1, llamada.id);
      const b = llamar(k - 2, profundidad + 1, llamada.id);
      llamada.hijos.push(a.id, b.id);
      llamada.valor = a.valor + b.valor;
      llamada.eje = (a.eje + b.eje) / 2;
    }
    eventos.push({ tipo: 'volver', id: llamada.id });
    return llamada;
  };
  llamar(n, 0, null);
  if (eventos.length > TOPES_ARBOL.pasos) throw new ErrorArbol('Demasiados pasos.');
  return {
    n,
    llamadas,
    eventos,
    hojas,
    profundidad: Math.max(...llamadas.map((l) => l.profundidad)),
  };
}

export type EstadoLlamada = 'pendiente' | 'en-pila' | 'activa' | 'vuelve' | 'hecha';

export interface EstadoArbol {
  /** Pasos hechos (0: antes de la primera llamada). */
  readonly paso: number;
  readonly total: number;
  readonly estados: readonly EstadoLlamada[];
  /** Las llamadas que siguen en la pila, de la primera a la de arriba. */
  readonly enPila: readonly number[];
  readonly llamadasHechas: number;
  readonly repetidas: number;
  readonly mensaje: string;
}

/** Lo que sale solo de los eventos: sirve para cualquier árbol de llamadas. */
export interface Recorrido {
  readonly paso: number;
  readonly total: number;
  readonly estados: readonly EstadoLlamada[];
  /** Las llamadas ya hechas, hayan vuelto o no. */
  readonly entraron: ReadonlySet<number>;
  /** Las que siguen en la pila, de la primera a la de arriba. */
  readonly enPila: readonly number[];
  readonly ultimo: Evento | undefined;
}

/**
 * El recorrido tras `paso` eventos (se recorta a 0..total) de un árbol de
 * `llamadas` llamadas, numeradas en el orden en que entran.
 */
export function recorridoEn(
  llamadas: number,
  eventos: readonly Evento[],
  pasoEntrada: number,
): Recorrido {
  const total = eventos.length;
  const paso = Number.isSafeInteger(pasoEntrada) ? Math.min(Math.max(pasoEntrada, 0), total) : 0;
  const hechos = eventos.slice(0, paso);
  const entraron = new Set(hechos.filter((e) => e.tipo === 'llamar').map((e) => e.id));
  const vueltas = new Set(hechos.filter((e) => e.tipo === 'volver').map((e) => e.id));
  const ultimo = hechos.at(-1);
  const estados = Array.from({ length: llamadas }, (_, id): EstadoLlamada => {
    if (!entraron.has(id)) return 'pendiente';
    if (ultimo?.id === id) return ultimo.tipo === 'llamar' ? 'activa' : 'vuelve';
    return vueltas.has(id) ? 'hecha' : 'en-pila';
  });
  // Los ids van en orden de entrada: el conjunto ya sale de abajo arriba.
  const enPila = [...entraron].filter((id) => !vueltas.has(id));
  return { paso, total, estados, entraron, enPila, ultimo };
}

/** El estado tras `paso` eventos (se recorta a 0..total). */
export function estadoDelArbol(arbol: Arbol, pasoEntrada: number): EstadoArbol {
  const { paso, total, estados, entraron, enPila, ultimo } = recorridoEn(
    arbol.llamadas.length,
    arbol.eventos,
    pasoEntrada,
  );
  return {
    paso,
    total,
    estados,
    enPila,
    llamadasHechas: entraron.size,
    repetidas: arbol.llamadas.filter((l) => entraron.has(l.id) && l.vecesAntes > 0).length,
    mensaje: mensajeDe(arbol, ultimo),
  };
}

function mensajeDe(arbol: Arbol, ultimo: Evento | undefined): string {
  if (ultimo === undefined) {
    return `Al empezar no hay ninguna llamada. Pulsa «Siguiente» para llamar a fib(${String(arbol.n)}).`;
  }
  const l = arbol.llamadas[ultimo.id];
  if (l === undefined) return '';
  const k = String(l.n);
  const repetida =
    l.vecesAntes > 0 ? ` Ojo: fib(${k}) ya se había calculado; se repite el trabajo.` : '';
  if (ultimo.tipo === 'volver') {
    const padre = l.padre === null ? undefined : arbol.llamadas[l.padre];
    return padre === undefined
      ? `fib(${k}) vuelve con ${String(l.valor)}: es el resultado. Hicieron falta ${String(arbol.llamadas.length)} llamadas.`
      : `fib(${k}) vuelve con ${String(l.valor)} a fib(${String(padre.n)}).`;
  }
  if (l.n <= 1) {
    return `Se llama a fib(${k}): es un caso base, devuelve ${k} sin llamar a nadie.${repetida}`;
  }
  return `Se llama a fib(${k}): todavía no sabe cuánto vale; primero llama a fib(${String(l.n - 1)}).${repetida}`;
}

// ---------------------------------------------------------------------------
// Geometría

export type Orientacion = 'vertical' | 'lateral';

export interface NodoDibujo {
  readonly id: number;
  readonly x: number;
  readonly y: number;
}

export interface RamaDibujo {
  /** La llamada hija: la rama se ve cuando se la llama. */
  readonly hijo: number;
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
}

export interface Dibujo {
  readonly orientacion: Orientacion;
  readonly ancho: number;
  readonly alto: number;
  readonly nodoAncho: number;
  readonly nodoAlto: number;
  readonly nodos: readonly NodoDibujo[];
  readonly ramas: readonly RamaDibujo[];
}

/**
 * Medidas (DESIGN.md §5): de arriba abajo, nodos de 56 × 54 (con «2.ª vez» dentro)
 * y fib(6) mide 780 px; de lado, nodos de 38 × 40 y fib(6) mide 252 px.
 */
export const MEDIDAS_ARBOL = {
  vertical: { nodoAncho: 56, nodoAlto: 54, pasoHoja: 60, pasoNivel: 76 },
  lateral: { nodoAncho: 38, nodoAlto: 40, pasoHoja: 46, pasoNivel: 42 },
  margen: 2,
} as const;

export function dibujoDelArbol(arbol: Arbol, orientacion: Orientacion): Dibujo {
  const m = MEDIDAS_ARBOL[orientacion];
  const { margen } = MEDIDAS_ARBOL;
  const vertical = orientacion === 'vertical';
  const nodos = arbol.llamadas.map((l) => {
    const e = l.eje * m.pasoHoja;
    const p = l.profundidad * m.pasoNivel;
    return { id: l.id, x: margen + (vertical ? e : p), y: margen + (vertical ? p : e) };
  });
  const ramas = arbol.llamadas.flatMap((padre) => {
    const a = nodos[padre.id];
    if (a === undefined) return [];
    return padre.hijos.flatMap((h) => {
      const b = nodos[h];
      if (b === undefined) return [];
      return [
        vertical
          ? {
              hijo: h,
              x1: a.x + m.nodoAncho / 2,
              y1: a.y + m.nodoAlto,
              x2: b.x + m.nodoAncho / 2,
              y2: b.y,
            }
          : {
              hijo: h,
              x1: a.x + m.nodoAncho,
              y1: a.y + m.nodoAlto / 2,
              x2: b.x,
              y2: b.y + m.nodoAlto / 2,
            },
      ];
    });
  });
  const largoHojas = (arbol.hojas - 1) * m.pasoHoja + (vertical ? m.nodoAncho : m.nodoAlto);
  const largoNiveles = arbol.profundidad * m.pasoNivel + (vertical ? m.nodoAlto : m.nodoAncho);
  return {
    orientacion,
    ancho: margen * 2 + (vertical ? largoHojas : largoNiveles),
    alto: margen * 2 + (vertical ? largoNiveles : largoHojas),
    nodoAncho: m.nodoAncho,
    nodoAlto: m.nodoAlto,
    nodos,
    ramas,
  };
}

/** «2.ª vez», «3.ª vez»… de una repetida; undefined si es la primera. */
export function textoVez(l: Llamada): string | undefined {
  return l.vecesAntes > 0 ? `${String(l.vecesAntes + 1)}.ª vez` : undefined;
}

/** Texto equivalente del árbol en un paso (para la descripción accesible). */
export function descripcionDelArbol(arbol: Arbol, estado: EstadoArbol): string {
  return `Árbol de llamadas de fib(${String(arbol.n)}): ${String(estado.llamadasHechas)} de ${String(arbol.llamadas.length)} llamadas hechas, ${String(estado.repetidas)} repetidas.`;
}
