// Lee las declaraciones de clases de un .h y las compara con el diagrama de
// clases de meta.json: cada atributo y operación del diagrama existe en el .h
// con su visibilidad y tipos, y al revés. Cubre el C++ del curso (clases con
// secciones private/public, plantillas simples, métodos en línea); no es un
// analizador completo de C++.

import { tokenizar } from './tokenizador-cpp.ts';
import { RELACIONES_ESTRUCTURALES } from './meta-ejercicio.ts';
import type { ClaseUml, RelacionUml, Uml } from './meta-ejercicio.ts';

type Visibilidad = '+' | '-' | '#';

export interface AtributoDeclarado {
  readonly visibilidad: Visibilidad;
  readonly nombre: string;
  readonly tipo: string;
  readonly estatico: boolean;
}

export interface OperacionDeclarada {
  readonly visibilidad: Visibilidad;
  readonly nombre: string;
  readonly parametros: readonly { readonly nombre: string; readonly tipo: string }[];
  readonly retorno: string | undefined;
  readonly consulta: boolean;
  readonly estatico: boolean;
  /** Virtual pura («= 0»). */
  readonly abstracta: boolean;
}

export interface ClaseDeclarada {
  readonly nombre: string;
  readonly plantilla: string | undefined;
  /** Clases de las que hereda («class Pila : public Lista»). */
  readonly bases: readonly string[];
  readonly atributos: readonly AtributoDeclarado[];
  readonly operaciones: readonly OperacionDeclarada[];
}

const PALABRA = /^[A-Za-z_0-9]/;
const VISIBILIDAD: Readonly<Record<string, Visibilidad>> = {
  public: '+',
  private: '-',
  protected: '#',
};
const MODIFICADORES = new Set(['virtual', 'static', 'inline', 'explicit']);

/** Piezas del código sin comentarios, espacios ni líneas del preprocesador. */
export function lexemas(fuente: string): string[] {
  // Una directiva sigue en la línea de abajo si termina en «\» (macros largas).
  let continua = false;
  const sinPreprocesador = fuente
    .split('\n')
    .map((linea) => {
      const directiva = continua || linea.trimStart().startsWith('#');
      continua = directiva && linea.trimEnd().endsWith('\\');
      return directiva ? '' : linea;
    })
    .join('\n');
  const piezas: string[] = [];
  for (const token of tokenizar(sinPreprocesador)) {
    if (token.tipo === 'comentario') continue;
    if (token.tipo !== 'texto') {
      piezas.push(token.texto);
      continue;
    }
    for (const caracter of token.texto) {
      if (caracter.trim() === '') continue;
      const anterior = piezas[piezas.length - 1];
      // «::» es una sola pieza.
      if (caracter === ':' && anterior === ':') piezas[piezas.length - 1] = '::';
      else piezas.push(caracter);
    }
  }
  return piezas;
}

/** Une piezas de un tipo con un espacio solo entre dos palabras: «const Nodo&». */
function unir(piezas: readonly string[]): string {
  let resultado = '';
  piezas.forEach((pieza, i) => {
    const anterior = piezas[i - 1];
    if (anterior !== undefined && PALABRA.test(anterior) && PALABRA.test(pieza)) resultado += ' ';
    resultado += pieza;
  });
  return resultado;
}

/** Forma canónica de un tipo escrito a mano: «Nodo *» y «Nodo*» son iguales. */
export function normalizarTipo(tipo: string): string {
  return unir(lexemas(tipo));
}

/**
 * Índice del cierre que corresponde a la apertura en `inicio`. Lanza si no
 * cierra: leer a medias dejaría declaraciones sin comprobar sin que nadie avise.
 */
function cierre(piezas: readonly string[], inicio: number, abre: string, cierra: string): number {
  let profundidad = 0;
  for (let i = inicio; i < piezas.length; i += 1) {
    if (piezas[i] === abre) profundidad += 1;
    else if (piezas[i] === cierra) {
      profundidad -= 1;
      if (profundidad === 0) return i;
    }
  }
  throw new Error(`El .h tiene un «${abre}» sin su «${cierra}».`);
}

type UsoDeClase =
  /** Definición con cuerpo: `apertura` es su «{». */
  | { readonly tipo: 'definicion'; readonly nombre: string; readonly apertura: number }
  /** «class Nodo;»: termina en `fin`. */
  | { readonly tipo: 'adelantada'; readonly fin: number }
  /** «struct Punto crear();» o «class Nodo* p;»: es parte de un tipo. */
  | { readonly tipo: 'tipo' };

