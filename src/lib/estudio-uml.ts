// «Estudio» de diagrama (DESIGN.md §5, Hito 3.1 D): el diagrama de clases de un
// ejercicio fijo a la izquierda y, a su lado, la explicación de la parte
// elegida. Lógica pura del build, como la del Estudio de código (estudio.ts):
//
// - Cada parte del diagrama (la clase, cada atributo, cada operación y cada
//   relación) tiene exactamente una explicación; se recorren en el orden del
//   diagrama: clase → atributos → operaciones → relaciones.
// - Cada explicación se ancla al texto de su parte y a las líneas del .h que la
//   declaran (con su texto): si el diagrama o el .h cambian, el build se detiene.
// - Se pueden agrupar partes repetitivas de la misma clase y categoría (los
//   get, los set); la clase y cada relación van siempre solas.
// - «Más teoría» empieza siempre por el puente al .h («En Nodo.h»), que sale de
//   las líneas ancladas: la firma exacta, no una copia escrita a mano.

import {
  disenarDiagrama,
  partesDeDiagrama,
  type Diagrama,
  type ParteDiagrama,
  type TipoParteUml,
} from './diagrama-clases.ts';
import { leerArchivo, leerMeta } from './ejercicios-cpp.ts';
import {
  type Apartado,
  type EntradaEstudio,
  esLineaDeCodigo,
  type LineaAnclada,
  normalizarLinea,
  type Segmento,
  textosDeEntrada,
  TOPES_ESTUDIO,
} from './estudio.ts';

export interface TramoUml {
  /** Claves de las partes (`ParteDiagrama.clave`), en el orden del diagrama. */
  readonly partes: readonly string[];
  /** Líneas del .h que las declaran, con su texto (puente UML ↔ .h). */
  readonly h: readonly LineaAnclada[];
  /** Qué es, en una o dos frases (≤ 200 caracteres). */
  readonly corta: string;
  readonly mas?: Readonly<Partial<Record<Apartado, string>>>;
}

export interface DefinicionEstudioUml {
  readonly artefacto: 'uml';
  /** Ruta del ejercicio dentro de cpp/ (su meta.json trae el diagrama). */
  readonly ejercicio: string;
  /** El .h que declara las clases del diagrama. */
  readonly archivo: string;
  readonly tramos: readonly TramoUml[];
}

export interface EstudioUmlPreparado {
  readonly archivo: string;
  /** Nombres de las clases, separados por comas. */
  readonly clases: string;
  readonly diagrama: Diagrama;
  readonly partes: readonly ParteDiagrama[];
  /** El tramo de cada parte, en el orden de `partes`. */
  readonly tramoDeParte: readonly number[];
  /** Nombre accesible de cada tramo, cuando su parte se vuelve botón. */
  readonly etiquetas: readonly string[];
  readonly entradas: readonly EntradaEstudio[];
}

const NOMBRE_TIPO_UML: Readonly<Record<TipoParteUml, readonly [string, string]>> = {
  clase: ['Clase', 'Clases'],
  atributo: ['Atributo', 'Atributos'],
  constructor: ['Constructor', 'Constructores'],
  destructor: ['Destructor', 'Destructores'],
  operador: ['Operador', 'Operadores'],
  metodo: ['Método', 'Métodos'],
  asociacion: ['Asociación', 'Asociaciones'],
  composicion: ['Composición', 'Composiciones'],
  agregacion: ['Agregación', 'Agregaciones'],
  dependencia: ['Dependencia', 'Dependencias'],
  generalizacion: ['Herencia', 'Herencias'],
};

/** «Atributo», «Métodos»; partes de varios tipos de operación: «Operaciones». */
export function tipoDeTramo(partes: readonly ParteDiagrama[]): string {
  const tipos = new Set(partes.map((p) => p.tipo));
  const [tipo] = tipos;
  if (tipo === undefined) return '';
  if (tipos.size > 1) return 'Operaciones';
  return NOMBRE_TIPO_UML[tipo][partes.length === 1 ? 0 : 1];
}

