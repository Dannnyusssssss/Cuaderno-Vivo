// Motor de memoria (DOMAIN.md §6): convierte un escenario (una lista de
// operaciones, cada una ligada a una línea de código) en la lista completa de
// pasos. Cada paso trae el estado entero que se dibuja: la pila con sus marcos
// y variables, el heap con sus bloques, la línea activa, el mensaje en lenguaje
// claro, qué cambió y los avisos (liberado, colgante, fuga, doble liberación…).
//
// En la pila hay tres formas de variable: las simples (un int o un puntero), los
// objetos (con sus campos y, si lo tienen, un destructor que corre al salir de
// su ámbito) y las referencias (otro nombre para una variable que ya existe: no
// ocupan lugar propio y todo lo que se hace con ellas se hace con la original).
//
// Lógica pura: sin DOM, sin azar, sin reloj. Las direcciones son de ejemplo y
// deterministas. Un escenario mal formado (nombres desconocidos, demasiadas
// operaciones, valores fuera de rango) lanza ErrorEscenario antes de generar nada:
// el motor nunca se cuelga ni crece sin tope.

// ---------------------------------------------------------------------------
// Tipos públicos

/** Un valor guardado: un entero o un puntero (dirección o NULL). */
export type Valor =
  | {
      readonly tipo: 'entero';
      readonly n: number;
      /** Basura: `new int[n]` no limpia el bloque. Se muestra «?» y leerlo es un error. */
      readonly sinIniciar?: true;
      /** El «infinito» del escenario: se lee «INF»; `n` sigue siendo su número. */
      readonly rotulo?: 'INF';
    }
  | {
      readonly tipo: 'puntero';
      readonly dir: number | null;
      /** Si apunta a una variable de la pila: su número de serie (el hueco puede reutilizarse). */
      readonly local?: number;
    };

/** Campo de un objeto de la pila: como un campo del heap, pero con su tipo en C++. */
export interface CampoObjeto {
  /** Id estable: «main@0.original.datos». */
  readonly id: string;
  readonly nombre: string;
  /** «int» o «int*». */
  readonly tipo: string;
  readonly valor: Valor;
}

/**
 * Cómo se lee un arreglo dentro de un objeto: qué campos int del mismo objeto son
 * sus marcadores y qué celdas cuentan. «pila»: `tope`; «cola» (lineal): `frente`
 * y `fin`, los dos incluidos; «circular»: `frente`, `fin` y `cantidad`.
 */
export type VistaArreglo = 'pila' | 'cola' | 'circular';

/** Los campos int que pide cada vista, en el orden de sus filas de marcadores. */
export const CAMPOS_DE_VISTA: Readonly<Record<VistaArreglo, readonly string[]>> = {
  pila: ['tope'],
  cola: ['frente', 'fin'],
  circular: ['frente', 'fin', 'cantidad'],
};

/** Una celda de un arreglo dentro de un objeto. */
export interface CeldaArreglo {
  /** Id estable: «main@0.pila.datos[2]». */
  readonly id: string;
  readonly valor: Valor;
}

/** Un marcador bajo una celda: «↑ tope». */
export interface MarcaArreglo {
  readonly nombre: string;
  readonly indice: number;
}

/**
 * Arreglo estático dentro de un objeto de la pila (`int datos[5]` de una pila o
 * una cola estática): ocupa 4 bytes por celda dentro del objeto. Los marcadores,
 * las celdas fuera y las notas los calcula el motor en cada paso, a partir de
 * los campos que pide su vista: nunca se escriben a mano.
 */
export interface CampoArreglo {
  /** Id estable: «main@0.pila.datos». */
  readonly id: string;
  readonly nombre: string;
  /** «int[5]». */
  readonly tipo: string;
  readonly celdas: readonly CeldaArreglo[];
  /** Cómo se lee (si se lee como una estructura): de ella salen las filas de marcadores. */
  readonly vista?: VistaArreglo;
  /** Marcadores con la celda a la que apuntan, en el orden de su vista. */
  readonly marcas: readonly MarcaArreglo[];
  /** Índices fuera de la estructura: su valor sigue escrito, pero ya no cuenta. */
  readonly fuera: readonly number[];
  /** Lo que se escribe bajo la tira: la vuelta de la circular y qué celdas quedan fuera. */
  readonly notas: readonly string[];
}

export type CampoDeObjeto = CampoObjeto | CampoArreglo;

/** ¿Es un arreglo dentro de un objeto (no un campo con un solo valor)? */
export function esCampoArreglo(c: CampoDeObjeto): c is CampoArreglo {
  return 'celdas' in c;
}

interface VariableComun {
  /** Id estable para los resaltados: «main@0.primero». */
  readonly id: string;
  readonly nombre: string;
  /** Tipo en C++ tal como se escribe: «int», «Nodo*», «Arreglo», «int&». */
  readonly tipo: string;
}

/** Un int o un puntero. */
export interface VariableSimple extends VariableComun {
  readonly forma: 'simple';
  /** Dirección de ejemplo de la variable en la pila. */
  readonly dir: number;
  readonly valor: Valor;
}

/** Un objeto que vive en la pila («Arreglo original(3);»), con sus campos. */
export interface VariableObjeto extends VariableComun {
  readonly forma: 'objeto';
  /** Dirección de ejemplo del objeto (la de su primer campo). */
  readonly dir: number;
  readonly campos: readonly CampoDeObjeto[];
}

/** Una referencia («int& a»): otro nombre para una variable; no tiene dirección propia. */
export interface VariableReferencia extends VariableComun {
  readonly forma: 'referencia';
  /** La variable original: «a es xr». */
  readonly de: { readonly id: string; readonly nombre: string; readonly funcion: string };
}

export type Variable = VariableSimple | VariableObjeto | VariableReferencia;

/** A dónde vuelve una llamada (recursión, DOMAIN.md §6): la función que llamó y su línea. */
export interface Retorno {
  /** La etiqueta (o el nombre) del marco que llamó: «main», «factorial(3)». */
  readonly funcion: string;
  /** Línea del archivo de quien llamó (puede no estar en el código que se muestra). */
  readonly linea: number;
}

export interface Marco {
  readonly funcion: string;
  readonly variables: readonly Variable[];
  /** Solo si la llamada la trae (recursión): «factorial(3)». */
  readonly etiqueta?: string;
  /** Solo si la llamada dice a dónde vuelve (recursión). */
  readonly retorno?: Retorno;
  /** El int que devuelve, desde su `return` hasta que su marco sale de la pila. */
  readonly devuelve?: number;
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

export type TipoAviso =
  | 'colgante'
  | 'fuga'
  | 'doble-liberacion'
  | 'liberacion-incorrecta'
  /** Escribir en una celda que no existe de un arreglo dentro de un objeto. */
  | 'desbordamiento';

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
  /** El valor devuelto que acaba de llegar a una variable: «recibió 6 de factorial(3)». */
  readonly recibido?: { readonly objetivo: string; readonly texto: string };
}

/**
 * Valor de una variable o campo que el escenario escribe. Donde se nombra una
 * variable vale también la ruta «objeto.campo» (un campo de un objeto de la pila)
 * y, dentro de un método, el nombre de un campo del objeto de `this` que no tapa
 * ninguna variable local (`primero`, `ultimo`), como en C++.
 */
export type Fuente =
  | { readonly entero: number }
  | { readonly nulo: true }
  | { readonly variable: string }
  /** `&x`: la dirección de una variable int de la pila. */
  | { readonly direccionDe: string }
  /**
   * `p->campo`: un campo del bloque del heap al que apunta `de`, o del objeto de
   * la pila al que apunta (`this->primero`, escrito `primero` dentro del método).
   */
  | { readonly campo: string; readonly de: string }
  /**
   * `*a` o `*(v + i)`: el int al que apunta un puntero (una variable de la pila o
   * un elemento del heap). Con la ruta de un arreglo dentro de un objeto
   * («pila.datos»), su celda `indice`: `datos[tope]`.
   */
  | { readonly apuntado: string; readonly indice?: number };

/**
 * Campo inicial de un objeto: un valor, un arreglo nuevo en el heap
 * (`datos = new int[3]`) o un arreglo estático dentro del objeto (`int datos[5]`),
 * con sus valores (null: sin iniciar; por defecto, todos) y su vista.
 */
export type CampoInicial =
  | { readonly nombre: string; readonly tipo: string; readonly valor: Fuente }
  | { readonly nombre: string; readonly tipo: string; readonly nuevoArreglo: readonly number[] }
  | {
      readonly nombre: string;
      readonly tipo: 'int';
      readonly arreglo: number;
      readonly valores?: readonly (number | null)[];
      readonly vista?: VistaArreglo;
    };

/** Qué libera el destructor de un objeto: el bloque al que apunta uno de sus campos. */
export interface Destructor {
  readonly libera: string;
  /** true: `delete[]` (el bloque se creó con new[]). */
  readonly arreglo: boolean;
}

/**
 * Cualquier operación puede llevar `agrupar: true`: se aplica, pero no tiene paso
 * propio; lo que cambió se muestra en el paso siguiente, que la explica junto con
 * las demás del grupo (una línea como `otro = copia;` hace varias cosas a la vez).
 */
export type Operacion = OperacionBase & { readonly agrupar?: boolean };

