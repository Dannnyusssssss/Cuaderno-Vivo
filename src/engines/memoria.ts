// Motor de memoria (DOMAIN.md §6): convierte un escenario (una lista de
// operaciones, cada una ligada a una línea de código) en la lista completa de
// pasos. Cada paso trae el estado entero que se dibuja: la pila con sus marcos
// y variables, el heap con sus bloques, la línea activa, el mensaje en lenguaje
// claro, qué cambió y los avisos (liberado, colgante, fuga, doble liberación…).
//
// Lógica pura: sin DOM, sin azar, sin reloj. Las direcciones son de ejemplo y
// deterministas. Un escenario mal formado (nombres desconocidos, demasiadas
// operaciones, valores fuera de rango) lanza ErrorEscenario antes de generar nada:
// el motor nunca se cuelga ni crece sin tope.

// ---------------------------------------------------------------------------
// Tipos públicos

/** Un valor guardado: un entero o un puntero (dirección o NULL). */
export type Valor =
  | { readonly tipo: 'entero'; readonly n: number }
  | {
      readonly tipo: 'puntero';
      readonly dir: number | null;
      /** Si apunta a una variable de la pila: su número de serie (el hueco puede reutilizarse). */
      readonly local?: number;
    };

export interface Variable {
  /** Id estable para los resaltados: «main.primero». */
  readonly id: string;
  readonly nombre: string;
  /** Tipo en C++ tal como se escribe: «int», «Nodo*». */
  readonly tipo: string;
  /** Dirección de ejemplo de la variable en la pila. */
  readonly dir: number;
  readonly valor: Valor;
}

export interface Marco {
  readonly funcion: string;
  readonly variables: readonly Variable[];
}

export interface Campo {
  readonly id: string;
  readonly nombre: string;
  readonly valor: Valor;
}

export interface Bloque {
  /** Id estable: «bloque:0x120». */
  readonly id: string;
  readonly dir: number;
  /** «Nodo» o «int[5]». */
  readonly tipo: string;
  readonly arreglo: boolean;
  readonly campos: readonly Campo[];
  readonly liberado: boolean;
}

export type TipoAviso = 'colgante' | 'fuga' | 'doble-liberacion' | 'liberacion-incorrecta';

export interface Aviso {
  readonly tipo: TipoAviso;
  /** Id de la variable, campo o bloque afectado. */
  readonly objetivo: string;
  readonly texto: string;
}

export interface Paso {
  /** Línea de código activa (1 = la primera del código que se muestra). */
  readonly linea: number;
  readonly mensaje: string;
  readonly pila: readonly Marco[];
  readonly heap: readonly Bloque[];
  /** Ids de lo que cambió en este paso (variables, campos, bloques). */
  readonly cambios: readonly string[];
  readonly avisos: readonly Aviso[];
}

/** Valor de una variable o campo que el escenario escribe. */
export type Fuente =
  | { readonly entero: number }
  | { readonly nulo: true }
  | { readonly variable: string }
  /** `&x`: la dirección de una variable int de la pila. */
  | { readonly direccionDe: string }
  | { readonly campo: string; readonly de: string };