/** Un texto como expresión regular literal («operator=» → «operator=», «~A» → «~A»). */
const literal = (texto: string): string => texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * ¿La línea del .h declara la parte? No basta con que aparezca el nombre: cada
 * parte tiene su forma (si no, un constructor pasaría con `Nodo* sig;`).
 * - Clase: `class Nodo` o `struct Nodo`.
 * - Atributo (y el rol de una relación estructural): el nombre, sin `(` detrás.
 * - Constructor y método: el nombre seguido de `(` (el constructor, sin `~` delante).
 * - Destructor y operador: su texto (`~Arreglo`, `operator=`) seguido de `(`.
 * - Herencia: `: public Base` (o protected, private, o sin especificar).
 * - Dependencia: el nombre de la clase usada, en una firma.
 */
export function lineaNombraParte(linea: string, parte: ParteDiagrama): boolean {
  const n = literal(parte.nombre);
  const forma = ((): string => {
    switch (parte.tipo) {
      case 'clase':
        return `\\b(?:class|struct)\\s+${n}\\b`;
      case 'atributo':
      case 'asociacion':
      case 'composicion':
      case 'agregacion':
        return `\\b${n}\\b(?!\\s*\\()`;
      case 'constructor':
        return `(?<![~\\w])${n}\\s*\\(`;
      case 'metodo':
        return `\\b${n}\\s*\\(`;
      case 'destructor':
      case 'operador':
        return `${n}\\s*\\(`;
      case 'generalizacion':
        return `:\\s*(?:(?:public|protected|private)\\s+)?${n}\\b`;
      case 'dependencia':
        return `\\b${n}\\b`;
    }
  })();
  return new RegExp(forma).test(linea);
}

/**
 * Nombre accesible del botón de un tramo: el texto visible de cada parte (WCAG
 * 2.5.3: quien usa control por voz dice lo que ve) y, entre paréntesis, su
 * lectura en palabras, porque muchos lectores callan «*» y «&» («puntero a»).
 */
export function etiquetaDeTramo(tipo: string, partes: readonly ParteDiagrama[]): string {
  const leida = (p: ParteDiagrama) =>
    p.enPalabras === p.texto ? p.texto : `${p.texto} (${p.enPalabras})`;
  return `${tipo}: ${partes.map(leida).join('; ')}`;
}

/** El puente al .h: «Línea 6: `private:` · línea 7: `int dato;`». */
function puenteAlH(lineas: readonly { n: number; texto: string }[]): Segmento[] {
  return lineas.flatMap(({ n, texto }, i) => [
    { texto: `${i === 0 ? 'Línea' : ' · línea'} ${String(n)}: `, codigo: false },
    { texto, codigo: true },
  ]);
}

/**
 * Prepara un Estudio de diagrama: el diagrama, sus partes con su tramo y una
 * entrada por tramo. Lanza un Error con el motivo si algo no cuadra: el build
 * se detiene.
 */