type OperacionBase =
  /** Mensaje sin cambios (una condición, una llamada que no toca la memoria). */
  | { readonly op: 'nota'; readonly linea: number; readonly mensaje: string }
  /**
   * `int a = 5;`, `Nodo* aux = primero;` (declara en el marco actual).
   * Con un tipo de clase y `{ variable }`: copia campo a campo (`Arreglo copia = original;`).
   * Con un tipo `T&` y `{ variable }`: una referencia (`Arreglo& mismo = otro;`).
   */
  | {
      readonly op: 'declarar';
      readonly linea: number;
      readonly nombre: string;
      readonly tipo: string;
      readonly valor: Fuente;
    }
  /** `a = 7;`, `aux = siguiente;`, `p = NULL;`, `otro.tam = 3;`; entre objetos, copia campo a campo. */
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
  /**
   * `int* v = new int[3];` con sus valores iniciales. Con una ruta «objeto.campo»
   * no declara: guarda la dirección en ese campo (`datos = new int[3];`).
   */
  | {
      readonly op: 'nuevoArreglo';
      readonly linea: number;
      readonly nombre: string;
      /** `null`: sin inicializar (basura), como deja new[] el bloque. */
      readonly valores: readonly (number | null)[];
    }
  /** `int* p = new int(5);` (declara el puntero) o `p = new int(5);`: un int suelto en el heap. */
  | {
      readonly op: 'nuevoEntero';
      readonly linea: number;
      readonly nombre: string;
      readonly valor: Fuente;
    }
  /**
   * `cout << *p;` o `cout << *(v + i);`: lee el int apuntado. El paso resalta esa
   * celda y dice su dirección (v + i está i * 4 bytes después de v).
   */
  | {
      readonly op: 'leer';
      readonly linea: number;
      readonly puntero: string;
      readonly indice?: number;
    }
  /** Un objeto en la pila (`Arreglo original(3);`): sus campos y su destructor. */
  | {
      readonly op: 'objeto';
      readonly linea: number;
      readonly nombre: string;
      readonly tipo: string;
      readonly campos: readonly CampoInicial[];
      readonly destructor?: Destructor;
    }
  /**
   * `p->sig = q;` o `p->setSig(q);` (escribe un campo del bloque al que apunta p).
   * Con `this` (un puntero a un objeto de la pila), escribe un campo de ese objeto:
   * `primero = nuevo;` dentro de un método es `this->primero = nuevo;`.
   */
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
  /** `delete p;`, `delete[] v;` o `delete[] otro.datos;` */
  | {
      readonly op: 'liberar';
      readonly linea: number;
      readonly puntero: string;
      readonly arreglo: boolean;
    }
  /**
   * Entra en una función: marco nuevo con sus parámetros (por valor, puntero o
   * referencia). En la recursión, `etiqueta` («factorial(3)») y `vuelveA` (la
   * línea de quien llama a la que se vuelve) se dibujan en el marco.
   */
  | {
      readonly op: 'llamar';
      readonly linea: number;
      readonly funcion: string;
      readonly parametros: readonly {
        readonly nombre: string;
        readonly tipo: string;
        readonly valor: Fuente;
      }[];
      readonly etiqueta?: string;
      readonly vuelveA?: number;
    }
  /**
   * `return n * f;`: el marco actual (nunca el primero) muestra «↩ devuelve 6».
   * `mensaje` sustituye al del motor (para explicar la cuenta: «2 · 1 = 2»).
   */
  | {
      readonly op: 'devolver';
      readonly linea: number;
      readonly valor: Fuente;
      readonly mensaje?: string;
    }
  /**
   * Sale de la función actual: corren los destructores y su marco desaparece. Si
   * devolvió un valor, puede llegar a una variable int del marco que llamó
   * (`destino`, `r = f(3);`) o a una nueva (`declara`, `int r = f(3);`).
   */
  | {
      readonly op: 'volver';
      readonly linea: number;
      readonly destino?: string;
      readonly declara?: string;
    }
  /** Termina el ámbito de una variable local (el `}` de un bloque): deja de existir. */
  | { readonly op: 'fuera'; readonly linea: number; readonly nombre: string };

export interface Escenario {
  /** Cuántas líneas tiene el código que se muestra (para validar `linea`). */
  readonly lineas: number;
  /** Función del primer marco: «main». */
  readonly funcion: string;
  readonly operaciones: readonly Operacion[];
  /**
   * La constante que hace de infinito (`const int INF = 100000;`): todo int que
   * valga eso se lee «INF». Solo cambia cómo se escribe: las cuentas usan el número.
   */
  readonly infinito?: number;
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
  /** Campos de un bloque del heap o de un objeto de la pila. */
  campos: 6,
  elementosArreglo: 12,
  /** Celdas de un arreglo dentro de un objeto (a 320 px caben 6 celdas con −99). */
  celdasObjeto: 6,
  /** Valor absoluto de una celda de un arreglo dentro de un objeto. */
  valorCelda: 99,
  lineas: 400,
  mensaje: 300,
  valorAbsoluto: 999_999,
} as const;

const NOMBRE = /^[a-z][A-Za-z0-9_]{0,15}$/;
/**
 * Nombre de una función: como el de una variable, pero hasta 32 caracteres
 * («intercambiarReferencia»), o un operador sobrecargado de la lista blanca
 * («operator+»: `a + b` es la llamada `a.operator+(b)`).
 */
const NOMBRE_FUNCION = /^(?:[a-z][A-Za-z0-9_]{0,31}|operator(?:\+|-|\*|\/|==|=|<<|>>))$/;
/** Un nombre o «objeto.campo». */
const RUTA = /^[a-z][A-Za-z0-9_]{0,15}(?:\.[a-z][A-Za-z0-9_]{0,15})?$/;
const TIPO_BLOQUE = /^[A-Z][A-Za-z0-9]{0,15}$/;
/** `int`, `int*`, `Nodo*` o `const Fraccion*` (el `this` de un método const). */
const TIPO_SIMPLE = /^(?:int|(?:const )?[A-Z][A-Za-z0-9]{0,15}\*|int\*)$/;
/** Un objeto: el nombre de una clase, sin `*`; una plantilla, instanciada con int (`Vector<int>`). */
const TIPO_OBJETO = /^[A-Z][A-Za-z0-9]{0,15}(?:<int>)?$/;
/** `int&`, `Nodo*&`, `Arreglo&`, `const Vector<int>&`: el grupo 1 es el tipo de la original. */
const TIPO_REFERENCIA = /^(?:const )?(int|int\*|[A-Z][A-Za-z0-9]{0,15}(?:<int>)?\*?)&$/;
/** Tipo de un campo de objeto. */
const TIPO_CAMPO = /^(?:int|int\*|[A-Z][A-Za-z0-9]{0,15}\*)$/;

/** Direcciones de ejemplo: heap desde 0x100 de 0x20 en 0x20; pila desde 0x7ff0 hacia abajo (nunca se cruzan). */
export const DIRECCIONES = {
  heapInicio: 0x100,
  heapPaso: 0x20,
  pilaInicio: 0x7ff0,
  /** Lo que ocupa una variable simple o cada campo de un objeto. */
  pilaPaso: 0x8,
  bytesEntero: 4,
} as const;

/** «0x120». NULL se escribe aparte. */
export function hex(dir: number): string {
  return `0x${dir.toString(16)}`;
}

// ---------------------------------------------------------------------------
// Estado mutable interno (se copia entero en cada paso)

interface VarComunMut {
  /** Número de serie único (una variable nueva en un hueco reutilizado es otra variable). */
  serie: number;
  id: string;
  nombre: string;
  tipo: string;
}
interface VarSimpleMut extends VarComunMut {
  forma: 'simple';
  dir: number;
  valor: Valor;
}
interface CampoValorMut {
  id: string;
  nombre: string;
  tipo: string;
  valor: Valor;
}
interface CampoArregloMut {
  id: string;
  nombre: string;
  /** «int[5]». */
  tipo: string;
  /** Dirección de la celda 0 (las demás, 4 bytes más cada una). */
  dir: number;
  celdas: { id: string; valor: Valor }[];
  vista: VistaArreglo | undefined;
}
type CampoObjetoMut = CampoValorMut | CampoArregloMut;
const esArregloMut = (c: CampoObjetoMut): c is CampoArregloMut => 'celdas' in c;

/** Lo que se le pasa a declararObjeto por cada campo (sin ids ni direcciones). */
type CampoNuevo =
  | { readonly nombre: string; readonly tipo: string; readonly valor: Valor }
  | {
      readonly nombre: string;
      readonly tipo: string;
      readonly celdas: readonly Valor[];
      readonly vista: VistaArreglo | undefined;
    };
interface VarObjetoMut extends VarComunMut {
  forma: 'objeto';
  /** Dirección más baja que ocupa (la del objeto). */
  dir: number;
  /** Dirección más alta que ocupa (para devolver el hueco al salir). */
  tope: number;
  campos: CampoObjetoMut[];
  destructor: Destructor | undefined;
}
interface VarReferenciaMut extends VarComunMut {
  forma: 'referencia';
  /** Serie de la variable original (nunca otra referencia). */
  destino: number;
  /** `const T&`: a través de ella no se asigna nada. */
  constante: boolean;
}
type VarMut = VarSimpleMut | VarObjetoMut | VarReferenciaMut;
type VarConLugar = VarSimpleMut | VarObjetoMut;

/** Algo donde se guarda un valor: una variable simple o un campo de un objeto. */
interface Ranura {
  id: string;
  tipo: string;
  valor: Valor;
}

interface MarcoMut {
  funcion: string;
  variables: VarMut[];
  /** Primera dirección de pila libre al entrar: se restaura al volver. */
  base: number;
  etiqueta?: string;
  retorno?: Retorno;
  devuelve?: number;
}

/** «factorial(3)», «potencia(2, 5)»: un nombre de función y hasta cuatro enteros. */
const ETIQUETA = /^[a-z][A-Za-z0-9_]{0,31}\((?:-?[0-9]{1,6}(?:, -?[0-9]{1,6}){0,3})?\)$/;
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

function comprobarFuncion(nombre: unknown, donde: string): string {
  if (typeof nombre !== 'string' || !NOMBRE_FUNCION.test(nombre))
    falla(`${donde}: nombre de función no válido.`);
  return nombre;
}

function comprobarRuta(ruta: unknown, donde: string): string {
  if (typeof ruta !== 'string' || !RUTA.test(ruta)) falla(`${donde}: nombre no válido.`);
  return ruta;
}

function comprobarEntero(n: unknown, donde: string): number {
  if (typeof n !== 'number' || !Number.isSafeInteger(n) || Math.abs(n) > TOPES.valorAbsoluto) {
    falla(`${donde}: entero fuera de rango.`);
  }
  return n;
}

/** El tipo de valor que admite un tipo simple: dirección si termina en `*`. */
function tipoDeValor(tipo: string): Valor['tipo'] {
  return tipo.endsWith('*') ? 'puntero' : 'entero';
}