export type Operacion =
  /** Mensaje sin cambios (una condición, una llamada que no toca la memoria). */
  | { readonly op: 'nota'; readonly linea: number; readonly mensaje: string }
  /** `int a = 5;` o `Nodo* aux = primero;` (declara en el marco actual). */
  | {
      readonly op: 'declarar';
      readonly linea: number;
      readonly nombre: string;
      readonly tipo: string;
      readonly valor: Fuente;
    }
  /** `a = 7;`, `aux = siguiente;`, `p = NULL;` */
  | {
      readonly op: 'asignar';
      readonly linea: number;
      readonly nombre: string;
      readonly valor: Fuente;
    }
  /** `Nodo* p = new Nodo(5);` (declara el puntero) o `p = new Nodo(5);` (si ya existe). */
  | {
      readonly op: 'nuevo';
      readonly linea: number;
      readonly nombre: string;
      readonly tipo: string;
      readonly campos: readonly { readonly nombre: string; readonly valor: Fuente }[];
    }
  /** `int* v = new int[3];` con sus valores iniciales. */
  | {
      readonly op: 'nuevoArreglo';
      readonly linea: number;
      readonly nombre: string;
      readonly valores: readonly number[];
    }
  /** `p->sig = q;` o `p->setSig(q);` (escribe un campo del bloque al que apunta p). */
  | {
      readonly op: 'campo';
      readonly linea: number;
      readonly puntero: string;
      readonly campo: string;
      readonly valor: Fuente;
    }
  /** `int* p = &a;` */
  | {
      readonly op: 'direccion';
      readonly linea: number;
      readonly nombre: string;
      readonly de: string;
    }
  /** `*p = 7;` o `*(v + i) = 7;` (escribe a través de un puntero a entero). */
  | {
      readonly op: 'escribir';
      readonly linea: number;
      readonly puntero: string;
      readonly indice?: number;
      readonly valor: number;
    }
  /** `delete p;` o `delete[] v;` */
  | {
      readonly op: 'liberar';
      readonly linea: number;
      readonly puntero: string;
      readonly arreglo: boolean;
    }
  /** Entra en una función: marco nuevo con sus parámetros. */
  | {
      readonly op: 'llamar';
      readonly linea: number;
      readonly funcion: string;
      readonly parametros: readonly {
        readonly nombre: string;
        readonly tipo: string;
        readonly valor: Fuente;
      }[];
    }
  /** Sale de la función actual: su marco desaparece. */
  | { readonly op: 'volver'; readonly linea: number }
  /** Termina el ámbito de una variable local (el `}` de un bloque): deja de existir. */
  | { readonly op: 'fuera'; readonly linea: number; readonly nombre: string };

export interface Escenario {
  /** Cuántas líneas tiene el código que se muestra (para validar `linea`). */
  readonly lineas: number;
  /** Función del primer marco: «main». */
  readonly funcion: string;
  readonly operaciones: readonly Operacion[];
}

export class ErrorEscenario extends Error {
  constructor(mensaje: string) {
    super(mensaje);
    this.name = 'ErrorEscenario';
  }
}

// ---------------------------------------------------------------------------
// Topes (entradas hostiles)

export const TOPES = {
  operaciones: 200,
  marcos: 16,
  variablesPorMarco: 16,
  bloques: 32,
  campos: 6,
  elementosArreglo: 12,
  lineas: 400,
  mensaje: 300,
  valorAbsoluto: 999_999,
} as const;

const NOMBRE = /^[a-z][A-Za-z0-9_]{0,15}$/;
const TIPO_BLOQUE = /^[A-Z][A-Za-z0-9]{0,15}$/;
const TIPO_VARIABLE = /^(?:int|[A-Z][A-Za-z0-9]{0,15}\*|int\*)$/;

/** Direcciones de ejemplo: heap desde 0x100 de 0x20 en 0x20; pila desde 0x7ff0 hacia abajo (nunca se cruzan). */
export const DIRECCIONES = {
  heapInicio: 0x100,
  heapPaso: 0x20,
  pilaInicio: 0x7ff0,
  pilaPaso: 0x8,
  bytesEntero: 4,
} as const;

/** «0x120». NULL se escribe aparte. */
export function hex(dir: number): string {
  return `0x${dir.toString(16)}`;
}

// ---------------------------------------------------------------------------
// Estado mutable interno (se copia entero en cada paso)

interface VarMut {
  /** Número de serie único (una variable nueva en un hueco reutilizado es otra variable). */
  serie: number;
  id: string;
  nombre: string;
  tipo: string;
  dir: number;
  valor: Valor;
}
interface MarcoMut {
  funcion: string;
  variables: VarMut[];
  /** Primera dirección de pila libre al entrar: se restaura al volver. */
  base: number;
}
interface BloqueMut {
  id: string;
  dir: number;
  tipo: string;
  arreglo: boolean;
  campos: { id: string; nombre: string; valor: Valor }[];
  liberado: boolean;
}

/** ¿Es una lista? (sin estrechar el tipo declarado: el escenario puede venir manipulado). */
function esLista(x: unknown): boolean {
  return Array.isArray(x);
}

function falla(mensaje: string): never {
  throw new ErrorEscenario(mensaje);
}

function comprobarNombre(nombre: unknown, donde: string): string {
  if (typeof nombre !== 'string' || !NOMBRE.test(nombre)) falla(`${donde}: nombre no válido.`);
  return nombre;
}

function comprobarEntero(n: unknown, donde: string): number {
  if (typeof n !== 'number' || !Number.isSafeInteger(n) || Math.abs(n) > TOPES.valorAbsoluto) {
    falla(`${donde}: entero fuera de rango.`);
  }
  return n;
}