/** Qué es un «class» o «struct» en la posición `i`. */
function usoDeClase(piezas: readonly string[], i: number): UsoDeClase {
  if (piezas[i - 1] === 'enum') return { tipo: 'tipo' }; // enum class
  const siguiente = piezas[i + 1];
  if (siguiente === '{') {
    // «typedef struct { … } Punto;»: el nombre va después del cuerpo.
    const fin = cierre(piezas, i + 1, '{', '}');
    const despues = piezas[fin + 1] ?? '';
    const nombre = /^[A-Za-z_]/.test(despues) ? despues : '(anónima)';
    return { tipo: 'definicion', nombre, apertura: i + 1 };
  }
  let j = i + 2;
  if (piezas[j] === 'final') j += 1;
  if (piezas[j] === ';') return { tipo: 'adelantada', fin: j };
  if (piezas[j] === ':') {
    while (j < piezas.length && piezas[j] !== '{' && piezas[j] !== ';') j += 1;
  }
  if (piezas[j] === '{') return { tipo: 'definicion', nombre: siguiente ?? '', apertura: j };
  return { tipo: 'tipo' };
}

/** Divide por comas que no estén dentro de <…> ni (…). */
function dividirPorComas(piezas: readonly string[]): string[][] {
  const partes: string[][] = [[]];
  let profundidad = 0;
  for (const pieza of piezas) {
    if (pieza === '<' || pieza === '(') profundidad += 1;
    if (pieza === '>' || pieza === ')') profundidad -= 1;
    if (pieza === ',' && profundidad === 0) partes.push([]);
    else partes[partes.length - 1]?.push(pieza);
  }
  return partes.filter((p) => p.length > 0);
}

/** Separa «Nodo* sig» o «int datos[MAX]» en nombre y tipo. */
function nombreYTipo(piezas: readonly string[]): { nombre: string; tipo: string } {
  const sinValor = piezas.includes('=') ? piezas.slice(0, piezas.indexOf('=')) : [...piezas];
  const corchete = sinValor.indexOf('[');
  const base = corchete === -1 ? sinValor : sinValor.slice(0, corchete);
  const arreglo = corchete === -1 ? [] : sinValor.slice(corchete);
  const ultima = base[base.length - 1] ?? '';
  if (base.length >= 2 && /^[A-Za-z_]/.test(ultima)) {
    return { nombre: ultima, tipo: unir([...base.slice(0, -1), ...arreglo]) };
  }
  return { nombre: '', tipo: unir(sinValor) };
}

function leerOperacion(
  piezas: readonly string[],
  visibilidad: Visibilidad,
  estatico: boolean,
): OperacionDeclarada | undefined {
  let parentesis = piezas.indexOf('(');
  let nombre: string;
  let inicioNombre: number;
  const posOperator = piezas.indexOf('operator');
  if (posOperator !== -1 && posOperator < parentesis + 2) {
    // operator() lleva sus propios paréntesis antes de los parámetros.
    if (piezas[posOperator + 1] === '(' && piezas[posOperator + 2] === ')') {
      parentesis = posOperator + 3;
    }
    nombre = `operator${piezas.slice(posOperator + 1, parentesis).join('')}`;
    inicioNombre = posOperator;
  } else {
    const anterior = piezas[parentesis - 1] ?? '';
    const esDestructor = piezas[parentesis - 2] === '~';
    nombre = esDestructor ? `~${anterior}` : anterior;
    inicioNombre = esDestructor ? parentesis - 2 : parentesis - 1;
  }
  if (nombre === '') return undefined;
  const fin = cierre(piezas, parentesis, '(', ')');
  const parametros = dividirPorComas(piezas.slice(parentesis + 1, fin))
    .filter((p) => !(p.length === 1 && p[0] === 'void'))
    .map(nombreYTipo);
  const retorno = unir(piezas.slice(0, inicioNombre));
  return {
    visibilidad,
    nombre,
    parametros,
    retorno: retorno === '' ? undefined : retorno,
    consulta: piezas[fin + 1] === 'const',
    estatico,
    abstracta: piezas[piezas.length - 2] === '=' && piezas[piezas.length - 1] === '0',
  };
}