/** Valida la forma de un escenario (cantidades, nombres, tipos, líneas) sin ejecutarlo. */
export function validarEscenario(escenario: unknown): Escenario {
  if (typeof escenario !== 'object' || escenario === null) falla('El escenario no es un objeto.');
  const e = escenario as Partial<Escenario>;
  if (!Number.isSafeInteger(e.lineas) || (e.lineas ?? 0) < 1 || (e.lineas ?? 0) > TOPES.lineas) {
    falla('El escenario necesita «lineas» entre 1 y el tope.');
  }
  comprobarFuncion(e.funcion, 'funcion');
  const infinito: unknown = (e as { infinito?: unknown }).infinito;
  if (infinito !== undefined && comprobarEntero(infinito, 'infinito') < 1)
    falla('infinito: es un entero positivo.');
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
      'nuevoEntero',
      'leer',
      'objeto',
      'campo',
      'direccion',
      'escribir',
      'liberar',
      'llamar',
      'devolver',
      'volver',
      'fuera',
    ];
    if (typeof o.op !== 'string' || !permitidas.includes(o.op))
      falla(`${donde}: operación desconocida.`);
    const agrupar: unknown = (op as { agrupar?: unknown }).agrupar;
    if (agrupar !== undefined && typeof agrupar !== 'boolean')
      falla(`${donde}: «agrupar» es verdadero o falso.`);
    if (agrupar === true && i === (e.operaciones?.length ?? 0) - 1)
      falla(`${donde}: la última operación no puede agruparse (nadie mostraría su efecto).`);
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

  /** Un int con su valor; si es el infinito del escenario, con su rótulo. */
  const entero = (n: number): Valor =>
    n === escenario.infinito ? { tipo: 'entero', n, rotulo: 'INF' } : { tipo: 'entero', n };

  const marcoActual = (): MarcoMut => {
    const m = pila[pila.length - 1];
    if (m === undefined) falla('No hay ninguna función activa.');
    return m;
  };

  /** Busca una variable por nombre en el marco actual (las de otros marcos no se ven). */
  const variable = (nombre: string, donde: string): VarMut => {
    const v = marcoActual().variables.find((x) => x.nombre === nombre);
    if (v === undefined)
      falla(`${donde}: la variable «${nombre}» no existe en ${marcoActual().funcion}.`);
    return v;
  };

  /** Variable viva por número de serie, en cualquier marco, con el marco que la tiene. */
  const porSerie = (serie: number): { v: VarMut; marco: MarcoMut } | undefined => {
    for (const marco of pila) {
      const v = marco.variables.find((x) => x.serie === serie);
      if (v !== undefined) return { v, marco };
    }
    return undefined;
  };

  /** La variable de verdad detrás de un nombre: si es una referencia, la original. */
  const resolver = (v: VarMut, donde: string): VarConLugar => {
    if (v.forma !== 'referencia') return v;
    const original = porSerie(v.destino)?.v;
    if (original === undefined || original.forma === 'referencia') {
      falla(`${donde}: «${v.nombre}» es una referencia colgante (comportamiento indefinido).`);
    }
    return original;
  };

  /** Falla si se quiere asignar a través de una referencia `const`. */
  const comprobarEscribible = (v: VarMut, donde: string): void => {
    if (v.forma === 'referencia' && v.constante)
      falla(`${donde}: «${v.nombre}» es una referencia const: a través de ella no se asigna.`);
  };

  /**
   * El campo `nombre` del objeto al que apunta `this` en el marco actual (como hace
   * C++ con un nombre que no es local dentro de un método), o undefined si no hay
   * `this`, si no apunta a un objeto vivo o si el objeto no tiene ese campo.
   * `constante`: el método es const (`this` es `const T*`).
   */
  const miembroDeThis = (
    nombre: string,
  ): { campo: CampoObjetoMut; objeto: VarObjetoMut; constante: boolean } | undefined => {
    const self = marcoActual().variables.find((x) => x.nombre === 'this');
    if (self?.forma !== 'simple' || self.valor.tipo !== 'puntero') return undefined;
    const serie = self.valor.local;
    const objeto = serie === undefined ? undefined : porSerie(serie)?.v;
    if (objeto?.forma !== 'objeto') return undefined;
    if (self.tipo !== `${objeto.tipo}*` && self.tipo !== `const ${objeto.tipo}*`) return undefined;
    const campo = objeto.campos.find((c) => c.nombre === nombre);
    return campo === undefined
      ? undefined
      : { campo, objeto, constante: self.tipo.startsWith('const ') };
  };

  /** ¿El nombre es una variable del marco actual o un campo del objeto de this? */
  const nombreExiste = (nombre: string): boolean =>
    marcoActual().variables.some((v) => v.nombre === nombre) || miembroDeThis(nombre) !== undefined;

  /**
   * Variable simple o campo de objeto detrás de una ruta («a», «otro.datos»), con
   * su texto y, si se llegó por una referencia, la variable original. Con
   * `paraAsignar`, una referencia const no sirve.
   */
  const lugar = (
    rutaEntrada: unknown,
    donde: string,
    paraAsignar = false,
  ): { ranura: Ranura; texto: string; porReferencia: VarConLugar | undefined } => {
    const ruta = comprobarRuta(rutaEntrada, donde);
    const [base = '', nombreCampo] = ruta.split('.');
    // Dentro de un método, un nombre que no es local es un campo del objeto de this.
    if (nombreCampo === undefined && !marcoActual().variables.some((x) => x.nombre === base)) {
      const m = miembroDeThis(base);
      if (m !== undefined) {
        if (esArregloMut(m.campo))
          falla(
            `${donde}: «${base}» es un arreglo del objeto: se nombra una de sus celdas, con su índice.`,
          );
        if (paraAsignar && m.constante)
          falla(`${donde}: el método es const: no puede cambiar «${base}» del objeto.`);
        return { ranura: m.campo, texto: base, porReferencia: undefined };
      }
    }
    const nombrada = variable(base, donde);
    if (paraAsignar) comprobarEscribible(nombrada, donde);
    const v = resolver(nombrada, donde);
    const porReferencia = nombrada.forma === 'referencia' ? v : undefined;
    if (nombreCampo === undefined) {
      if (v.forma !== 'simple')
        falla(`${donde}: «${base}» es un objeto: se nombra uno de sus campos.`);
      return { ranura: v, texto: base, porReferencia };
    }
    if (v.forma !== 'objeto') falla(`${donde}: «${base}» no es un objeto con campos.`);
    const c = v.campos.find((x) => x.nombre === nombreCampo);
    if (c === undefined) falla(`${donde}: «${base}» no tiene el campo «${nombreCampo}».`);
    if (esArregloMut(c))
      falla(`${donde}: «${ruta}» es un arreglo: se nombra una de sus celdas, con su índice.`);
    return { ranura: c, texto: ruta, porReferencia };
  };

  /** El objeto detrás de un nombre (directo o por referencia), o undefined si no es un objeto. */
  const objetoDe = (nombre: string, donde: string): VarObjetoMut | undefined => {
    const v = marcoActual().variables.find((x) => x.nombre === nombre);
    if (v === undefined) return undefined;
    const r = resolver(v, donde);
    return r.forma === 'objeto' ? r : undefined;
  };

  /** El objeto que nombra una fuente `{ variable }` (para copiarlo), o undefined. */
  const objetoDeFuente = (f: unknown, donde: string): VarObjetoMut | undefined => {
    const nombre = typeof f === 'object' && f !== null && 'variable' in f ? f.variable : undefined;
    return objetoDe(comprobarNombre(nombre, donde), donde);
  };

  const bloqueEn = (dir: number | null): BloqueMut | undefined =>
    dir === null ? undefined : heap.find((b) => b.dir === dir);

  /** Bloque al que apunta un valor (vivo o liberado); falla si es NULL o no apunta al heap. */
  const bloqueDe = (valor: Valor, texto: string, donde: string): BloqueMut => {
    if (valor.tipo !== 'puntero') falla(`${donde}: «${texto}» no es un puntero.`);
    if (valor.dir === null) falla(`${donde}: «${texto}» vale NULL.`);
    const b = bloqueEn(valor.dir);
    if (b === undefined) falla(`${donde}: «${texto}» no apunta a un bloque del heap.`);
    return b;
  };

  /**
   * El int al que apunta un puntero (`*p`, `*(v + i)`): un elemento de un arreglo
   * del heap o una variable int de la pila. Falla si es NULL, si el bloque está
   * liberado o si el índice se sale.
   */
  const elementoApuntado = (
    rutaPuntero: unknown,
    indiceEntrada: unknown,
    verbo: 'lee' | 'escribe',
    donde: string,
  ):
    | {
        readonly enHeap: true;
        /** Un int suelto (`new int`), no un elemento de un arreglo. */
        readonly suelto: boolean;
        readonly celda: { id: string; valor: Valor };
        readonly dir: number;
        readonly texto: string;
        readonly indice: number;
      }
    | {
        readonly enHeap: false;
        readonly celda: VarSimpleMut;
        readonly dir: number;
        readonly texto: string;
        readonly indice: number;
      } => {
    const { ranura, texto } = lugar(rutaPuntero, donde);
    if (ranura.tipo !== 'int*' || ranura.valor.tipo !== 'puntero' || ranura.valor.dir === null) {
      falla(`${donde}: «${texto}» no apunta a un int.`);
    }
    const indice = indiceEntrada === undefined ? 0 : indiceEntrada;
    if (
      typeof indice !== 'number' ||
      !Number.isSafeInteger(indice) ||
      indice < 0 ||
      indice >= TOPES.elementosArreglo
    ) {
      falla(`${donde}: índice fuera de rango.`);
    }
    const b = bloqueEn(ranura.valor.dir);
    if (b !== undefined) {
      if (b.liberado)
        falla(`${donde}: se ${verbo} en un bloque liberado (comportamiento indefinido).`);
      const c = b.campos[indice];
      const suelto = !b.arreglo && b.tipo === 'int';
      if ((!b.arreglo && !suelto) || c === undefined || (suelto && indice !== 0))
        falla(`${donde}: índice ${String(indice)} fuera del arreglo.`);
      return {
        enHeap: true,
        suelto,
        celda: c,
        dir: b.dir + indice * DIRECCIONES.bytesEntero,
        texto,
        indice,
      };
    }
    if (indice !== 0) falla(`${donde}: aritmética de punteros fuera de un arreglo.`);
    const serie = ranura.valor.local;
    const objetivo = serie === undefined ? undefined : porSerie(serie)?.v;
    if (objetivo?.forma !== 'simple' || objetivo.valor.tipo !== 'entero')
      falla(`${donde}: el puntero no apunta a un int vivo.`);
    return { enHeap: false, celda: objetivo, dir: objetivo.dir, texto, indice };
  };

  /** Como elementoApuntado, para leer: un int sin inicializar no se puede leer. */
  const leerApuntado = (rutaPuntero: unknown, indice: unknown, donde: string) => {
    const e = elementoApuntado(rutaPuntero, indice, 'lee', donde);
    if (e.celda.valor.tipo === 'entero' && e.celda.valor.sinIniciar === true)
      falla(`${donde}: se lee un int sin inicializar (basura: comportamiento indefinido).`);
    return e;
  };

  /**
   * El campo `nombreCampo` de lo que apunta un puntero (`p->campo`): un bloque del
   * heap o, si el puntero guarda la dirección de un objeto de la pila (`this`),
   * un campo de valor de ese objeto. Falla si es NULL, si el bloque está liberado,
   * si el objeto ya no existe o si no tiene ese campo.
   */
  const campoApuntado = (
    rutaPuntero: unknown,
    nombreCampo: unknown,
    verbo: 'lee' | 'escribe',
    donde: string,
  ): { campo: { readonly id: string; readonly nombre: string; valor: Valor }; texto: string } => {
    const p = lugar(rutaPuntero, donde);
    const valor = p.ranura.valor;
    if (valor.tipo === 'puntero' && valor.dir !== null && valor.local !== undefined) {
      const objetivo = porSerie(valor.local)?.v;
      if (objetivo === undefined)
        falla(`${donde}: «${p.texto}» apunta a un objeto que ya no existe (puntero colgante).`);
      if (objetivo.forma !== 'objeto')
        falla(`${donde}: «${p.texto}» no apunta a un objeto con campos.`);
      if (verbo === 'escribe' && p.ranura.tipo.startsWith('const '))
        falla(`${donde}: «${p.texto}» es ${p.ranura.tipo}: a través de él no se cambia el objeto.`);
      const c = objetivo.campos.find((x) => x.nombre === nombreCampo);
      if (c === undefined) falla(`${donde}: el objeto no tiene ese campo.`);
      if (esArregloMut(c))
        falla(`${donde}: «${c.nombre}» es un arreglo: se nombra una de sus celdas, con su índice.`);
      return { campo: c, texto: `${c.nombre} de ${objetivo.nombre} (por ${p.texto})` };
    }
    const b = bloqueDe(valor, p.texto, donde);
    if (b.liberado)
      falla(
        `${donde}: se ${verbo === 'lee' ? 'lee' : 'escribe en'} un bloque liberado (comportamiento indefinido).`,
      );
    const c = b.campos.find((x) => x.nombre === nombreCampo);
    if (c === undefined) falla(`${donde}: el bloque no tiene ese campo.`);
    return { campo: c, texto: `${c.nombre} del bloque de ${hex(b.dir)}` };
  };

  const leerFuente = (f: Fuente, donde: string): Valor => {
    if (typeof f !== 'object' || (f as unknown) === null) falla(`${donde}: valor mal formado.`);
    if ('entero' in f) return entero(comprobarEntero(f.entero, donde));
    if ('nulo' in f) return { tipo: 'puntero', dir: null };
    if ('variable' in f) return lugar(f.variable, donde).ranura.valor;
    if ('apuntado' in f) {
      const a = arregloDeRuta(f.apuntado, donde);
      if (a !== undefined) return leerCelda(a, f.indice ?? 0, donde).celda.valor;
      return leerApuntado(f.apuntado, f.indice, donde).celda.valor;
    }
    if ('direccionDe' in f) {
      const v = resolver(variable(comprobarNombre(f.direccionDe, donde), donde), donde);
      // `&x` de un int, o `this` (`&a`): la dirección de un objeto de la pila.
      if (v.forma === 'objeto') return { tipo: 'puntero', dir: v.dir, local: v.serie };
      if (v.valor.tipo !== 'entero')
        falla(`${donde}: solo se toma la dirección de un int o de un objeto.`);
      return { tipo: 'puntero', dir: v.dir, local: v.serie };
    }
    return campoApuntado(f.de, f.campo, 'lee', donde).campo.valor;
  };

  /** Comprobaciones comunes al declarar cualquier variable en el marco actual. */
  const prepararDeclaracion = (nombre: string, donde: string): MarcoMut => {
    comprobarNombre(nombre, donde);
    const marco = marcoActual();
    if (marco.variables.some((v) => v.nombre === nombre)) falla(`${donde}: «${nombre}» ya existe.`);
    if (marco.variables.length >= TOPES.variablesPorMarco) falla(`${donde}: demasiadas variables.`);
    return marco;
  };

  /** El id lleva la profundidad del marco: con recursión, dos marcos de la misma función no se confunden. */
  const idDe = (marco: MarcoMut, nombre: string): string =>
    `${marco.funcion}@${String(pila.length - 1)}.${nombre}`;

  const declarar = (nombre: string, tipo: string, valor: Valor, donde: string): VarSimpleMut => {
    const marco = prepararDeclaracion(nombre, donde);
    if (typeof tipo !== 'string' || !TIPO_SIMPLE.test(tipo))
      falla(`${donde}: tipo «${tipo}» no permitido.`);
    if (valor.tipo !== tipoDeValor(tipo)) {
      falla(
        `${donde}: «${nombre}» es ${tipo} y recibe ${valor.tipo === 'puntero' ? 'una dirección' : 'un entero'}.`,
      );
    }
    const v: VarSimpleMut = {
      forma: 'simple',
      serie: series++,
      id: idDe(marco, nombre),
      nombre,
      tipo,
      dir: siguientePila,
      valor,
    };
    siguientePila -= DIRECCIONES.pilaPaso;
    marco.variables.push(v);
    return v;
  };

  /**
   * Un objeto en la pila: cada campo ocupa un hueco (un arreglo, 4 bytes por
   * celda redondeados al hueco); el objeto está en la dirección más baja y sus
   * campos van en orden hacia arriba (el primero, en la dirección del objeto).
   */
  const declararObjeto = (
    nombre: string,
    tipo: string,
    campos: readonly CampoNuevo[],
    destructor: Destructor | undefined,
    donde: string,
  ): VarObjetoMut => {
    const marco = prepararDeclaracion(nombre, donde);
    const id = idDe(marco, nombre);
    const tope = siguientePila;
    const bytes = (c: CampoNuevo): number =>
      'celdas' in c
        ? Math.ceil((c.celdas.length * DIRECCIONES.bytesEntero) / DIRECCIONES.pilaPaso) *
          DIRECCIONES.pilaPaso
        : DIRECCIONES.pilaPaso;
    const total = campos.reduce((suma, c) => suma + bytes(c), 0);
    const dir = siguientePila - total + DIRECCIONES.pilaPaso;
    let desplazamiento = 0;
    const camposMut = campos.map((c): CampoObjetoMut => {
      const idCampo = `${id}.${c.nombre}`;
      const dirCampo = dir + desplazamiento;
      desplazamiento += bytes(c);
      if (!('celdas' in c)) return { id: idCampo, nombre: c.nombre, tipo: c.tipo, valor: c.valor };
      return {
        id: idCampo,
        nombre: c.nombre,
        tipo: c.tipo,
        dir: dirCampo,
        celdas: c.celdas.map((valor, k) => ({ id: `${idCampo}[${String(k)}]`, valor })),
        vista: c.vista,
      };
    });
    const v: VarObjetoMut = {
      forma: 'objeto',
      serie: series++,
      id,
      nombre,
      tipo,
      dir,
      tope,
      campos: camposMut,
      destructor,
    };
    siguientePila = dir - DIRECCIONES.pilaPaso;
    marco.variables.push(v);
    return v;
  };

  /** Una referencia: no ocupa lugar en la pila; guarda a quién nombra. */
  const declararReferencia = (
    nombre: string,
    tipo: string,
    original: VarConLugar,
    donde: string,
  ): VarReferenciaMut => {
    const marco = prepararDeclaracion(nombre, donde);
    const base = TIPO_REFERENCIA.exec(tipo)?.[1];
    if (base === undefined) falla(`${donde}: tipo «${tipo}» no permitido.`);
    if (original.tipo !== base)
      falla(`${donde}: «${nombre}» es ${tipo} y nombra a un ${original.tipo}.`);
    const v: VarReferenciaMut = {
      forma: 'referencia',
      serie: series++,
      id: idDe(marco, nombre),
      nombre,
      tipo,
      destino: original.serie,
      constante: tipo.startsWith('const '),
    };
    marco.variables.push(v);
    return v;
  };

  /** La variable que nombra una referencia nueva: solo una variable entera, nunca un literal. */
  const originalDeReferencia = (f: Fuente, donde: string): VarConLugar => {
    if (typeof f !== 'object' || (f as unknown) === null || !('variable' in f)) {
      falla(`${donde}: una referencia nombra a una variable que ya existe.`);
    }
    return resolver(variable(comprobarNombre(f.variable, donde), donde), donde);
  };

  /**
   * Copia campo a campo (lo que hace C++ si la clase no define su copia): copia
   * superficial de los punteros; un arreglo dentro del objeto se copia celda a celda.
   */
  const camposCopiados = (o: VarObjetoMut): CampoNuevo[] =>
    o.campos.map((c) =>
      esArregloMut(c)
        ? { nombre: c.nombre, tipo: c.tipo, celdas: c.celdas.map((x) => x.valor), vista: c.vista }
        : { nombre: c.nombre, tipo: c.tipo, valor: c.valor },
    );

  /** «tope = 2» o «datos = {4, 7, ?}». */
  const textoCampo = (c: CampoObjetoMut): string =>
    esArregloMut(c)
      ? `${c.nombre} = {${c.celdas.map((x) => textoDeValor(x.valor)).join(', ')}}`
      : `${c.nombre} = ${textoDeValor(c.valor)}`;

  /**
   * El arreglo dentro de un objeto que nombra una ruta «objeto.campo» o, dentro
   * de un método, el nombre de un arreglo miembro del objeto de this que no tapa
   * ninguna local (`*(datos + tope) = valor;` en PilaEstatica::apilar); undefined
   * si no nombra uno (es otra cosa: un puntero, un int). Con `paraAsignar`, una
   * referencia const o un método const no sirven.
   */
  const arregloDeRuta = (
    rutaEntrada: unknown,
    donde: string,
    paraAsignar = false,
  ): { campo: CampoArregloMut; objeto: VarObjetoMut; texto: string } | undefined => {
    const ruta = comprobarRuta(rutaEntrada, donde);
    const [base = '', nombreCampo] = ruta.split('.');
    if (nombreCampo === undefined) {
      if (marcoActual().variables.some((x) => x.nombre === base)) return undefined;
      const m = miembroDeThis(base);
      if (m === undefined || !esArregloMut(m.campo)) return undefined;
      if (paraAsignar && m.constante)
        falla(`${donde}: el método es const: no puede cambiar «${base}» del objeto.`);
      return { campo: m.campo, objeto: m.objeto, texto: base };
    }
    const nombrada = marcoActual().variables.find((x) => x.nombre === base);
    if (nombrada === undefined) return undefined;
    const objeto = resolver(nombrada, donde);
    if (objeto.forma !== 'objeto') return undefined;
    const campo = objeto.campos.find((x) => x.nombre === nombreCampo);
    if (campo === undefined || !esArregloMut(campo)) return undefined;
    if (paraAsignar) comprobarEscribible(nombrada, donde);
    return { campo, objeto, texto: ruta };
  };

  /** Índice escrito en una operación: entero de 0 al tope de elementos. */
  const comprobarIndice = (indice: unknown, donde: string): number => {
    if (
      typeof indice !== 'number' ||
      !Number.isSafeInteger(indice) ||
      indice < 0 ||
      indice >= TOPES.elementosArreglo
    ) {
      falla(`${donde}: índice fuera de rango.`);
    }
    return indice;
  };

  /** La celda `indice` de un arreglo dentro de un objeto, para leerla (existe y tiene valor). */
  const leerCelda = (
    a: { campo: CampoArregloMut; texto: string },
    indiceEntrada: unknown,
    donde: string,
  ): { celda: { id: string; valor: Valor }; indice: number; dir: number } => {
    const indice = comprobarIndice(indiceEntrada, donde);
    const celda = a.campo.celdas[indice];
    if (celda === undefined)
      falla(`${donde}: ${a.texto}[${String(indice)}] está fuera del arreglo.`);
    if (celda.valor.tipo === 'entero' && celda.valor.sinIniciar === true)
      falla(`${donde}: se lee una celda sin inicializar (basura: comportamiento indefinido).`);
    return { celda, indice, dir: a.campo.dir + indice * DIRECCIONES.bytesEntero };
  };

  /** Valor de una celda: entero dentro del tope de celdas (para que quepa a 320 px). */
  const comprobarCelda = (n: unknown, donde: string): number => {
    const v = comprobarEntero(n, donde);
    if (Math.abs(v) > TOPES.valorCelda)
      falla(
        `${donde}: una celda guarda de ${String(-TOPES.valorCelda)} a ${String(TOPES.valorCelda)}.`,
      );
    return v;
  };

  /** `int datos[5]` dentro de un objeto: capacidad, valores iniciales y vista. */
  const arregloInicial = (c: CampoInicial & { arreglo: unknown }, donde: string): CampoNuevo => {
    const { arreglo, valores, vista } = c as {
      arreglo: unknown;
      valores?: unknown;
      vista?: unknown;
    };
    if (c.tipo !== 'int') falla(`${donde}: un arreglo dentro de un objeto es de int.`);
    if (
      typeof arreglo !== 'number' ||
      !Number.isSafeInteger(arreglo) ||
      arreglo < 1 ||
      arreglo > TOPES.celdasObjeto
    ) {
      falla(`${donde}: el arreglo necesita de 1 a ${String(TOPES.celdasObjeto)} celdas.`);
    }
    if (
      vista !== undefined &&
      (typeof vista !== 'string' || !Object.hasOwn(CAMPOS_DE_VISTA, vista))
    )
      falla(`${donde}: vista de arreglo desconocida.`);
    let celdas: Valor[];
    if (valores === undefined) {
      celdas = Array.from({ length: arreglo }, () => ({
        tipo: 'entero' as const,
        n: 0,
        sinIniciar: true as const,
      }));
    } else {
      if (!esLista(valores) || (valores as unknown[]).length !== arreglo)
        falla(`${donde}: hacen falta ${String(arreglo)} valores (null: sin iniciar).`);
      celdas = (valores as unknown[]).map((n) =>
        n === null
          ? { tipo: 'entero' as const, n: 0, sinIniciar: true as const }
          : entero(comprobarCelda(n, donde)),
      );
    }
    return {
      nombre: c.nombre,
      tipo: `int[${String(arreglo)}]`,
      celdas,
      vista: vista as VistaArreglo | undefined,
    };
  };

  /**
   * Un objeto lleva como mucho un arreglo; si tiene vista, el objeto declara los
   * campos int que pide (tope; frente y fin; o frente, fin y cantidad).
   */
  const comprobarVistas = (campos: readonly CampoNuevo[], donde: string): void => {
    const arreglos = campos.filter((c) => 'celdas' in c);
    if (arreglos.length > 1) falla(`${donde}: un objeto lleva como mucho un arreglo.`);
    const a = arreglos[0];
    if (a === undefined || !('celdas' in a) || a.vista === undefined) return;
    for (const nombre of CAMPOS_DE_VISTA[a.vista]) {
      const c = campos.find((x) => x.nombre === nombre);
      if (c === undefined || 'celdas' in c || c.tipo !== 'int')
        falla(`${donde}: la vista «${a.vista}» necesita el campo int «${nombre}».`);
    }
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

  /** new int[n] con sus valores. */
  const reservarArreglo = (valores: unknown, donde: string): BloqueMut => {
    if (!esLista(valores)) falla(`${donde}: faltan los valores del arreglo.`);
    const lista = valores as unknown[];
    if (lista.length === 0 || lista.length > TOPES.elementosArreglo) {
      falla(`${donde}: el arreglo necesita entre 1 y ${String(TOPES.elementosArreglo)} elementos.`);
    }
    const dirNueva = siguienteHeap;
    const campos = lista.map((n, k) => ({
      id: `campo:${hex(dirNueva)}.${String(k)}`,
      nombre: `[${String(k)}]`,
      valor:
        n === null
          ? { tipo: 'entero' as const, n: 0, sinIniciar: true as const }
          : entero(comprobarEntero(n, donde)),
    }));
    return reservar(`int[${String(campos.length)}]`, true, campos, donde);
  };

  const textoNuevoArreglo = (b: BloqueMut): string => {
    const bytes = String(b.campos.length * DIRECCIONES.bytesEntero);
    return b.campos.length === 1
      ? `new[] reserva 1 int en el heap, en ${hex(b.dir)} (${bytes} bytes)`
      : `new[] reserva ${String(b.campos.length)} int seguidos en el heap, desde ${hex(b.dir)} (${bytes} bytes)`;
  };

  /**
   * delete o delete[] sobre la dirección que guarda un valor. Devuelve qué pasó;
   * cada operación arma su mensaje. Falla si no es un puntero o no apunta a algo creado con new.
   */
  const liberarValor = (
    valor: Valor,
    conCorchetes: boolean,
    texto: string,
    donde: string,
  ):
    | { readonly resultado: 'nulo' }
    | { readonly resultado: 'doble'; readonly bloque: BloqueMut; readonly avisos: Aviso[] }
    | { readonly resultado: 'liberado'; readonly bloque: BloqueMut; readonly avisos: Aviso[] } => {
    if (valor.tipo !== 'puntero') falla(`${donde}: «${texto}» no es un puntero.`);
    if (valor.dir === null) return { resultado: 'nulo' };
    const b = bloqueEn(valor.dir);
    if (b === undefined) falla(`${donde}: delete de algo que no se creó con new.`);
    if (b.liberado) {
      return {
        resultado: 'doble',
        bloque: b,
        avisos: [
          {
            tipo: 'doble-liberacion',
            objetivo: b.id,
            texto: `delete otra vez sobre ${hex(b.dir)}: es comportamiento indefinido y puede romper el programa.`,
          },
        ],
      };
    }
    b.liberado = true;
    const avisos: Aviso[] =
      b.arreglo === conCorchetes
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
    return { resultado: 'liberado', bloque: b, avisos };
  };

  const textoValor = textoDeValor;

  /** Mientras una operación agrupada se aplica: lo que cambia espera al paso siguiente. */
  let agrupando = false;
  const enEspera: { cambios: string[]; avisos: Aviso[] } = { cambios: [], avisos: [] };
  /** Lo recibido de un `return` (lo muestra el paso siguiente que se registre). */
  let recibido: { objetivo: string; texto: string } | undefined;

  const registrar = (
    linea: number,
    mensaje: string,
    cambiosPropios: string[],
    avisosPropios: Aviso[] = [],
  ): void => {
    if (mensaje.length > TOPES.mensaje) falla(`línea ${String(linea)}: mensaje demasiado largo.`);
    if (agrupando) {
      enEspera.cambios.push(...cambiosPropios);
      enEspera.avisos.push(...avisosPropios);
      return;
    }
    const cambios = [...new Set([...enEspera.cambios, ...cambiosPropios])];
    const avisosExtra = [...enEspera.avisos, ...avisosPropios];
    enEspera.cambios = [];
    enEspera.avisos = [];
    const recibidoAhora = recibido;
    recibido = undefined;
    pasos.push({
      linea,
      mensaje,
      pila: pila.map((m) => ({
        funcion: m.funcion,
        variables: m.variables.map((v) => fotoDeVariable(v)),
        ...(m.etiqueta === undefined ? {} : { etiqueta: m.etiqueta }),
        ...(m.retorno === undefined ? {} : { retorno: { ...m.retorno } }),
        ...(m.devuelve === undefined ? {} : { devuelve: m.devuelve }),
      })),
      heap: heap.map((b) => ({ ...b, campos: b.campos.map((c) => ({ ...c })) })),
      cambios,
      avisos: [...avisosExtra, ...avisosDeEstado()],
      ...(recibidoAhora === undefined ? {} : { recibido: recibidoAhora }),
    });
  };

  /** Copia inmutable de una variable para el paso. */
  const fotoDeVariable = (v: VarMut): Variable => {
    switch (v.forma) {
      case 'simple':
        return {
          forma: 'simple',
          id: v.id,
          nombre: v.nombre,
          tipo: v.tipo,
          dir: v.dir,
          valor: v.valor,
        };
      case 'objeto':
        return {
          forma: 'objeto',
          id: v.id,
          nombre: v.nombre,
          tipo: v.tipo,
          dir: v.dir,
          campos: v.campos.map((c) => (esArregloMut(c) ? fotoDeArreglo(c, v.campos) : { ...c })),
        };
      case 'referencia': {
        const original = porSerie(v.destino);
        return {
          forma: 'referencia',
          id: v.id,
          nombre: v.nombre,
          tipo: v.tipo,
          // Si la original ya no existe, la referencia queda colgante (lo dice su aviso).
          de: {
            id: original?.v.id ?? '',
            nombre: original?.v.nombre ?? '',
            funcion: original?.marco.funcion ?? '',
          },
        };
      }
    }
  };

  /** Valores con dirección que hay en la pila: variables simples y campos de objetos. */
  const ranurasDePila = (): { id: string; nombre: string; valor: Valor }[] =>
    pila.flatMap((m) =>
      m.variables.flatMap((v) =>
        v.forma === 'simple'
          ? [{ id: v.id, nombre: v.nombre, valor: v.valor }]
          : v.forma === 'objeto'
            ? // Las celdas de un arreglo dentro del objeto son int: no apuntan a nada.
              v.campos.flatMap((c) =>
                esArregloMut(c)
                  ? []
                  : [{ id: c.id, nombre: `${v.nombre}.${c.nombre}`, valor: c.valor }],
              )
            : [],
      ),
    );

  /** Colgantes (punteros a memoria liberada, referencias sin original) y fugas (bloques vivos inalcanzables). */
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
    const ranuras = ranurasDePila();
    for (const r of ranuras) revisar(r.id, r.nombre, r.valor);
    for (const m of pila) {
      for (const v of m.variables) {
        if (v.forma === 'referencia' && !seriesVivas.has(v.destino)) {
          avisos.push({
            tipo: 'colgante',
            objetivo: v.id,
            texto: `${v.nombre} es una referencia colgante: la variable que nombraba ya no existe.`,
          });
        }
      }
    }
    for (const b of heap) {
      if (b.liberado) continue;
      for (const c of b.campos) revisar(c.id, `${c.nombre} (en ${hex(b.dir)})`, c.valor);
    }
    // Alcanzables desde la pila, siguiendo los punteros de los bloques vivos.
    const alcanzables = new Set<number>();
    const pendientes: number[] = [];
    for (const r of ranuras) {
      if (r.valor.tipo === 'puntero' && r.valor.dir !== null) pendientes.push(r.valor.dir);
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

  /**
   * Corre el destructor de un objeto que sale de su ámbito y lo quita de su marco.
   * Registra un paso con `prefijo` («Termina el bloque», «Termina main»).
   */
  const destruir = (
    o: VarObjetoMut,
    marco: MarcoMut,
    linea: number,
    prefijo: string,
    donde: string,
  ): void => {
    let mensaje = `${prefijo}: se destruye ${o.nombre} (${o.tipo}) y sale de la pila con sus campos.`;
    let cambios: string[] = [];
    let avisos: Aviso[] = [];
    if (o.destructor !== undefined) {
      const d = o.destructor;
      const c = o.campos.find((x) => x.nombre === d.libera);
      if (c === undefined || esArregloMut(c))
        falla(`${donde}: el destructor libera un campo que no existe.`);
      const orden = d.arreglo ? 'delete[]' : 'delete';
      const r = liberarValor(c.valor, d.arreglo, `${o.nombre}.${c.nombre}`, donde);
      if (r.resultado === 'nulo') {
        mensaje = `${prefijo}: se destruye ${o.nombre}; ${o.nombre}.${c.nombre} vale NULL, así que su destructor (~${o.tipo}) no libera nada.`;
      } else if (r.resultado === 'doble') {
        mensaje = `${prefijo}: se destruye ${o.nombre}; su destructor (~${o.tipo}) hace ${orden} sobre ${hex(r.bloque.dir)}, que ya estaba liberado: doble liberación.`;
        cambios = [r.bloque.id];
        avisos = r.avisos;
      } else {
        mensaje = `${prefijo}: se destruye ${o.nombre}; su destructor (~${o.tipo}) hace ${orden} ${o.nombre}.${c.nombre} y libera el bloque de ${hex(r.bloque.dir)}.`;
        cambios = [r.bloque.id];
        avisos = r.avisos;
      }
    }
    marco.variables = marco.variables.filter((x) => x !== o);
    registrar(linea, mensaje, cambios, avisos);
  };

  escenario.operaciones.forEach((op, i) => {
    const donde = `operación ${String(i + 1)} (línea ${String(op.linea)})`;
    agrupando = (op.agrupar as unknown) === true;
    switch (op.op) {
      case 'nota': {
        if (typeof op.mensaje !== 'string' || op.mensaje.trim() === '')
          falla(`${donde}: nota vacía.`);
        registrar(op.linea, op.mensaje, []);
        break;
      }
      case 'declarar': {
        const tipo: unknown = op.tipo;
        if (typeof tipo !== 'string') falla(`${donde}: tipo no permitido.`);
        if (TIPO_REFERENCIA.test(tipo)) {
          const original = originalDeReferencia(op.valor, donde);
          const r = declararReferencia(op.nombre, tipo, original, donde);
          registrar(
            op.linea,
            `${r.nombre} es otro nombre de ${original.nombre}: no ocupa lugar propio en la pila; lo que se haga con ${r.nombre} se hace con ${original.nombre}.`,
            [r.id],
          );
          break;
        }
        if (TIPO_OBJETO.test(tipo)) {
          const fuente = objetoDeFuente(op.valor, donde);
          if (fuente?.tipo !== tipo) falla(`${donde}: un ${tipo} se copia de otro ${tipo}.`);
          const o = declararObjeto(
            op.nombre,
            tipo,
            camposCopiados(fuente),
            fuente.destructor,
            donde,
          );
          const detalle = o.campos.map(textoCampo).join(', ');
          registrar(
            op.linea,
            `Se crea ${o.nombre} (${o.tipo}) en la pila, en ${hex(o.dir)}, como copia campo a campo de ${fuente.nombre} (copia superficial): ${detalle}.`,
            [o.id],
          );
          break;
        }
        const v = declarar(op.nombre, tipo, leerFuente(op.valor, donde), donde);
        registrar(
          op.linea,
          `Se crea ${v.nombre} (${v.tipo}) en la pila, en ${hex(v.dir)}, y guarda ${textoValor(v.valor)}.`,
          [v.id],
        );
        break;
      }
      case 'asignar': {
        const ruta = comprobarRuta(op.nombre, donde);
        const destinoObjeto = ruta.includes('.') ? undefined : objetoDe(ruta, donde);
        if (destinoObjeto !== undefined) {
          // Entre objetos: copia campo a campo (operator= que pone C++ si la clase no lo define).
          comprobarEscribible(variable(ruta, donde), donde);
          const fuente = objetoDeFuente(op.valor, donde);
          if (fuente?.tipo !== destinoObjeto.tipo)
            falla(`${donde}: a un ${destinoObjeto.tipo} se le asigna otro ${destinoObjeto.tipo}.`);
          // Misma clase, mismos campos: el escenario no puede declarar dos «Arreglo» distintos.
          const mismosCampos =
            fuente.campos.length === destinoObjeto.campos.length &&
            fuente.campos.every((c, k) => {
              const d = destinoObjeto.campos[k];
              return c.nombre === d?.nombre && c.tipo === d.tipo;
            });
          if (!mismosCampos)
            falla(
              `${donde}: «${fuente.nombre}» y «${destinoObjeto.nombre}» no tienen los mismos campos.`,
            );
          const valores = camposCopiados(fuente);
          destinoObjeto.campos.forEach((c, k) => {
            const nuevo = valores[k];
            if (nuevo === undefined) return;
            // Mismos campos (comprobado arriba): un arreglo recibe las celdas del otro.
            if (esArregloMut(c) && 'celdas' in nuevo) {
              c.celdas.forEach((celda, j) => {
                const v = nuevo.celdas[j];
                if (v !== undefined) celda.valor = v;
              });
            } else if (!esArregloMut(c) && 'valor' in nuevo) {
              c.valor = nuevo.valor;
            }
          });
          const detalle = destinoObjeto.campos.map(textoCampo).join(', ');
          registrar(
            op.linea,
            `${ruta} = ${fuente.nombre} copia campo a campo (copia superficial): ${detalle}.`,
            destinoObjeto.campos.flatMap((c) =>
              esArregloMut(c) ? c.celdas.map((x) => x.id) : [c.id],
            ),
          );
          break;
        }
        const { ranura, texto, porReferencia } = lugar(ruta, donde, true);
        const valor = leerFuente(op.valor, donde);
        if (valor.tipo !== ranura.valor.tipo)
          falla(`${donde}: tipos distintos al asignar «${texto}».`);
        ranura.valor = valor;
        // «a es x» solo cuando se nombra la referencia entera (no un campo a través de ella).
        const original = ruta.includes('.') ? undefined : porReferencia;
        registrar(
          op.linea,
          original === undefined
            ? `${texto} ahora guarda ${textoValor(valor)}.`
            : `${texto} es ${original.nombre}: ${original.nombre} ahora guarda ${textoValor(valor)}.`,
          [ranura.id],
        );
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
        comprobarNombre(op.nombre, donde);
        const existe = nombreExiste(op.nombre);
        const b = reservar(op.tipo, false, campos, donde);
        const puntero: Valor = { tipo: 'puntero', dir: b.dir };
        const cambios = [b.id];
        if (!existe) {
          cambios.push(declarar(op.nombre, `${op.tipo}*`, puntero, donde).id);
        } else {
          const { ranura } = lugar(op.nombre, donde, true);
          if (ranura.tipo !== `${op.tipo}*`) falla(`${donde}: «${op.nombre}» no es ${op.tipo}*.`);
          ranura.valor = puntero;
          cambios.push(ranura.id);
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
        const ruta = comprobarRuta(op.nombre, donde);
        if (ruta.includes('.') || miembroDeThis(ruta) !== undefined) {
          // datos = new int[n]: el campo ya existe y recibe la dirección.
          const { ranura, texto } = lugar(ruta, donde, true);
          if (ranura.tipo !== 'int*') falla(`${donde}: «${texto}» no es int*.`);
          const b = reservarArreglo(op.valores, donde);
          ranura.valor = { tipo: 'puntero', dir: b.dir };
          registrar(op.linea, `${textoNuevoArreglo(b)}; ${texto} guarda ${hex(b.dir)}.`, [
            b.id,
            ranura.id,
          ]);
          break;
        }
        const b = reservarArreglo(op.valores, donde);
        const v = declarar(ruta, 'int*', { tipo: 'puntero', dir: b.dir }, donde);
        registrar(op.linea, `${textoNuevoArreglo(b)}; ${v.nombre} guarda ${hex(b.dir)}.`, [
          b.id,
          v.id,
        ]);
        break;
      }
      case 'nuevoEntero': {
        const ruta = comprobarNombre(op.nombre, donde);
        const valor = leerFuente(op.valor, donde);
        if (valor.tipo !== 'entero') falla(`${donde}: new int recibe un entero.`);
        const existe = nombreExiste(ruta);
        const dirNueva = siguienteHeap;
        const b = reservar(
          'int',
          false,
          [{ id: `campo:${hex(dirNueva)}.valor`, nombre: 'valor', valor }],
          donde,
        );
        const puntero: Valor = { tipo: 'puntero', dir: b.dir };
        let id: string;
        if (existe) {
          const { ranura } = lugar(ruta, donde, true);
          if (ranura.tipo !== 'int*') falla(`${donde}: «${ruta}» no es int*.`);
          ranura.valor = puntero;
          id = ranura.id;
        } else {
          id = declarar(ruta, 'int*', puntero, donde).id;
        }
        registrar(
          op.linea,
          `new reserva un int en el heap, en ${hex(b.dir)}, y le pone ${textoValor(valor)}; ${ruta} guarda ${hex(b.dir)}.`,
          [b.id, id],
        );
        break;
      }
      case 'leer': {
        const a = arregloDeRuta(op.puntero, donde);
        if (a !== undefined) {
          // datos[i] de un arreglo dentro de un objeto: la celda está i * 4 bytes después de datos[0].
          const { celda, indice, dir } = leerCelda(a, op.indice ?? 0, donde);
          const i = String(indice);
          registrar(
            op.linea,
            `${a.texto}[${i}] está en ${hex(dir)}, ${String(indice * DIRECCIONES.bytesEntero)} bytes después de ${a.texto}[0]: vale ${textoValor(celda.valor)}.`,
            [celda.id],
          );
          break;
        }
        const e = leerApuntado(op.puntero, op.indice, donde);
        const n = textoValor(e.celda.valor);
        let mensaje: string;
        if (!e.enHeap) {
          mensaje = `*${e.texto} lee la variable de ${hex(e.dir)}, ${e.celda.nombre}: vale ${n}.`;
        } else if (e.suelto) {
          mensaje = `*${e.texto} lee el int del heap en ${hex(e.dir)}: vale ${n}.`;
        } else {
          const i = String(e.indice);
          const bytes = String(e.indice * DIRECCIONES.bytesEntero);
          mensaje = `${e.texto} + ${i} es ${hex(e.dir)}, ${bytes} bytes después de ${e.texto}: *(${e.texto} + ${i}) vale ${n}.`;
        }
        // Se resalta la celda leída (no cambia: es lo que se está mirando).
        registrar(op.linea, mensaje, [e.celda.id]);
        break;
      }
      case 'objeto': {
        if (typeof op.tipo !== 'string' || !TIPO_OBJETO.test(op.tipo))
          falla(`${donde}: tipo de objeto no válido.`);
        if (!esLista(op.campos) || op.campos.length === 0 || op.campos.length > TOPES.campos) {
          falla(`${donde}: el objeto necesita entre 1 y ${String(TOPES.campos)} campos.`);
        }
        const nombres = op.campos.map((c) => comprobarNombre(c.nombre, donde));
        if (new Set(nombres).size !== nombres.length) falla(`${donde}: campo repetido.`);
        prepararDeclaracion(op.nombre, donde);
        const reservados: BloqueMut[] = [];
        const campos = op.campos.map((c): CampoNuevo => {
          const tipo: unknown = c.tipo;
          if (typeof tipo !== 'string' || !TIPO_CAMPO.test(tipo))
            falla(`${donde}: tipo de campo no permitido.`);
          if ('arreglo' in c) return arregloInicial(c, donde);
          let valor: Valor;
          if ('nuevoArreglo' in c) {
            if (tipo !== 'int*') falla(`${donde}: new int[] se guarda en un campo int*.`);
            const b = reservarArreglo(c.nuevoArreglo, donde);
            reservados.push(b);
            valor = { tipo: 'puntero', dir: b.dir };
          } else {
            valor = leerFuente(c.valor, donde);
          }
          if (valor.tipo !== tipoDeValor(tipo))
            falla(`${donde}: el campo «${c.nombre}» es ${tipo} y recibe otro tipo de valor.`);
          return { nombre: c.nombre, tipo, valor };
        });
        const destructor: unknown = op.destructor;
        let d: Destructor | undefined;
        if (destructor !== undefined) {
          if (typeof destructor !== 'object' || destructor === null)
            falla(`${donde}: destructor mal formado.`);
          const { libera, arreglo } = destructor as { libera?: unknown; arreglo?: unknown };
          const campo = campos.find((c) => c.nombre === libera);
          if (campo === undefined || 'celdas' in campo || !campo.tipo.endsWith('*'))
            falla(`${donde}: el destructor libera un campo puntero del objeto.`);
          if (typeof arreglo !== 'boolean') falla(`${donde}: destructor mal formado.`);
          d = { libera: campo.nombre, arreglo };
        }
        comprobarVistas(campos, donde);
        const o = declararObjeto(op.nombre, op.tipo, campos, d, donde);
        const detalle = o.campos.map(textoCampo).join(', ');
        const heapTexto = reservados.map((b) => `; ${textoNuevoArreglo(b)}`).join('');
        registrar(
          op.linea,
          `Se crea ${o.nombre} (${o.tipo}) en la pila, en ${hex(o.dir)}${heapTexto}: ${detalle}.`,
          [o.id, ...reservados.map((b) => b.id)],
        );
        break;
      }
      case 'campo': {
        const { campo: c, texto } = campoApuntado(op.puntero, op.campo, 'escribe', donde);
        const valor = leerFuente(op.valor, donde);
        if (valor.tipo !== c.valor.tipo)
          falla(`${donde}: tipos distintos en el campo «${c.nombre}».`);
        c.valor = valor;
        registrar(op.linea, `El campo ${texto} ahora guarda ${textoValor(valor)}.`, [c.id]);
        break;
      }
      case 'direccion': {
        const destino = resolver(variable(comprobarNombre(op.de, donde), donde), donde);
        if (destino.forma !== 'simple' || destino.valor.tipo !== 'entero')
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
        const a = arregloDeRuta(op.puntero, donde, true);
        if (a !== undefined) {
          const indice = comprobarIndice(op.indice ?? 0, donde);
          // El valor se valida también si la celda no existe (el escenario sigue siendo un dato).
          const valor = comprobarCelda(op.valor, donde);
          const n = a.campo.celdas.length;
          const celda = a.campo.celdas[indice];
          if (celda === undefined) {
            // Desbordamiento: esa celda no existe. No se escribe nada; el paso lo dice.
            const tope = enteroDeCampo(a.objeto.campos, 'tope');
            // `datos[++tope]` (tope aún sin subir) o `tope++; *(datos + tope)` (ya subió).
            const hasta = `${a.campo.nombre} solo llega hasta [${String(n - 1)}]`;
            const enPila = a.campo.vista === 'pila' && tope !== undefined;
            const porque =
              enPila && tope + 1 === indice
                ? `tope + 1 = ${String(indice)} y ${hasta}`
                : enPila && tope === indice
                  ? `tope = ${String(indice)} y ${hasta}`
                  : `${a.campo.nombre}[${String(indice)}] no existe; ${hasta}`;
            registrar(
              op.linea,
              `${a.texto}[${String(indice)}] no existe: ${a.campo.nombre} tiene ${String(n)} celdas, de [0] a [${String(n - 1)}]. Escribir ahí pisaría memoria que no es del arreglo (comportamiento indefinido).`,
              [],
              [
                {
                  tipo: 'desbordamiento',
                  objetivo: a.campo.id,
                  texto: `desbordamiento: ${porque}.`,
                },
              ],
            );
            break;
          }
          celda.valor = entero(valor);
          const dir = a.campo.dir + indice * DIRECCIONES.bytesEntero;
          registrar(
            op.linea,
            `${a.texto}[${String(indice)}], en ${hex(dir)}, ahora vale ${textoValor(celda.valor)}.`,
            [celda.id],
          );
          break;
        }
        const e = elementoApuntado(op.puntero, op.indice, 'escribe', donde);
        e.celda.valor = entero(comprobarEntero(op.valor, donde));
        const valor = textoValor(e.celda.valor);
        registrar(
          op.linea,
          !e.enHeap
            ? `*${e.texto} es la variable de ${hex(e.dir)}, ${e.celda.nombre}: ahora vale ${valor}.`
            : e.suelto
              ? `*${e.texto} es el int del heap en ${hex(e.dir)}: ahora vale ${valor}.`
              : `*(${e.texto} + ${String(e.indice)}) es el elemento ${String(e.indice)}, en ${hex(e.dir)}: ahora vale ${valor}.`,
          [e.celda.id],
        );
        break;
      }
      case 'liberar': {
        const { ranura, texto } = lugar(op.puntero, donde);
        const conCorchetes = (op.arreglo as unknown) === true;
        const r = liberarValor(ranura.valor, conCorchetes, texto, donde);
        if (r.resultado === 'nulo') {
          registrar(op.linea, `${texto} vale NULL: delete sobre NULL no hace nada.`, []);
          break;
        }
        if (r.resultado === 'doble') {
          registrar(
            op.linea,
            `Doble liberación: el bloque de ${hex(r.bloque.dir)} ya estaba liberado.`,
            [r.bloque.id],
            r.avisos,
          );
          break;
        }
        registrar(
          op.linea,
          `${conCorchetes ? 'delete[]' : 'delete'} libera el bloque de ${hex(r.bloque.dir)}. ${texto} sigue guardando ${hex(r.bloque.dir)}.`,
          [r.bloque.id],
          r.avisos,
        );
        break;
      }
      case 'llamar': {
        comprobarFuncion(op.funcion, donde);
        if (pila.length >= TOPES.marcos) falla(`${donde}: demasiadas llamadas anidadas.`);
        if (!esLista(op.parametros) || op.parametros.length > TOPES.variablesPorMarco) {
          falla(`${donde}: faltan los parámetros o son demasiados.`);
        }
        // Lo que recibe cada parámetro se busca en el marco que llama, antes de crear el nuevo.
        type Recibido =
          | { readonly forma: 'simple'; readonly valor: Valor }
          | { readonly forma: 'objeto'; readonly fuente: VarObjetoMut }
          | { readonly forma: 'referencia'; readonly original: VarConLugar };
        const recibidos: Recibido[] = op.parametros.map((p): Recibido => {
          const tipo: unknown = p.tipo;
          if (typeof tipo !== 'string') falla(`${donde}: tipo no permitido.`);
          if (TIPO_REFERENCIA.test(tipo))
            return { forma: 'referencia', original: originalDeReferencia(p.valor, donde) };
          if (TIPO_OBJETO.test(tipo)) {
            const fuente = objetoDeFuente(p.valor, donde);
            if (fuente?.tipo !== tipo) falla(`${donde}: un ${tipo} se copia de otro ${tipo}.`);
            return { forma: 'objeto', fuente };
          }
          return { forma: 'simple', valor: leerFuente(p.valor, donde) };
        });
        // Recursión (opcional): la etiqueta del marco y la línea de quien llama a la que vuelve.
        const etiqueta: unknown = op.etiqueta;
        if (etiqueta !== undefined && (typeof etiqueta !== 'string' || !ETIQUETA.test(etiqueta)))
          falla(`${donde}: etiqueta de llamada no válida (ej.: «factorial(3)»).`);
        const vuelveA: unknown = op.vuelveA;
        if (
          vuelveA !== undefined &&
          (typeof vuelveA !== 'number' ||
            !Number.isSafeInteger(vuelveA) ||
            vuelveA < 1 ||
            vuelveA > TOPES.lineas)
        )
          falla(`${donde}: línea de retorno fuera de rango.`);
        const quienLlama = marcoActual();
        pila.push({
          funcion: op.funcion,
          variables: [],
          base: siguientePila,
          ...(etiqueta === undefined ? {} : { etiqueta }),
          ...(vuelveA === undefined
            ? {}
            : { retorno: { funcion: quienLlama.etiqueta ?? quienLlama.funcion, linea: vuelveA } }),
        });
        const ids = op.parametros.map((p, k) => {
          const r = recibidos[k];
          if (r === undefined) falla(`${donde}: parámetro sin valor.`);
          if (r.forma === 'referencia')
            return declararReferencia(p.nombre, p.tipo, r.original, donde).id;
          if (r.forma === 'objeto') {
            return declararObjeto(
              p.nombre,
              p.tipo,
              camposCopiados(r.fuente),
              r.fuente.destructor,
              donde,
            ).id;
          }
          return declarar(p.nombre, p.tipo, r.valor, donde).id;
        });
        const nuevo = marcoActual();
        registrar(
          op.linea,
          nuevo.retorno === undefined
            ? `Se llama a ${etiqueta ?? op.funcion}: se apila un marco nuevo${ids.length > 0 ? ' con sus parámetros' : ''}.`
            : `${nuevo.retorno.funcion} llama a ${etiqueta ?? op.funcion}: se apila un marco nuevo encima${ids.length > 0 ? ', con sus parámetros' : ''}. Al terminar, vuelve a la línea ${String(nuevo.retorno.linea)}.`,
          ids,
        );
        break;
      }
      case 'devolver': {
        const marco = marcoActual();
        if (pila.length <= 1) falla(`${donde}: ${marco.funcion} no tiene a quién devolver.`);
        if (marco.devuelve !== undefined) falla(`${donde}: ya devolvió un valor.`);
        const valor = leerFuente(op.valor, donde);
        if (valor.tipo !== 'entero' || valor.sinIniciar === true)
          falla(`${donde}: solo se devuelve un int con valor.`);
        // El marco guarda el número devuelto, sin rótulo: mejor fallar que mostrar 100000 a secas.
        if (valor.rotulo !== undefined) falla(`${donde}: el infinito no se devuelve.`);
        marco.devuelve = valor.n;
        const mensajeOp: unknown = op.mensaje;
        if (mensajeOp !== undefined && (typeof mensajeOp !== 'string' || mensajeOp.length === 0))
          falla(`${donde}: mensaje vacío o mal formado.`);
        const mensaje = typeof mensajeOp === 'string' ? mensajeOp : undefined;
        const nombre = marco.etiqueta ?? marco.funcion;
        const debajo = pila[pila.length - 2];
        const quien = debajo === undefined ? '' : (debajo.etiqueta ?? debajo.funcion);
        registrar(
          op.linea,
          mensaje ??
            `return: ${nombre} termina y devuelve ${String(valor.n)} a ${quien}${marco.retorno === undefined ? '' : `, que lo espera en la línea ${String(marco.retorno.linea)}`}.`,
          [],
        );
        break;
      }
      case 'fuera': {
        const v = variable(comprobarNombre(op.nombre, donde), donde);
        const marco = marcoActual();
        if (v.forma === 'objeto') {
          destruir(v, marco, op.linea, 'Termina el bloque', donde);
        } else {
          marco.variables = marco.variables.filter((x) => x !== v);
        }
        // Si era lo último reservado en la pila, su hueco se reutiliza (como en C++).
        // Una referencia no ocupa hueco.
        if (v.forma !== 'referencia' && v.dir === siguientePila + DIRECCIONES.pilaPaso) {
          siguientePila = v.forma === 'objeto' ? v.tope : v.dir;
        }
        if (v.forma !== 'objeto') {
          registrar(
            op.linea,
            `Termina el bloque: ${v.nombre} sale de su ámbito y deja de existir.`,
            [],
          );
        }
        break;
      }
      case 'volver': {
        const marco = marcoActual();
        // A dónde va el valor devuelto: se comprueba antes de destruir nada.
        const destino: unknown = op.destino;
        const declara: unknown = op.declara;
        if (destino !== undefined && declara !== undefined)
          falla(`${donde}: el valor va a «destino» o a «declara», no a los dos.`);
        if ((destino !== undefined || declara !== undefined) && pila.length <= 1)
          falla(`${donde}: ${marco.funcion} no tiene a quién devolver.`);
        if ((destino !== undefined || declara !== undefined) && marco.devuelve === undefined)
          falla(`${donde}: ${marco.funcion} no devolvió nada que guardar.`);
        // Las variables dejan de existir en orden inverso al de su creación: cada objeto
        // corre su destructor en un paso propio; las demás, declaradas después, ya no están
        // (una referencia a ese objeto no llega a verse colgante).
        for (const v of [...marco.variables].reverse()) {
          if (v.forma === 'objeto') destruir(v, marco, op.linea, `Termina ${marco.funcion}`, donde);
          else marco.variables = marco.variables.filter((x) => x !== v);
        }
        if (pila.length <= 1) {
          marco.variables = [];
          registrar(
            op.linea,
            `Termina ${marco.funcion}: sus variables de la pila desaparecen.`,
            [],
          );
          break;
        }
        pila.pop();
        // El marco que sale devuelve su espacio de pila.
        siguientePila = marco.base;
        const nombre = marco.etiqueta ?? marco.funcion;
        if (marco.devuelve !== undefined && (destino !== undefined || declara !== undefined)) {
          const n = marco.devuelve;
          let id: string;
          let texto: string;
          if (declara !== undefined) {
            const v = declarar(
              comprobarNombre(declara, donde),
              'int',
              { tipo: 'entero', n },
              donde,
            );
            id = v.id;
            texto = v.nombre;
          } else {
            const l = lugar(destino, donde, true);
            if (l.ranura.tipo !== 'int') falla(`${donde}: «${l.texto}» no es un int.`);
            l.ranura.valor = { tipo: 'entero', n };
            id = l.ranura.id;
            texto = l.texto;
          }
          recibido = { objetivo: id, texto: `recibió ${String(n)} de ${nombre}` };
          registrar(
            op.linea,
            `Termina ${nombre}: su marco sale de la pila. El ${String(n)} que devolvió llega a ${texto}.`,
            [id],
          );
          break;
        }
        registrar(
          op.linea,
          marco.devuelve === undefined
            ? `Termina ${nombre}: su marco sale de la pila con sus variables.`
            : `Termina ${nombre}: su marco sale de la pila. ${marco.retorno?.funcion ?? 'Quien llamó'} sigue con el ${String(marco.devuelve)} que devolvió.`,
          [],
        );
        break;
      }
    }
  });
  return pasos;
}

// ---------------------------------------------------------------------------
// Arreglo dentro de un objeto: marcadores, celdas fuera y notas (DESIGN.md §5,
// «Estados del simulador de memoria»). Se calculan en cada paso a partir de los
// campos int que pide la vista: el escenario solo escribe tope, frente o fin.

/** «[3]», «[3] y [4]», «[2] a [4]» o «[0] a [2], [4] y [5]». */
function textoDeIndices(indices: readonly number[]): string {
  const grupos: [number, number][] = [];
  for (const i of indices) {
    const ultimo = grupos.at(-1);
    if (ultimo?.[1] === i - 1) ultimo[1] = i;
    else grupos.push([i, i]);
  }
  // Un grupo de tres o más es un rango; uno de dos se nombra celda a celda (sin «y» dentro de otro «y»).
  return enumerar(
    grupos.flatMap(([a, b]) =>
      b - a >= 2
        ? [`[${String(a)}] a [${String(b)}]`]
        : a === b
          ? [`[${String(a)}]`]
          : [`[${String(a)}]`, `[${String(b)}]`],
    ),
  );
}

/** «a», «a y b», «a, b y c». */
function enumerar(partes: readonly string[]): string {
  if (partes.length <= 1) return partes.join('');
  return `${partes.slice(0, -1).join(', ')} y ${partes.at(-1) ?? ''}`;
}

/** El valor de un campo int del objeto (undefined si no existe o no tiene valor). */
function enteroDeCampo(campos: readonly CampoObjetoMut[], nombre: string): number | undefined {
  const c = campos.find((x) => x.nombre === nombre);
  if (c === undefined || esArregloMut(c) || c.valor.tipo !== 'entero') return undefined;
  return c.valor.sinIniciar === true ? undefined : c.valor.n;
}

/** Qué celdas cuentan según la vista (las demás quedan fuera). */
function celdasDentro(
  vista: VistaArreglo,
  n: number,
  campos: readonly CampoObjetoMut[],
): Set<number> {
  const dentro = new Set<number>();
  if (vista === 'pila') {
    const tope = Math.min(enteroDeCampo(campos, 'tope') ?? -1, n - 1);
    for (let k = 0; k <= tope; k += 1) dentro.add(k);
  } else if (vista === 'cola') {
    const frente = Math.max(enteroDeCampo(campos, 'frente') ?? 0, 0);
    const fin = Math.min(enteroDeCampo(campos, 'fin') ?? -1, n - 1);
    for (let k = frente; k <= fin; k += 1) dentro.add(k);
  } else {
    const frente = enteroDeCampo(campos, 'frente') ?? -1;
    const cantidad = Math.min(enteroDeCampo(campos, 'cantidad') ?? 0, n);
    if (frente >= 0 && frente < n) {
      for (let j = 0; j < cantidad; j += 1) dentro.add((frente + j) % n);
    }
  }
  return dentro;
}

/** Copia inmutable de un arreglo dentro de un objeto, con lo que dice su vista en este paso. */
function fotoDeArreglo(c: CampoArregloMut, campos: readonly CampoObjetoMut[]): CampoArreglo {
  const n = c.celdas.length;
  const celdas = c.celdas.map((x) => ({ ...x }));
  if (c.vista === undefined)
    return { id: c.id, nombre: c.nombre, tipo: c.tipo, celdas, marcas: [], fuera: [], notas: [] };
  const vista = c.vista;
  const marcas = CAMPOS_DE_VISTA[vista]
    .filter((nombre) => nombre !== 'cantidad')
    .flatMap((nombre) => {
      const indice = enteroDeCampo(campos, nombre);
      return indice !== undefined && indice >= 0 && indice < n ? [{ nombre, indice }] : [];
    });
  const dentro = celdasDentro(vista, n, campos);
  const fuera = c.celdas.map((_, k) => k).filter((k) => !dentro.has(k));
  const notas: string[] = [];
  if (vista === 'circular') notas.push(`Circular: después de [${String(n - 1)}] sigue [0].`);
  if (fuera.length > 0) {
    const estructura = vista === 'pila' ? 'la pila' : 'la cola';
    const escritos = fuera.flatMap((k) => {
      const v = c.celdas[k]?.valor;
      return v?.tipo === 'entero' && v.sinIniciar !== true ? [`el ${textoDeValor(v)}`] : [];
    });
    const queda =
      escritos.length === 0
        ? ''
        : escritos.length === 1
          ? ` (${enumerar(escritos)} sigue escrito; ya no cuenta)`
          : ` (${enumerar(escritos)} siguen escritos; ya no cuentan)`;
    const cuales = fuera.length === n ? 'todas, está vacía' : textoDeIndices(fuera);
    notas.push(`Fuera de ${estructura}: ${cuales}${queda}.`);
  }
  return { id: c.id, nombre: c.nombre, tipo: c.tipo, celdas, vista, marcas, fuera, notas };
}

/** Texto de un valor para mostrarlo («5», «INF», «0x120», «NULL»). */
export function textoDeValor(v: Valor): string {
  if (v.tipo === 'entero') return v.sinIniciar === true ? '?' : (v.rotulo ?? String(v.n));
  return v.dir === null ? 'NULL' : hex(v.dir);
}

/** ¿Es una variable simple (un int o un puntero, con dirección y valor propios)? */
export function esSimple(v: Variable): v is VariableSimple {
  return v.forma === 'simple';
}