/** Valida la forma de un escenario (cantidades, nombres, tipos, líneas) sin ejecutarlo. */
export function validarEscenario(escenario: unknown): Escenario {
  if (typeof escenario !== 'object' || escenario === null) falla('El escenario no es un objeto.');
  const e = escenario as Partial<Escenario>;
  if (!Number.isSafeInteger(e.lineas) || (e.lineas ?? 0) < 1 || (e.lineas ?? 0) > TOPES.lineas) {
    falla('El escenario necesita «lineas» entre 1 y el tope.');
  }
  comprobarNombre(e.funcion, 'funcion');
  if (!Array.isArray(e.operaciones)) falla('Faltan las operaciones.');
  if (e.operaciones.length === 0 || e.operaciones.length > TOPES.operaciones) {
    falla(`Hace falta entre 1 y ${String(TOPES.operaciones)} operaciones.`);
  }
  e.operaciones.forEach((op: unknown, i) => {
    const donde = `operación ${String(i + 1)}`;
    if (typeof op !== 'object' || op === null) falla(`${donde}: no es un objeto.`);
    const o = op as { op?: unknown; linea?: unknown };
    if (
      typeof o.linea !== 'number' ||
      !Number.isSafeInteger(o.linea) ||
      o.linea < 1 ||
      o.linea > (e.lineas ?? 0)
    ) {
      falla(`${donde}: línea fuera del código.`);
    }
    const permitidas = [
      'nota',
      'declarar',
      'asignar',
      'nuevo',
      'nuevoArreglo',
      'campo',
      'direccion',
      'escribir',
      'liberar',
      'llamar',
      'volver',
      'fuera',
    ];
    if (typeof o.op !== 'string' || !permitidas.includes(o.op))
      falla(`${donde}: operación desconocida.`);
  });
  return e as Escenario;
}

// ---------------------------------------------------------------------------
// Ejecución

/** Genera todos los pasos de un escenario. Lanza ErrorEscenario si algo no cuadra. */
export function generarPasos(entrada: unknown): Paso[] {
  try {
    return ejecutar(validarEscenario(entrada));
  } catch (e) {
    if (e instanceof ErrorEscenario) throw e;
    // Una forma inesperada (un campo que no es objeto, un tipo raro): mismo error controlado.
    throw new ErrorEscenario('Escenario mal formado.');
  }
}