function leerCuerpo(
  piezas: readonly string[],
  inicio: number,
  fin: number,
  visibilidadInicial: Visibilidad,
): { atributos: AtributoDeclarado[]; operaciones: OperacionDeclarada[] } {
  const atributos: AtributoDeclarado[] = [];
  const operaciones: OperacionDeclarada[] = [];
  let visibilidad = visibilidadInicial;
  let actual: string[] = [];

  const cerrarDeclaracion = () => {
    const estatico = actual.includes('static');
    let declaracion = actual.filter((p) => !MODIFICADORES.has(p));
    actual = [];
    if (declaracion.length === 0) return;
    const primera = declaracion[0] ?? '';
    if (['friend', 'typedef', 'using', 'enum', 'class', 'struct'].includes(primera)) return;
    if (declaracion.includes('(')) {
      const operacion = leerOperacion(declaracion, visibilidad, estatico);
      if (operacion !== undefined) operaciones.push(operacion);
      return;
    }
    declaracion = declaracion.includes('=')
      ? declaracion.slice(0, declaracion.indexOf('='))
      : declaracion;
    const [primeraParte = [], ...resto] = dividirPorComas(declaracion);
    const { nombre, tipo } = nombreYTipo(primeraParte);
    atributos.push({ visibilidad, nombre, tipo, estatico });
    // «int a, b;»: los siguientes repiten el tipo base.
    const tipoBase = unir(primeraParte.slice(0, -1).filter((p) => p !== '*' && p !== '&'));
    for (const parte of resto) {
      const otro = nombreYTipo([tipoBase, ...parte]);
      atributos.push({ visibilidad, nombre: otro.nombre, tipo: otro.tipo, estatico });
    }
  };

  for (let i = inicio; i < fin; i += 1) {
    const pieza = piezas[i] ?? '';
    const vis = VISIBILIDAD[pieza];
    if (vis !== undefined && piezas[i + 1] === ':' && actual.length === 0) {
      visibilidad = vis;
      i += 1;
      continue;
    }
    if (pieza === ';') {
      cerrarDeclaracion();
      continue;
    }
    if (pieza === '{') {
      // Cuerpo en línea de un método: termina la declaración.
      i = cierre(piezas, i, '{', '}');
      if (piezas[i + 1] === ';') i += 1;
      cerrarDeclaracion();
      continue;
    }
    actual.push(pieza);
  }
  return { atributos, operaciones };
}

/** Clases declaradas en el código de un .h. */
export function leerClases(fuente: string): ClaseDeclarada[] {
  const piezas = lexemas(fuente);
  const clases: ClaseDeclarada[] = [];
  let plantilla: string | undefined;

  for (let i = 0; i < piezas.length; i += 1) {
    const pieza = piezas[i];
    if (pieza === 'template' && piezas[i + 1] === '<') {
      const fin = cierre(piezas, i + 1, '<', '>');
      // Solo cuenta si la plantilla es de una clase (no de una función suelta).
      const siguiente = piezas[fin + 1];
      plantilla = siguiente === 'class' || siguiente === 'struct' ? piezas[fin - 1] : undefined;
      i = fin;
      continue;
    }
    if ((pieza === 'class' || pieza === 'struct') && piezas[i + 1] !== undefined) {
      const uso = usoDeClase(piezas, i);
      if (uso.tipo !== 'definicion') {
        if (uso.tipo === 'adelantada') i = uso.fin;
        plantilla = undefined;
        continue;
      }
      const { nombre, apertura } = uso;
      // «: public Base, private Otra»: el último nombre de cada parte.
      const dosPuntos = piezas.indexOf(':', i + 2);
      const bases =
        dosPuntos !== -1 && dosPuntos < apertura
          ? dividirPorComas(piezas.slice(dosPuntos + 1, apertura))
              .map((parte) =>
                parte.filter((p) => !Object.hasOwn(VISIBILIDAD, p) && p !== 'virtual'),
              )
              .map((parte) => unir(parte))
          : [];
      const fin = cierre(piezas, apertura, '{', '}');
      const cuerpo = leerCuerpo(piezas, apertura + 1, fin, pieza === 'class' ? '-' : '+');
      clases.push({ nombre, plantilla, bases, ...cuerpo });
      plantilla = undefined;
      i = fin;
    }
  }
  return clases;
}