export function prepararEstudioUml(def: DefinicionEstudioUml, id: string): EstudioUmlPreparado {
  const en = `Estudio «${id}», diagrama de ${def.ejercicio}`;
  const meta = leerMeta(def.ejercicio);
  if (meta.uml === undefined) throw new Error(`${en}: el ejercicio no tiene diagrama de clases.`);
  if (!def.archivo.endsWith('.h')) throw new Error(`${en}: el puente va a un .h.`);
  const fuente = leerArchivo(def.ejercicio, def.archivo).replace(/\n$/, '').split('\n');
  const diagrama = disenarDiagrama(meta.uml);
  const partes = partesDeDiagrama(meta.uml, diagrama);
  const indiceDe = new Map(partes.map((p, i) => [p.clave, i]));
  if (def.tramos.length === 0 || def.tramos.length > TOPES_ESTUDIO.tramos)
    throw new Error(`${en}: entre 1 y ${String(TOPES_ESTUDIO.tramos)} tramos.`);

  const tramoDeParte: (number | undefined)[] = partes.map(() => undefined);
  let primeraAnterior = -1;
  const etiquetas: string[] = [];
  const entradas = def.tramos.map((t, indice): EntradaEstudio => {
    const donde = `${en}, tramo ${String(indice + 1)}`;
    if (t.partes.length === 0) throw new Error(`${donde}: sin partes.`);
    let previa = -1;
    const suyas = t.partes.map((clave) => {
      const i = indiceDe.get(clave);
      const parte = i === undefined ? undefined : partes[i];
      if (i === undefined || parte === undefined)
        throw new Error(
          `${donde}: la parte «${clave}» no está en el diagrama. Revisa su explicación.`,
        );
      if (tramoDeParte[i] !== undefined)
        throw new Error(`${donde}: la parte «${clave}» ya está en otro tramo.`);
      if (i <= previa)
        throw new Error(`${donde}: las partes van en el orden del diagrama y sin repetirse.`);
      // Seguidas: si no, ↑ ↓ saltarían por el diagrama de un renglón a otro lejano.
      if (previa >= 0 && i !== previa + 1)
        throw new Error(`${donde}: las partes de un tramo van seguidas en el diagrama.`);
      previa = i;
      tramoDeParte[i] = indice;
      return parte;
    });
    const [primera] = suyas;
    if (primera === undefined) throw new Error(`${donde}: sin partes.`);
    if (
      suyas.length > 1 &&
      suyas.some((p) => p.categoria === 'clase' || p.categoria === 'relacion')
    )
      throw new Error(`${donde}: la clase y cada relación van solas.`);
    if (suyas.some((p) => p.categoria !== primera.categoria))
      throw new Error(`${donde}: solo se agrupan partes de la misma categoría.`);
    if (
      suyas.some(
        (p) => 'caja' in p.donde && 'caja' in primera.donde && p.donde.caja !== primera.donde.caja,
      )
    )
      throw new Error(`${donde}: solo se agrupan partes de la misma clase.`);
    const inicio = indiceDe.get(primera.clave) ?? 0;
    if (inicio <= primeraAnterior)
      throw new Error(`${donde}: los tramos van en el orden del diagrama (por su primera parte).`);
    primeraAnterior = inicio;

    // El puente al .h: cada línea existe, conserva su texto y tiene código.
    if (t.h.length === 0 || t.h.length > TOPES_ESTUDIO.lineasPorTramo)
      throw new Error(
        `${donde}: entre 1 y ${String(TOPES_ESTUDIO.lineasPorTramo)} líneas del ${def.archivo}.`,
      );
    let lineaPrevia = 0;
    const lineas = t.h.map(({ n, texto }) => {
      const original = fuente[n - 1];
      if (!Number.isSafeInteger(n) || original === undefined)
        throw new Error(`${donde}: la línea ${String(n)} de ${def.archivo} no existe.`);
      if (n <= lineaPrevia) throw new Error(`${donde}: las líneas van en orden y sin repetirse.`);
      lineaPrevia = n;
      if (normalizarLinea(original) !== texto)
        throw new Error(
          `${donde}: la línea ${String(n)} de ${def.archivo} cambió (se esperaba «${texto}» y hay «${normalizarLinea(original)}»). Revisa su explicación.`,
        );
      if (!esLineaDeCodigo(original))
        throw new Error(`${donde}: la línea ${String(n)} de ${def.archivo} no tiene código.`);
      return { n, texto: original.trim() };
    });
    for (const p of suyas) {
      if (!lineas.some((l) => lineaNombraParte(l.texto, p)))
        throw new Error(
          `${donde}: ninguna de sus líneas de ${def.archivo} declara «${p.nombre}» (${p.clave}).`,
        );
    }

    const tipo = tipoDeTramo(suyas);
    etiquetas.push(etiquetaDeTramo(tipo, suyas));
    const { corta, mas } = textosDeEntrada(t, donde);
    return {
      indice,
      referencia: suyas.map((p) => p.texto).join(' · '),
      tipo,
      lineas: lineas.map((l) => l.n),
      corta,
      mas: [{ titulo: `En ${def.archivo}`, texto: puenteAlH(lineas) }, ...mas],
    };
  });

  const sinExplicar = partes.filter((_, i) => tramoDeParte[i] === undefined);
  if (sinExplicar.length > 0)
    throw new Error(
      `${en}: sin explicación: ${sinExplicar.map((p) => `«${p.clave}»`).join(', ')}.`,
    );

  return {
    archivo: def.archivo,
    clases: meta.uml.clases.map((c) => c.nombre).join(', '),
    diagrama,
    partes,
    // Ya se comprobó que toda parte tiene tramo: un hueco aquí sería un error del propio código.
    tramoDeParte: tramoDeParte.map((t, i) => {
      if (t === undefined) throw new Error(`${en}: la parte ${String(i)} quedó sin tramo.`);
      return t;
    }),
    etiquetas,
    entradas,
  };
}