function ejecutar(escenario: Escenario): Paso[] {
  const pila: MarcoMut[] = [
    { funcion: escenario.funcion, variables: [], base: DIRECCIONES.pilaInicio },
  ];
  const heap: BloqueMut[] = [];
  let siguientePila: number = DIRECCIONES.pilaInicio;
  let series = 0;
  let siguienteHeap: number = DIRECCIONES.heapInicio;
  const pasos: Paso[] = [];

  const marcoActual = (): MarcoMut => {
    const m = pila[pila.length - 1];
    if (m === undefined) falla('No hay ninguna función activa.');
    return m;
  };

  /** Busca una variable en el marco actual (las de otros marcos no se ven). */
  const variable = (nombre: string, donde: string): VarMut => {
    const v = marcoActual().variables.find((x) => x.nombre === nombre);
    if (v === undefined)
      falla(`${donde}: la variable «${nombre}» no existe en ${marcoActual().funcion}.`);
    return v;
  };

  const bloqueEn = (dir: number | null): BloqueMut | undefined =>
    dir === null ? undefined : heap.find((b) => b.dir === dir);

  /** Bloque al que apunta un puntero (vivo o liberado); falla si es NULL o no apunta al heap. */
  const bloqueDe = (p: VarMut, donde: string): BloqueMut => {
    if (p.valor.tipo !== 'puntero') falla(`${donde}: «${p.nombre}» no es un puntero.`);
    if (p.valor.dir === null) falla(`${donde}: «${p.nombre}» vale NULL.`);
    const b = bloqueEn(p.valor.dir);
    if (b === undefined) falla(`${donde}: «${p.nombre}» no apunta a un bloque del heap.`);
    return b;
  };

  const leerFuente = (f: Fuente, donde: string): Valor => {
    if (typeof f !== 'object' || (f as unknown) === null) falla(`${donde}: valor mal formado.`);
    if ('entero' in f) return { tipo: 'entero', n: comprobarEntero(f.entero, donde) };
    if ('nulo' in f) return { tipo: 'puntero', dir: null };
    if ('variable' in f) return variable(comprobarNombre(f.variable, donde), donde).valor;
    if ('direccionDe' in f) {
      const v = variable(comprobarNombre(f.direccionDe, donde), donde);
      if (v.valor.tipo !== 'entero') falla(`${donde}: solo se toma la dirección de un int.`);
      return { tipo: 'puntero', dir: v.dir, local: v.serie };
    }
    const p = variable(comprobarNombre(f.de, donde), donde);
    const b = bloqueDe(p, donde);
    if (b.liberado) falla(`${donde}: se lee un bloque liberado (comportamiento indefinido).`);
    const c = b.campos.find((x) => x.nombre === f.campo);
    if (c === undefined) falla(`${donde}: el bloque no tiene ese campo.`);
    return c.valor;
  };

  const declarar = (nombre: string, tipo: string, valor: Valor, donde: string): VarMut => {
    comprobarNombre(nombre, donde);
    if (typeof tipo !== 'string' || !TIPO_VARIABLE.test(tipo))
      falla(`${donde}: tipo «${tipo}» no permitido.`);
    const marco = marcoActual();
    if (marco.variables.some((v) => v.nombre === nombre)) falla(`${donde}: «${nombre}» ya existe.`);
    if (marco.variables.length >= TOPES.variablesPorMarco) falla(`${donde}: demasiadas variables.`);
    if ((valor.tipo === 'puntero') !== tipo.endsWith('*')) {
      falla(
        `${donde}: «${nombre}» es ${tipo} y recibe ${valor.tipo === 'puntero' ? 'una dirección' : 'un entero'}.`,
      );
    }
    // El id lleva la profundidad del marco: con recursión, dos marcos de la misma función no se confunden.
    const v: VarMut = {
      serie: series++,
      id: `${marco.funcion}@${String(pila.length - 1)}.${nombre}`,
      nombre,
      tipo,
      dir: siguientePila,
      valor,
    };
    siguientePila -= DIRECCIONES.pilaPaso;
    marco.variables.push(v);
    return v;
  };

  const reservar = (
    tipo: string,
    arreglo: boolean,
    campos: BloqueMut['campos'],
    donde: string,
  ): BloqueMut => {
    if (heap.length >= TOPES.bloques) falla(`${donde}: demasiados bloques en el heap.`);
    const dir = siguienteHeap;
    siguienteHeap += arreglo
      ? Math.max(
          DIRECCIONES.heapPaso,
          Math.ceil((campos.length * DIRECCIONES.bytesEntero) / 0x10) * 0x10,
        )
      : DIRECCIONES.heapPaso;
    const b: BloqueMut = { id: `bloque:${hex(dir)}`, dir, tipo, arreglo, campos, liberado: false };
    heap.push(b);
    return b;
  };

  const textoValor = textoDeValor;

  const registrar = (
    linea: number,
    mensaje: string,
    cambios: string[],
    avisosExtra: Aviso[] = [],
  ): void => {
    if (mensaje.length > TOPES.mensaje) falla(`línea ${String(linea)}: mensaje demasiado largo.`);
    pasos.push({
      linea,
      mensaje,
      pila: pila.map((m) => ({
        funcion: m.funcion,
        variables: m.variables.map((v) => ({
          id: v.id,
          nombre: v.nombre,
          tipo: v.tipo,
          dir: v.dir,
          valor: v.valor,
        })),
      })),
      heap: heap.map((b) => ({ ...b, campos: b.campos.map((c) => ({ ...c })) })),
      cambios,
      avisos: [...avisosExtra, ...avisosDeEstado()],
    });
  };

  /** Colgantes (punteros a memoria liberada) y fugas (bloques vivos inalcanzables). */
  const avisosDeEstado = (): Aviso[] => {
    const avisos: Aviso[] = [];
    const seriesVivas = new Set(pila.flatMap((m) => m.variables.map((v) => v.serie)));
    const valida = (valor: Valor & { tipo: 'puntero' }): boolean => {
      if (valor.local !== undefined) return seriesVivas.has(valor.local);
      const b = bloqueEn(valor.dir);
      return b !== undefined && !b.liberado;
    };
    const revisar = (id: string, nombre: string, valor: Valor): void => {
      if (valor.tipo !== 'puntero' || valor.dir === null || valida(valor)) return;
      avisos.push({
        tipo: 'colgante',
        objetivo: id,
        texto: `${nombre} es un puntero colgante: guarda ${hex(valor.dir)}, que ya no es memoria válida.`,
      });
    };
    for (const m of pila) for (const v of m.variables) revisar(v.id, v.nombre, v.valor);
    for (const b of heap) {
      if (b.liberado) continue;
      for (const c of b.campos) revisar(c.id, `${c.nombre} (en ${hex(b.dir)})`, c.valor);
    }
    // Alcanzables desde la pila, siguiendo los punteros de los bloques vivos.
    const alcanzables = new Set<number>();
    const pendientes: number[] = [];
    for (const m of pila) {
      for (const v of m.variables) {
        if (v.valor.tipo === 'puntero' && v.valor.dir !== null) pendientes.push(v.valor.dir);
      }
    }
    while (pendientes.length > 0) {
      const dir = pendientes.pop();
      if (dir === undefined || alcanzables.has(dir)) continue;
      const b = bloqueEn(dir);
      if (b === undefined || b.liberado) continue;
      alcanzables.add(dir);
      for (const c of b.campos) {
        if (c.valor.tipo === 'puntero' && c.valor.dir !== null) pendientes.push(c.valor.dir);
      }
    }
    for (const b of heap) {
      if (!b.liberado && !alcanzables.has(b.dir)) {
        avisos.push({
          tipo: 'fuga',
          objetivo: b.id,
          texto: `Fuga de memoria: nadie apunta al bloque de ${hex(b.dir)} y ya no se puede liberar.`,
        });
      }
    }
    return avisos;
  };

  escenario.operaciones.forEach((op, i) => {
    const donde = `operación ${String(i + 1)} (línea ${String(op.linea)})`;
    switch (op.op) {
      case 'nota': {
        if (typeof op.mensaje !== 'string' || op.mensaje.trim() === '')
          falla(`${donde}: nota vacía.`);
        registrar(op.linea, op.mensaje, []);
        break;
      }
      case 'declarar': {
        const v = declarar(op.nombre, op.tipo, leerFuente(op.valor, donde), donde);
        registrar(
          op.linea,
          `Se crea ${v.nombre} (${v.tipo}) en la pila, en ${hex(v.dir)}, y guarda ${textoValor(v.valor)}.`,
          [v.id],
        );
        break;
      }
      case 'asignar': {
        const v = variable(comprobarNombre(op.nombre, donde), donde);
        const valor = leerFuente(op.valor, donde);
        if (valor.tipo !== v.valor.tipo)
          falla(`${donde}: tipos distintos al asignar «${v.nombre}».`);
        v.valor = valor;
        registrar(op.linea, `${v.nombre} ahora guarda ${textoValor(valor)}.`, [v.id]);
        break;
      }
      case 'nuevo': {
        if (typeof op.tipo !== 'string' || !TIPO_BLOQUE.test(op.tipo))
          falla(`${donde}: tipo de bloque no válido.`);
        if (!esLista(op.campos) || op.campos.length === 0 || op.campos.length > TOPES.campos) {
          falla(`${donde}: el bloque necesita entre 1 y ${String(TOPES.campos)} campos.`);
        }
        const nombresCampos = op.campos.map((c) => c.nombre);
        if (new Set(nombresCampos).size !== nombresCampos.length)
          falla(`${donde}: campo repetido.`);
        const dirNueva = siguienteHeap;
        const campos = op.campos.map((c) => ({
          id: `campo:${hex(dirNueva)}.${comprobarNombre(c.nombre, donde)}`,
          nombre: c.nombre,
          valor: leerFuente(c.valor, donde),
        }));
        const b = reservar(op.tipo, false, campos, donde);
        const puntero: Valor = { tipo: 'puntero', dir: b.dir };
        const existente = marcoActual().variables.find((v) => v.nombre === op.nombre);
        const cambios = [b.id];
        if (existente === undefined) {
          cambios.push(declarar(op.nombre, `${op.tipo}*`, puntero, donde).id);
        } else {
          if (existente.tipo !== `${op.tipo}*`)
            falla(`${donde}: «${op.nombre}» no es ${op.tipo}*.`);
          existente.valor = puntero;
          cambios.push(existente.id);
        }
        const detalle = campos.map((c) => `${c.nombre} = ${textoValor(c.valor)}`).join(', ');
        registrar(
          op.linea,
          `new reserva un ${op.tipo} en el heap, en ${hex(b.dir)} (${detalle}); ${op.nombre} guarda ${hex(b.dir)}.`,
          cambios,
        );
        break;
      }
      case 'nuevoArreglo': {
        if (
          !esLista(op.valores) ||
          op.valores.length === 0 ||
          op.valores.length > TOPES.elementosArreglo
        ) {
          falla(
            `${donde}: el arreglo necesita entre 1 y ${String(TOPES.elementosArreglo)} elementos.`,
          );
        }
        const dirNueva = siguienteHeap;
        const campos = op.valores.map((n, k) => ({
          id: `campo:${hex(dirNueva)}.${String(k)}`,
          nombre: `[${String(k)}]`,
          valor: { tipo: 'entero' as const, n: comprobarEntero(n, donde) },
        }));
        const b = reservar(`int[${String(campos.length)}]`, true, campos, donde);
        const v = declarar(op.nombre, 'int*', { tipo: 'puntero', dir: b.dir }, donde);
        registrar(
          op.linea,
          `new[] reserva ${String(campos.length)} int seguidos en el heap, desde ${hex(b.dir)} (${String(campos.length * DIRECCIONES.bytesEntero)} bytes); ${v.nombre} guarda ${hex(b.dir)}.`,
          [b.id, v.id],
        );
        break;
      }
      case 'campo': {
        const p = variable(comprobarNombre(op.puntero, donde), donde);
        const b = bloqueDe(p, donde);
        if (b.liberado)
          falla(`${donde}: se escribe en un bloque liberado (comportamiento indefinido).`);
        const c = b.campos.find((x) => x.nombre === op.campo);
        if (c === undefined) falla(`${donde}: el bloque no tiene ese campo.`);
        const valor = leerFuente(op.valor, donde);
        if (valor.tipo !== c.valor.tipo)
          falla(`${donde}: tipos distintos en el campo «${c.nombre}».`);
        c.valor = valor;
        registrar(
          op.linea,
          `El campo ${c.nombre} del bloque de ${hex(b.dir)} ahora guarda ${textoValor(valor)}.`,
          [c.id],
        );
        break;
      }
      case 'direccion': {
        const destino = variable(comprobarNombre(op.de, donde), donde);
        if (destino.valor.tipo !== 'entero')
          falla(`${donde}: solo se toma la dirección de un int.`);
        const v = declarar(
          op.nombre,
          'int*',
          { tipo: 'puntero', dir: destino.dir, local: destino.serie },
          donde,
        );
        registrar(
          op.linea,
          `&${destino.nombre} es la dirección de ${destino.nombre}: ${hex(destino.dir)}. ${v.nombre} la guarda.`,
          [v.id],
        );
        break;
      }
      case 'escribir': {
        const p = variable(comprobarNombre(op.puntero, donde), donde);
        if (p.tipo !== 'int*' || p.valor.tipo !== 'puntero' || p.valor.dir === null) {
          falla(`${donde}: «${p.nombre}» no apunta a un int.`);
        }
        const valor = comprobarEntero(op.valor, donde);
        const indice = op.indice ?? 0;
        const dirApuntada = p.valor.dir;
        const b = bloqueEn(dirApuntada);
        if (b !== undefined) {
          if (b.liberado)
            falla(`${donde}: se escribe en un bloque liberado (comportamiento indefinido).`);
          const c = b.campos[indice];
          if (!b.arreglo || c === undefined)
            falla(`${donde}: índice ${String(indice)} fuera del arreglo.`);
          c.valor = { tipo: 'entero', n: valor };
          const dirElemento = b.dir + indice * DIRECCIONES.bytesEntero;
          registrar(
            op.linea,
            `*(${p.nombre} + ${String(indice)}) es el elemento ${String(indice)}, en ${hex(dirElemento)}: ahora vale ${String(valor)}.`,
            [c.id],
          );
          break;
        }
        if (indice !== 0) falla(`${donde}: aritmética de punteros fuera de un arreglo.`);
        const serie = p.valor.local;
        const objetivo = pila.flatMap((m) => m.variables).find((v) => v.serie === serie);
        if (objetivo?.valor.tipo !== 'entero')
          falla(`${donde}: el puntero no apunta a un int vivo.`);
        objetivo.valor = { tipo: 'entero', n: valor };
        registrar(
          op.linea,
          `*${p.nombre} es la variable de ${hex(objetivo.dir)}, ${objetivo.nombre}: ahora vale ${String(valor)}.`,
          [objetivo.id],
        );
        break;
      }
      case 'liberar': {
        const p = variable(comprobarNombre(op.puntero, donde), donde);
        if (p.valor.tipo !== 'puntero') falla(`${donde}: «${p.nombre}» no es un puntero.`);
        if (p.valor.dir === null) {
          registrar(op.linea, `${p.nombre} vale NULL: delete sobre NULL no hace nada.`, []);
          break;
        }
        const b = bloqueEn(p.valor.dir);
        if (b === undefined) falla(`${donde}: delete de algo que no se creó con new.`);
        if (b.liberado) {
          registrar(
            op.linea,
            `Doble liberación: el bloque de ${hex(b.dir)} ya estaba liberado.`,
            [b.id],
            [
              {
                tipo: 'doble-liberacion',
                objetivo: b.id,
                texto: `delete otra vez sobre ${hex(b.dir)}: es comportamiento indefinido y puede romper el programa.`,
              },
            ],
          );
          break;
        }
        b.liberado = true;
        const conCorchetes: unknown = op.arreglo;
        const correcto = b.arreglo === (conCorchetes === true);
        const avisos: Aviso[] = correcto
          ? []
          : [
              {
                tipo: 'liberacion-incorrecta',
                objetivo: b.id,
                texto: b.arreglo
                  ? `Se creó con new[] y se libera con delete: hacía falta delete[].`
                  : `Se creó con new y se libera con delete[]: hacía falta delete.`,
              },
            ];
        registrar(
          op.linea,
          `${conCorchetes === true ? 'delete[]' : 'delete'} libera el bloque de ${hex(b.dir)}. ${p.nombre} sigue guardando ${hex(b.dir)}.`,
          [b.id],
          avisos,
        );
        break;
      }
      case 'llamar': {
        comprobarNombre(op.funcion, donde);
        if (pila.length >= TOPES.marcos) falla(`${donde}: demasiadas llamadas anidadas.`);
        if (!esLista(op.parametros) || op.parametros.length > TOPES.variablesPorMarco) {
          falla(`${donde}: faltan los parámetros o son demasiados.`);
        }
        // Los valores se leen en el marco que llama, antes de crear el nuevo.
        const valores = op.parametros.map((p) => leerFuente(p.valor, donde));
        pila.push({ funcion: op.funcion, variables: [], base: siguientePila });
        const ids = op.parametros.map((p, k) => {
          const valor = valores[k];
          if (valor === undefined) falla(`${donde}: parámetro sin valor.`);
          return declarar(p.nombre, p.tipo, valor, donde).id;
        });
        registrar(
          op.linea,
          `Se llama a ${op.funcion}: se apila un marco nuevo${ids.length > 0 ? ' con sus parámetros' : ''}.`,
          ids,
        );
        break;
      }
      case 'fuera': {
        const v = variable(comprobarNombre(op.nombre, donde), donde);
        const marco = marcoActual();
        marco.variables = marco.variables.filter((x) => x !== v);
        // Si era la última reservada en la pila, su hueco se reutiliza (como en C++).
        if (v.dir === siguientePila + DIRECCIONES.pilaPaso) siguientePila = v.dir;
        registrar(
          op.linea,
          `Termina el bloque: ${v.nombre} sale de su ámbito y deja de existir.`,
          [],
        );
        break;
      }
      case 'volver': {
        if (pila.length <= 1) {
          const marco = marcoActual();
          marco.variables = [];
          registrar(
            op.linea,
            `Termina ${marco.funcion}: sus variables de la pila desaparecen.`,
            [],
          );
          break;
        }
        const marco = pila.pop();
        // El marco que sale devuelve su espacio de pila.
        if (marco !== undefined) siguientePila = marco.base;
        registrar(
          op.linea,
          `Termina ${marco?.funcion ?? ''}: su marco sale de la pila con sus variables.`,
          [],
        );
        break;
      }
    }
  });
  return pasos;
}

/** Texto de un valor para mostrarlo («5», «0x120», «NULL»). */
export function textoDeValor(v: Valor): string {
  return v.tipo === 'entero' ? String(v.n) : v.dir === null ? 'NULL' : hex(v.dir);
}