/** Función libre declarada (o definida en línea) fuera de toda clase. */
export interface FuncionDeclarada {
  readonly nombre: string;
  readonly parametros: readonly { readonly nombre: string; readonly tipo: string }[];
  readonly retorno: string | undefined;
}

const NO_SON_FUNCIONES = new Set(['typedef', 'using', 'enum', 'friend', 'union']);
/** Un argumento así indica una variable con valor inicial, no una función. */
const ES_VALOR = /^([0-9'"]|true$|false$|NULL$|nullptr$)/;

/**
 * ¿La declaración (sin modificadores) es una función? Descarta variables con
 * paréntesis: «int x = f(3);», «Punto origen(0, 0);» y punteros a función
 * («int (*cmp)(int, int);»).
 */
function esFuncion(declaracion: readonly string[]): boolean {
  const parentesis = declaracion.indexOf('(');
  if (parentesis <= 0) return false;
  if (declaracion.slice(0, parentesis).includes('=')) return false;
  if (declaracion[parentesis + 1] === '*' || declaracion[parentesis + 1] === '&') return false;
  const fin = cierre(declaracion, parentesis, '(', ')');
  return !declaracion.slice(parentesis + 1, fin).some((p) => ES_VALOR.test(p));
}

/**
 * Funciones libres de un .h: las declaraciones con paréntesis que quedan fuera
 * de las clases (se saltan los cuerpos de clases, enumeraciones y funciones en
 * línea). Un `namespace` (también `inline namespace`) y un bloque `extern "C"`
 * se recorren como si su contenido estuviera afuera.
 */
export function leerFunciones(fuente: string): FuncionDeclarada[] {
  const piezas = lexemas(fuente);
  const funciones: FuncionDeclarada[] = [];
  let actual: string[] = [];

  const cerrarDeclaracion = () => {
    const declaracion = actual.filter((p) => !MODIFICADORES.has(p) && p !== 'extern');
    actual = [];
    const primera = declaracion[0];
    if (primera === undefined || NO_SON_FUNCIONES.has(primera)) return;
    if (!esFuncion(declaracion)) return;
    const operacion = leerOperacion(declaracion, '+', false);
    if (operacion !== undefined) {
      const { nombre, parametros, retorno } = operacion;
      funciones.push({ nombre, parametros, retorno });
    }
  };

  for (let i = 0; i < piezas.length; i += 1) {
    const pieza = piezas[i] ?? '';
    if (pieza === 'template' && piezas[i + 1] === '<' && actual.length === 0) {
      // La cabecera de la plantilla no es parte de la firma.
      i = cierre(piezas, i + 1, '<', '>');
      continue;
    }
    if ((pieza === 'class' || pieza === 'struct') && actual.length === 0) {
      // Una clase (o su declaración adelantada) no tiene funciones libres; un
      // «struct Punto» que es parte de un tipo de retorno sigue como siempre.
      const uso = usoDeClase(piezas, i);
      if (uso.tipo === 'adelantada') {
        i = uso.fin;
        continue;
      }
      if (uso.tipo === 'definicion') {
        i = cierre(piezas, uso.apertura, '{', '}');
        if (piezas[i + 1] === ';') i += 1;
        continue;
      }
    }
    if (pieza === 'extern' && (piezas[i + 1] ?? '').startsWith('"')) {
      // extern "C" { … } se recorre por dentro; extern "C" void f(); es una función.
      if (piezas[i + 2] === '{' && actual.length === 0) i += 2;
      else i += 1;
      continue;
    }
    if (pieza === 'namespace' && actual.every((p) => p === 'inline')) {
      actual = [];
      let j = i + 1;
      while (j < piezas.length && piezas[j] !== '{' && piezas[j] !== ';') j += 1;
      i = j;
      continue;
    }
    if (pieza === ';') {
      cerrarDeclaracion();
      continue;
    }
    if (pieza === '{') {
      // Cuerpo de una función en línea, de una enumeración o un inicializador.
      i = cierre(piezas, i, '{', '}');
      if (piezas[i + 1] === ';') i += 1;
      cerrarDeclaracion();
      continue;
    }
    if (pieza === '}' && actual.length === 0) continue; // fin de un namespace
    actual.push(pieza);
  }
  return funciones;
}

/** Firma de una operación; incluye const porque puede haber dos versiones. */
function firma(nombre: string, tipos: readonly string[], consulta: boolean): string {
  return `${nombre}(${tipos.map(normalizarTipo).join(', ')})${consulta ? ' const' : ''}`;
}

function compararClase(meta: ClaseUml, declarada: ClaseDeclarada): string[] {
  const diferencias: string[] = [];
  const en = `${meta.nombre}:`;
  if ((meta.plantilla ?? undefined) !== declarada.plantilla) {
    diferencias.push(
      `${en} la plantilla no coincide (diagrama «${meta.plantilla ?? '-'}», .h «${declarada.plantilla ?? '-'}»).`,
    );
  }

  const atributosH = new Map(declarada.atributos.map((a) => [a.nombre, a]));
  for (const a of meta.atributos) {
    const h = atributosH.get(a.nombre);
    if (h === undefined) {
      diferencias.push(`${en} el .h no declara el atributo «${a.nombre}».`);
      continue;
    }
    atributosH.delete(a.nombre);
    if (h.visibilidad !== a.visibilidad) {
      diferencias.push(
        `${en} el atributo «${a.nombre}» es «${h.visibilidad}» en el .h y «${a.visibilidad}» en el diagrama.`,
      );
    }
    if (h.tipo !== normalizarTipo(a.tipo)) {
      diferencias.push(
        `${en} el atributo «${a.nombre}» es «${h.tipo}» en el .h y «${a.tipo}» en el diagrama.`,
      );
    }
    if (h.estatico !== (a.estatico === true)) {
      diferencias.push(
        `${en} el atributo «${a.nombre}» ${h.estatico ? 'es' : 'no es'} static en el .h y el diagrama dice lo contrario.`,
      );
    }
  }
  for (const nombre of atributosH.keys()) {
    diferencias.push(`${en} el diagrama no muestra el atributo «${nombre}» del .h.`);
  }

  const operacionesH = new Map(
    declarada.operaciones.map((o) => [
      firma(
        o.nombre,
        o.parametros.map((p) => p.tipo),
        o.consulta,
      ),
      o,
    ]),
  );
  for (const o of meta.operaciones) {
    const clave = firma(
      o.nombre,
      o.parametros.map((p) => p.tipo),
      o.consulta === true,
    );
    const h = operacionesH.get(clave);
    if (h === undefined) {
      diferencias.push(`${en} el .h no declara la operación «${clave}».`);
      continue;
    }
    operacionesH.delete(clave);
    if (h.visibilidad !== o.visibilidad) {
      diferencias.push(
        `${en} «${clave}» es «${h.visibilidad}» en el .h y «${o.visibilidad}» en el diagrama.`,
      );
    }
    const retornoMeta = o.retorno === undefined ? undefined : normalizarTipo(o.retorno);
    if (h.retorno !== retornoMeta) {
      diferencias.push(
        `${en} «${clave}» devuelve «${h.retorno ?? '-'}» en el .h y «${o.retorno ?? '-'}» en el diagrama.`,
      );
    }
    if (h.estatico !== (o.estatico === true)) {
      diferencias.push(
        `${en} «${clave}» ${h.estatico ? 'es' : 'no es'} static en el .h y el diagrama dice lo contrario.`,
      );
    }
    if (h.abstracta !== (o.abstracta === true)) {
      diferencias.push(
        `${en} «${clave}» ${h.abstracta ? 'es' : 'no es'} virtual pura en el .h y el diagrama dice lo contrario.`,
      );
    }
    const nombresH = h.parametros.map((p) => p.nombre).join(', ');
    const nombresMeta = o.parametros.map((p) => p.nombre).join(', ');
    if (nombresH !== nombresMeta) {
      diferencias.push(
        `${en} «${clave}» nombra sus parámetros «${nombresH}» en el .h y «${nombresMeta}» en el diagrama.`,
      );
    }
  }
  for (const clave of operacionesH.keys()) {
    diferencias.push(`${en} el diagrama no muestra la operación «${clave}» del .h.`);
  }
  return diferencias;
}

/** ¿El tipo menciona la clase como palabra entera? («Nodo*», «Nodo<T>*» sí; «NodoDoble» no). */
function mencionaClase(tipo: string, clase: string): boolean {
  return lexemas(tipo).includes(clase);
}

/**
 * ¿El atributo guarda exactamente un objeto de la clase? «Nodo» y «const Nodo» sí;
 * «Nodo*», «Nodo[10]», «Nodo&» o una plantilla como «vector<Nodo>» no.
 */
function esPorValor(tipo: string, clase: string): boolean {
  const piezas = lexemas(tipo).filter((p) => p !== 'const');
  return piezas.length === 1 && piezas[0] === clase;
}

const ESTRUCTURALES: ReadonlySet<string> = new Set(RELACIONES_ESTRUCTURALES);
const NOMBRE_TIPO: Readonly<Record<RelacionUml['tipo'], string>> = {
  composicion: 'composición',
  agregacion: 'agregación',
  asociacion: 'asociación',
  dependencia: 'dependencia',
  generalizacion: 'herencia',
};

/**
 * Relaciones estructurales y dependencias contra los .h, en los dos sentidos:
 * - cada atributo de una clase del diagrama cuyo tipo nombra a otra clase del
 *   diagrama (o a sí misma) tiene su composición, agregación o asociación con
 *   ese rol, y un atributo por valor tiene multiplicidad «1»;
 * - una dependencia es un uso en una firma (parámetro o retorno), nunca un
 *   atributo; y todo uso en una firma tiene alguna relación dibujada.
 */
function compararUsos(uml: Uml, declaradas: ReadonlyMap<string, ClaseDeclarada>): string[] {
  const diferencias: string[] = [];
  const enDiagrama = uml.clases.map((c) => c.nombre);
  const relacionadas = (a: string, b: string) =>
    uml.relaciones.some(
      (r) => (r.desde === a && r.hasta === b) || (r.desde === b && r.hasta === a),
    );

  for (const nombre of enDiagrama) {
    const clase = declaradas.get(nombre);
    if (clase === undefined) continue;
    for (const atributo of clase.atributos) {
      for (const otra of enDiagrama.filter((c) => mencionaClase(atributo.tipo, c))) {
        const relacion = uml.relaciones.find(
          (r) =>
            ESTRUCTURALES.has(r.tipo) &&
            r.desde === nombre &&
            r.hasta === otra &&
            r.rol === atributo.nombre,
        );
        if (relacion === undefined) {
          diferencias.push(
            `El diagrama no muestra la relación de «${nombre}» con «${otra}» por el atributo «${atributo.nombre}».`,
          );
        } else if (esPorValor(atributo.tipo, otra) && relacion.multiplicidadHasta !== '1') {
          diferencias.push(
            `«${nombre}» guarda un «${otra}» entero en «${atributo.nombre}»: la multiplicidad es «1», no «${relacion.multiplicidadHasta ?? '-'}».`,
          );
        }
      }
    }
    // Un aviso por clase usada, con la primera operación que la usa.
    const avisadas = new Set<string>();
    for (const operacion of clase.operaciones) {
      const tipos = [...operacion.parametros.map((p) => p.tipo), operacion.retorno ?? ''];
      for (const otra of enDiagrama) {
        if (otra === nombre || !tipos.some((t) => mencionaClase(t, otra))) continue;
        if (!relacionadas(nombre, otra) && !avisadas.has(otra)) {
          avisadas.add(otra);
          diferencias.push(
            `El diagrama no muestra que «${nombre}» usa «${otra}» (en «${operacion.nombre}»): falta una dependencia.`,
          );
        }
      }
    }
  }

  for (const r of uml.relaciones.filter((rel) => rel.tipo === 'dependencia')) {
    const clase = declaradas.get(r.desde);
    if (clase === undefined) continue;
    const atributo = clase.atributos.find((a) => mencionaClase(a.tipo, r.hasta));
    if (atributo !== undefined) {
      diferencias.push(
        `«${r.desde}» guarda a «${r.hasta}» en el atributo «${atributo.nombre}»: es una asociación, agregación o composición, no una dependencia.`,
      );
      continue;
    }
    const usa = clase.operaciones.some((o) =>
      [...o.parametros.map((p) => p.tipo), o.retorno ?? ''].some((t) => mencionaClase(t, r.hasta)),
    );
    if (!usa) {
      diferencias.push(
        `La dependencia de «${r.desde}» con «${r.hasta}» no se ve en el .h: ninguna operación de «${r.desde}» recibe ni devuelve un «${r.hasta}».`,
      );
    }
  }
  return diferencias;
}

/**
 * Las relaciones del diagrama contra los .h: la herencia en los dos sentidos;
 * el rol, que debe ser un atributo de la clase «desde» cuyo tipo nombre a
 * «hasta»; y los usos (atributos y firmas) de compararUsos.
 */
function compararRelaciones(uml: Uml, declaradas: ReadonlyMap<string, ClaseDeclarada>): string[] {
  const diferencias: string[] = [];
  const herencias = uml.relaciones.filter((r) => r.tipo === 'generalizacion');
  for (const r of herencias) {
    const hija = declaradas.get(r.desde);
    if (hija !== undefined && !hija.bases.includes(r.hasta)) {
      diferencias.push(`«${r.desde}» no hereda de «${r.hasta}» en el .h, como dice el diagrama.`);
    }
  }
  const enDiagrama = new Set(uml.clases.map((c) => c.nombre));
  for (const clase of declaradas.values()) {
    for (const base of clase.bases) {
      const dibujada = herencias.some((r) => r.desde === clase.nombre && r.hasta === base);
      if (enDiagrama.has(clase.nombre) && !dibujada) {
        diferencias.push(`El diagrama no muestra que «${clase.nombre}» hereda de «${base}».`);
      }
    }
  }
  const clases = new Map(uml.clases.map((c) => [c.nombre, c]));
  for (const r of uml.relaciones) {
    if (r.rol === undefined) continue;
    const atributo = clases.get(r.desde)?.atributos.find((a) => a.nombre === r.rol);
    if (atributo === undefined || !mencionaClase(atributo.tipo, r.hasta)) {
      diferencias.push(
        `La ${NOMBRE_TIPO[r.tipo]} de «${r.desde}» con «${r.hasta}» usa el rol «${r.rol}», que no es un atributo de «${r.desde}» con tipo «${r.hasta}».`,
      );
    }
  }
  diferencias.push(...compararUsos(uml, declaradas));
  return diferencias;
}

/**
 * Diferencias entre el diagrama y las clases de los .h, en los dos sentidos.
 * Lista vacía: coinciden.
 */
export function compararUml(uml: Uml, declaradas: readonly ClaseDeclarada[]): string[] {
  const diferencias: string[] = [];
  const todas = new Map(declaradas.map((c) => [c.nombre, c]));
  const pendientes = new Map(todas);
  for (const clase of uml.clases) {
    const declarada = pendientes.get(clase.nombre);
    if (declarada === undefined) {
      diferencias.push(`Ningún .h declara la clase «${clase.nombre}» del diagrama.`);
      continue;
    }
    pendientes.delete(clase.nombre);
    diferencias.push(...compararClase(clase, declarada));
  }
  for (const nombre of pendientes.keys()) {
    diferencias.push(`El diagrama no muestra la clase «${nombre}» de los .h.`);
  }
  diferencias.push(...compararRelaciones(uml, todas));
  return diferencias;
}

/**
 * Diagrama y núcleo de examen de un ejercicio contra sus .h (texto de cada uno).
 * Sin diagrama solo si ningún .h declara una clase; cada símbolo del núcleo sin
 * «::» es una clase del diagrama o una función libre declarada en un .h (los de
 * «Clase::miembro» ya los comprueba el esquema contra el diagrama).
 */
export function compararEjercicio(
  meta: { readonly uml?: Uml | undefined; readonly nucleo: readonly string[] },
  fuentesH: readonly string[],
): string[] {
  const clases = fuentesH.flatMap(leerClases);
  const diferencias: string[] = [];
  if (meta.uml === undefined) {
    for (const clase of clases) {
      diferencias.push(
        `El .h declara la clase «${clase.nombre}», pero meta.json no tiene diagrama («uml»): solo un ejercicio sin clases puede ir sin él.`,
      );
    }
  } else {
    diferencias.push(...compararUml(meta.uml, clases));
  }
  // Una clase de un .h que falta en el diagrama ya se informó arriba: no se repite.
  const conocidos = new Set([
    ...(meta.uml?.clases.map((c) => c.nombre) ?? []),
    ...clases.map((c) => c.nombre),
    ...fuentesH.flatMap(leerFunciones).map((f) => f.nombre),
  ]);
  for (const simbolo of meta.nucleo) {
    if (simbolo.includes('::') || conocidos.has(simbolo)) continue;
    diferencias.push(
      `El núcleo de examen nombra «${simbolo}», que no es una clase del diagrama ni una función declarada en un .h.`,
    );
  }
  return diferencias;
}
