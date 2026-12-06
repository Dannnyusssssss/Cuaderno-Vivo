// Geometría del diagrama de clases (notación UML; el formato exacto de
// PowerDesigner queda pendiente de una captura de la clase). Función pura: de
// la parte `uml` de meta.json salen cajas, textos y trazos; el componente Uml
// los pinta como SVG con clases CSS (sin estilos en línea).
//
// Las cajas se colocan en fila, de izquierda a derecha. El ancho se calcula con
// el ancho fijo de la fuente monoespaciada (todo el texto del diagrama es mono).

import type { ClaseUml, OperacionUml, RelacionUml, Uml } from './meta-ejercicio.ts';

/** Medidas en unidades del viewBox (px a tamaño natural). */
export const MEDIDAS = {
  /** Tamaño de letra del diagrama y ancho de un carácter monoespaciado (0,6 em). */
  letra: 14,
  caracter: 8.4,
  linea: 20,
  relleno: 10,
  margen: 24,
  separacion: 140,
  /** Cuánto sale hacia la derecha el lazo de una asociación reflexiva. */
  lazo: 64,
  /** Distancia entre dos relaciones paralelas entre las mismas cajas. */
  paralela: 40,
  /** Alto de cada carril por encima de las cajas (relaciones entre cajas no vecinas). */
  carril: 40,
  /** Distancia entre dos trazos que llegan al borde superior de la misma caja. */
  puerto: 24,
  /** Recuadro del parámetro de plantilla: alto y aire a los lados del texto. */
  plantillaAlto: 24,
  plantillaHolgura: 6,
  /** De la base del texto de la plantilla al borde de abajo de su recuadro. */
  plantillaBase: 7,
} as const;

export interface TextoDiagrama {
  readonly texto: string;
  readonly x: number;
  readonly y: number;
  readonly papel: 'nombre' | 'plantilla' | 'miembro' | 'etiqueta';
  /** «fin»: el texto termina en x (se dibuja hacia la izquierda). Por defecto empieza en x. */
  readonly ancla?: 'fin';
  /** Miembro static: en UML va subrayado. */
  readonly estatico?: true;
}

export interface CajaDiagrama {
  readonly nombre: string;
  readonly x: number;
  readonly y: number;
  readonly ancho: number;
  readonly alto: number;
  /** Alto del encabezado (nombre), relleno con la versión oscura de la tapa de la materia. */
  readonly altoEncabezado: number;
  /** Coordenadas y de las líneas que separan los compartimentos. */
  readonly separadores: readonly number[];
  readonly textos: readonly TextoDiagrama[];
  /**
   * Clase plantilla: el recuadro discontinuo del parámetro, centrado sobre la
   * esquina superior derecha de la caja (DESIGN.md §5, «Plantilla en el diagrama
   * de clases»). Su texto es el de papel «plantilla».
   */
  readonly plantilla?: {
    readonly x: number;
    readonly y: number;
    readonly ancho: number;
    readonly alto: number;
  };
}

export interface TrazoDiagrama {
  readonly tipo: RelacionUml['tipo'];
  /** Datos del atributo d de un <path>. */
  readonly d: string;
  readonly discontinuo: boolean;
  readonly marcadorInicio: 'rombo-lleno' | 'rombo-vacio' | undefined;
  readonly marcadorFin: 'flecha-abierta' | 'triangulo' | undefined;
  readonly etiquetas: readonly TextoDiagrama[];
}

export interface Diagrama {
  readonly ancho: number;
  readonly alto: number;
  readonly cajas: readonly CajaDiagrama[];
  readonly trazos: readonly TrazoDiagrama[];
  /** Texto equivalente para lectores de pantalla. */
  readonly descripcion: string;
}

export function textoAtributo(a: ClaseUml['atributos'][number]): string {
  return `${a.visibilidad} ${a.nombre} : ${a.tipo}`;
}

export function textoOperacion(o: OperacionUml): string {
  const parametros = o.parametros.map((p) => `${p.nombre} : ${p.tipo}`).join(', ');
  const retorno = o.retorno === undefined ? '' : ` : ${o.retorno}`;
  // Sin cursiva disponible (solo JetBrains Mono 400): la propiedad UML entre llaves.
  const abstracta = o.abstracta === true ? ' {abstracta}' : '';
  return `${o.visibilidad} ${o.nombre}(${parametros})${retorno}${abstracta}`;
}

const anchoTexto = (texto: string) => texto.length * MEDIDAS.caracter;
/** Datos de un <path>: órdenes y números separados por espacios. */
const ruta = (partes: readonly (string | number)[]) => partes.map(String).join(' ');
const redondear = (n: number) => Math.round(n * 10) / 10;

function disenarCaja(clase: ClaseUml, x: number, y: number): CajaDiagrama {
  const { linea, relleno, letra } = MEDIDAS;
  const atributos = clase.atributos.map(textoAtributo);
  const operaciones = clase.operaciones.map(textoOperacion);
  const textosAncho = [clase.nombre, ...atributos, ...operaciones];
  const ancho = Math.ceil(Math.max(...textosAncho.map(anchoTexto)) + 2 * relleno);

  const altoEncabezado = linea + relleno;
  // Un compartimento vacío conserva media línea de alto, como en UML.
  const altoSeccion = (n: number) => (n === 0 ? linea / 2 : n * linea) + relleno;
  const yAtributos = y + altoEncabezado;
  const yOperaciones = yAtributos + altoSeccion(atributos.length);
  const alto = altoEncabezado + altoSeccion(atributos.length) + altoSeccion(operaciones.length);

  // Línea base del texto: dentro de su renglón, con margen inferior.
  const base = (inicio: number, i: number) => redondear(inicio + relleno / 2 + i * linea + letra);
  const textos: TextoDiagrama[] = [
    { texto: clase.nombre, x: redondear(x + ancho / 2), y: base(y, 0), papel: 'nombre' },
    ...atributos.map((t, i) => ({
      texto: t,
      x: x + relleno,
      y: base(yAtributos, i),
      papel: 'miembro' as const,
      ...(clase.atributos[i]?.estatico === true ? { estatico: true as const } : {}),
    })),
    ...operaciones.map((t, i) => ({
      texto: t,
      x: x + relleno,
      y: base(yOperaciones, i),
      papel: 'miembro' as const,
      ...(clase.operaciones[i]?.estatico === true ? { estatico: true as const } : {}),
    })),
  ];
  // El parámetro va en un recuadro centrado sobre la esquina superior derecha (UML).
  const plantilla =
    clase.plantilla === undefined
      ? undefined
      : (() => {
          const { plantillaAlto, plantillaHolgura } = MEDIDAS;
          const anchoP = anchoTexto(clase.plantilla) + 2 * plantillaHolgura;
          return {
            x: redondear(x + ancho - anchoP / 2),
            y: y - plantillaAlto / 2,
            ancho: redondear(anchoP),
            alto: plantillaAlto,
          };
        })();
  if (clase.plantilla !== undefined && plantilla !== undefined) {
    textos.push({
      texto: clase.plantilla,
      x: redondear(plantilla.x + plantilla.ancho - MEDIDAS.plantillaHolgura),
      y: plantilla.y + plantilla.alto - MEDIDAS.plantillaBase,
      papel: 'plantilla',
    });
  }
  return {
    nombre: clase.nombre,
    x,
    y,
    ancho,
    alto,
    altoEncabezado,
    separadores: [yAtributos, yOperaciones],
    textos,
    ...(plantilla === undefined ? {} : { plantilla }),
  };
}

function marcadores(
  tipo: RelacionUml['tipo'],
): Pick<TrazoDiagrama, 'discontinuo' | 'marcadorInicio' | 'marcadorFin'> {
  switch (tipo) {
    case 'composicion':
      return { discontinuo: false, marcadorInicio: 'rombo-lleno', marcadorFin: undefined };
    case 'agregacion':
      return { discontinuo: false, marcadorInicio: 'rombo-vacio', marcadorFin: undefined };
    case 'dependencia':
      return { discontinuo: true, marcadorInicio: undefined, marcadorFin: 'flecha-abierta' };
    case 'generalizacion':
      return { discontinuo: false, marcadorInicio: undefined, marcadorFin: 'triangulo' };
    case 'asociacion':
      return { discontinuo: false, marcadorInicio: undefined, marcadorFin: 'flecha-abierta' };
  }
}

/**
 * Etiquetas de una relación entre dos cajas: el rol y la multiplicidad de
 * «hasta» junto a su extremo, la de «desde» junto al suyo; siempre por fuera
 * de las cajas (las cajas se pintan encima de los trazos y las taparían).
 */
function etiquetasDe(
  relacion: RelacionUml,
  xInicio: number,
  xFin: number,
  y: number,
  haciaLaDerecha: boolean,
): TextoDiagrama[] {
  const separacion = 6;
  const junto = (x: number, alLadoIzquierdo: boolean) =>
    alLadoIzquierdo ? { x: x - separacion, ancla: 'fin' as const } : { x: x + separacion };
  const etiquetas: TextoDiagrama[] = [];
  const fin = [relacion.rol, relacion.multiplicidadHasta].filter(
    (t): t is string => t !== undefined,
  );
  fin.forEach((texto, i) => {
    etiquetas.push({
      texto,
      y: y + (i === 0 ? -6 : 16),
      papel: 'etiqueta',
      ...junto(xFin, haciaLaDerecha),
    });
  });
  if (relacion.multiplicidadDesde !== undefined) {
    etiquetas.push({
      texto: relacion.multiplicidadDesde,
      y: y - 6,
      papel: 'etiqueta',
      ...junto(xInicio, !haciaLaDerecha),
    });
  }
  return etiquetas;
}

/** Dónde va cada relación entre dos cajas distintas (lo calcula `planificar`). */
type Ruta =
  | {
      readonly forma: 'recta';
      /** Lugar de esta relación entre las que unen las mismas dos cajas, y cuántas son. */
      readonly paralela: number;
      readonly de: number;
    }
  | {
      readonly forma: 'carril';
      readonly carril: number;
      readonly xInicio: number;
      readonly xFin: number;
    };

/**
 * Las cajas vecinas se unen con una recta (la segunda relación entre las
 * mismas cajas va paralela, más abajo). Las no vecinas suben a un carril propio
 * por encima de todas las cajas, porque una recta cruzaría las del medio; cada
 * trazo que toca el borde superior de una caja usa su propio punto de ese borde.
 */
function planificar(
  relaciones: readonly RelacionUml[],
  orden: ReadonlyMap<string, number>,
  cajas: ReadonlyMap<string, CajaDiagrama>,
): (Ruta | undefined)[] {
  const paralelas = new Map<string, number>();
  const puertos = new Map<string, number[]>();
  let carriles = 0;
  const provisional = relaciones.map((r, i) => {
    const a = orden.get(r.desde);
    const b = orden.get(r.hasta);
    if (a === undefined || b === undefined || a === b) return undefined;
    if (Math.abs(a - b) === 1) {
      const par = [r.desde, r.hasta].sort().join('|');
      const n = paralelas.get(par) ?? 0;
      paralelas.set(par, n + 1);
      return { forma: 'recta' as const, paralela: n, par };
    }
    for (const nombre of [r.desde, r.hasta])
      puertos.set(nombre, [...(puertos.get(nombre) ?? []), i]);
    carriles += 1;
    return { forma: 'carril' as const, carril: carriles - 1, i };
  });
  const xPuerto = (nombre: string, i: number) => {
    const caja = cajas.get(nombre);
    const lista = puertos.get(nombre) ?? [];
    if (caja === undefined) return 0;
    const k = lista.indexOf(i);
    return redondear(caja.x + caja.ancho / 2 + (k - (lista.length - 1) / 2) * MEDIDAS.puerto);
  };
  return provisional.map((p, i) => {
    if (p === undefined) return undefined;
    if (p.forma === 'recta') {
      return { forma: 'recta', paralela: p.paralela, de: paralelas.get(p.par) ?? 1 };
    }
    const r = relaciones[i];
    if (r === undefined) return undefined;
    return {
      forma: 'carril',
      carril: p.carril,
      xInicio: xPuerto(r.desde, i),
      xFin: xPuerto(r.hasta, i),
    };
  });
}

/** Cuántos carriles hacen falta por encima de las cajas. */
function contarCarriles(relaciones: readonly RelacionUml[], orden: ReadonlyMap<string, number>) {
  return relaciones.filter((r) => {
    const a = orden.get(r.desde);
    const b = orden.get(r.hasta);
    return a !== undefined && b !== undefined && Math.abs(a - b) > 1;
  }).length;
}

/** Etiquetas de un trazo que baja al borde superior de las cajas. */
function etiquetasDeCarril(relacion: RelacionUml, xInicio: number, xFin: number, yCajas: number) {
  const separacion = 6;
  const etiquetas: TextoDiagrama[] = [];
  if (relacion.rol !== undefined) {
    etiquetas.push({
      texto: relacion.rol,
      x: xFin + separacion,
      y: yCajas - 24,
      papel: 'etiqueta',
    });
  }
  if (relacion.multiplicidadHasta !== undefined) {
    etiquetas.push({
      texto: relacion.multiplicidadHasta,
      x: xFin + separacion,
      y: yCajas - separacion,
      papel: 'etiqueta',
    });
  }
  if (relacion.multiplicidadDesde !== undefined) {
    etiquetas.push({
      texto: relacion.multiplicidadDesde,
      x: xInicio + separacion,
      y: yCajas - separacion,
      papel: 'etiqueta',
    });
  }
  return etiquetas;
}

function disenarTrazo(
  relacion: RelacionUml,
  cajas: ReadonlyMap<string, CajaDiagrama>,
  plan: Ruta | undefined,
): TrazoDiagrama | undefined {
  const desde = cajas.get(relacion.desde);
  const hasta = cajas.get(relacion.hasta);
  if (desde === undefined || hasta === undefined) return undefined;
  const estilo = marcadores(relacion.tipo);

  if (plan?.forma === 'carril') {
    // Sube desde el borde superior de «desde», cruza por su carril y baja a «hasta».
    const yCajas = Math.min(desde.y, hasta.y);
    const yCarril = yCajas - (plan.carril + 1) * MEDIDAS.carril;
    return {
      tipo: relacion.tipo,
      d: ruta(['M', plan.xInicio, desde.y, 'V', yCarril, 'H', plan.xFin, 'V', hasta.y]),
      ...estilo,
      etiquetas: etiquetasDeCarril(relacion, plan.xInicio, plan.xFin, yCajas),
    };
  }

  if (desde === hasta) {
    // Lazo por la derecha: sale al 30 % del alto y vuelve al 60 %. Las etiquetas
    // empiezan después de la punta de la flecha para no taparla.
    const derecha = desde.x + desde.ancho;
    const y1 = redondear(desde.y + desde.alto * 0.3);
    const y2 = redondear(desde.y + desde.alto * 0.6);
    const afuera = derecha + MEDIDAS.lazo;
    // La punta mide 10 unidades por el grosor del trazo (1,5): unos 15 px.
    const xEtiqueta = derecha + 20;
    const etiquetas: TextoDiagrama[] = [];
    if (relacion.rol !== undefined)
      etiquetas.push({ texto: relacion.rol, x: xEtiqueta, y: y2 - 6, papel: 'etiqueta' });
    if (relacion.multiplicidadHasta !== undefined) {
      etiquetas.push({
        texto: relacion.multiplicidadHasta,
        x: xEtiqueta,
        y: y2 + 16,
        papel: 'etiqueta',
      });
    }
    if (relacion.multiplicidadDesde !== undefined) {
      etiquetas.push({
        texto: relacion.multiplicidadDesde,
        x: xEtiqueta,
        y: y1 - 6,
        papel: 'etiqueta',
      });
    }
    return {
      tipo: relacion.tipo,
      d: ruta(['M', derecha, y1, 'H', afuera, 'V', y2, 'H', derecha]),
      ...estilo,
      etiquetas,
    };
  }

  const haciaLaDerecha = desde.x < hasta.x;
  // La primera, a media altura del encabezado; las paralelas, más abajo (sin salir de la caja más baja).
  // Si no caben a la distancia normal, se reparten en el alto de la caja más baja.
  const paralela = plan?.forma === 'recta' ? plan.paralela : 0;
  const de = plan?.forma === 'recta' ? plan.de : 1;
  const y0 = Math.min(desde.y, hasta.y) + desde.altoEncabezado / 2;
  const fondo = Math.min(desde.y + desde.alto, hasta.y + hasta.alto) - MEDIDAS.relleno;
  const paso = de > 1 ? Math.min(MEDIDAS.paralela, (fondo - y0) / (de - 1)) : 0;
  const y = redondear(y0 + paralela * paso);
  const xInicio = haciaLaDerecha ? desde.x + desde.ancho : desde.x;
  const xFin = haciaLaDerecha ? hasta.x : hasta.x + hasta.ancho;
  return {
    tipo: relacion.tipo,
    d: ruta(['M', xInicio, y, 'H', xFin]),
    ...estilo,
    etiquetas: etiquetasDe(relacion, xInicio, xFin, y, haciaLaDerecha),
  };
}

const NOMBRES_RELACION: Readonly<Record<RelacionUml['tipo'], string>> = {
  composicion: 'se compone de',
  agregacion: 'agrega',
  asociacion: 'se asocia con',
  dependencia: 'depende de',
  generalizacion: 'hereda de',
};

const VISIBILIDAD_EN_PALABRAS = { '+': 'público', '-': 'privado', '#': 'protegido' } as const;

/**
 * Un tipo de C++ dicho con palabras: los lectores de pantalla suelen callar
 * «*», «&» y «[]», y ahí está justo la materia («puntero a Nodo»).
 */
export function tipoEnPalabras(tipo: string): string {
  const t = tipo.trim();
  if (t.endsWith('*')) return `puntero a ${tipoEnPalabras(t.slice(0, -1))}`;
  if (t.endsWith('&')) return `referencia a ${tipoEnPalabras(t.slice(0, -1))}`;
  const arreglo = /^(.*)\[([^\]]*)\]$/.exec(t);
  if (arreglo !== null) {
    const tamano = arreglo[2] === '' ? '' : ` de tamaño ${arreglo[2] ?? ''}`;
    return `arreglo${tamano} de ${tipoEnPalabras(arreglo[1] ?? '')}`;
  }
  return t;
}

function atributoEnPalabras(a: ClaseUml['atributos'][number]): string {
  const estatico = a.estatico === true ? ', static' : '';
  return `${VISIBILIDAD_EN_PALABRAS[a.visibilidad]} ${a.nombre} de tipo ${tipoEnPalabras(a.tipo)}${estatico}`;
}

function operacionEnPalabras(o: OperacionUml, clase: string): string {
  const visibilidad = VISIBILIDAD_EN_PALABRAS[o.visibilidad];
  const nombre =
    o.nombre === clase
      ? `constructor ${o.nombre}`
      : o.nombre === `~${clase}`
        ? `destructor de ${clase}`
        : o.nombre;
  const parametros =
    o.parametros.length === 0
      ? 'sin parámetros'
      : `con ${o.parametros.map((p) => `${p.nombre} de tipo ${tipoEnPalabras(p.tipo)}`).join(' y ')}`;
  const detalles = [
    o.consulta === true ? 'const, no cambia el objeto' : undefined,
    o.estatico === true ? 'static' : undefined,
    o.abstracta === true ? 'abstracta' : undefined,
    o.retorno === undefined ? undefined : `devuelve ${tipoEnPalabras(o.retorno)}`,
  ].filter((d): d is string => d !== undefined);
  return [`${visibilidad} ${nombre} ${parametros}`, ...detalles].join(', ');
}

function describir(uml: Uml): string {
  const clases = uml.clases.map((c) => {
    const generica = c.plantilla === undefined ? '' : `, plantilla de ${c.plantilla}`;
    const atributos =
      c.atributos.length === 0
        ? 'Sin atributos.'
        : `Atributos: ${c.atributos.map(atributoEnPalabras).join('; ')}.`;
    const operaciones =
      c.operaciones.length === 0
        ? 'Sin operaciones.'
        : `Operaciones: ${c.operaciones.map((o) => operacionEnPalabras(o, c.nombre)).join('; ')}.`;
    return `Clase ${c.nombre}${generica}. ${atributos} ${operaciones}`;
  });
  const relaciones = uml.relaciones.map((r) => `${relacionEnPalabras(r)}.`);
  return [...clases, ...relaciones].join(' ');
}

function relacionEnPalabras(r: RelacionUml): string {
  const destino = r.desde === r.hasta ? 'sí misma' : r.hasta;
  const rol = r.rol === undefined ? '' : ` por «${r.rol}»`;
  const multiplicidad =
    r.multiplicidadHasta === undefined ? '' : ` (multiplicidad ${r.multiplicidadHasta})`;
  return `${r.desde} ${NOMBRES_RELACION[r.tipo]} ${destino}${rol}${multiplicidad}`;
}

/** Calcula el diagrama completo de la parte `uml` de un meta.json. */
export function disenarDiagrama(uml: Uml): Diagrama {
  const { margen, separacion, lazo, carril } = MEDIDAS;
  const hayPlantilla = uml.clases.some((c) => c.plantilla !== undefined);
  const orden = new Map(uml.clases.map((c, i) => [c.nombre, i]));
  // Los carriles van encima de las cajas; el recuadro de la plantilla sobresale media altura.
  const y =
    margen +
    contarCarriles(uml.relaciones, orden) * carril +
    (hayPlantilla ? MEDIDAS.plantillaAlto / 2 : 0);

  const cajas: CajaDiagrama[] = [];
  let x = margen;
  for (const clase of uml.clases) {
    const caja = disenarCaja(clase, x, y);
    cajas.push(caja);
    x += caja.ancho + separacion;
  }
  const porNombre = new Map(cajas.map((c) => [c.nombre, c]));
  const plan = planificar(uml.relaciones, orden, porNombre);
  const trazos = uml.relaciones
    .map((r, i) => disenarTrazo(r, porNombre, plan[i]))
    .filter((t): t is TrazoDiagrama => t !== undefined);

  const hayLazo = uml.relaciones.some((r) => r.desde === r.hasta);
  const derecha = Math.max(
    ...cajas.map((c) =>
      Math.max(c.x + c.ancho, c.plantilla ? c.plantilla.x + c.plantilla.ancho : 0),
    ),
  );
  // Espacio extra a la derecha para el lazo y sus etiquetas («0..1», el rol).
  const ancho = Math.ceil(derecha + (hayLazo ? lazo + MEDIDAS.caracter * 6 : 0) + margen);
  const alto = Math.ceil(Math.max(...cajas.map((c) => c.y + c.alto)) + margen);
  return { ancho, alto, cajas, trazos, descripcion: describir(uml) };
}

// --- Partes del diagrama («Estudio» de diagrama, Hito 3.1 D) ---
//
// Cada parte (la clase, cada atributo, cada operación y cada relación) se
// puede elegir para leer su explicación. Su marco (el rectángulo que se
// ilumina) se calcula aquí, en el build: la isla no mide nada.

export type CategoriaParte = 'clase' | 'atributo' | 'operacion' | 'relacion';

export type TipoParteUml =
  'clase' | 'atributo' | 'constructor' | 'destructor' | 'operador' | 'metodo' | RelacionUml['tipo'];

export interface MarcoParte {
  readonly x: number;
  readonly y: number;
  readonly ancho: number;
  readonly alto: number;
}

export interface ParteDiagrama {
  /**
   * Con qué se ancla su explicación: en un atributo o una operación, su clase y
   * el texto que se ve en el diagrama («Nodo | - dato : int»; la clase evita que
   * choquen miembros iguales de dos clases); «clase Nodo»; en una relación,
   * «asociacion Nodo -> Nodo sig». Si el diagrama cambia, el build se detiene.
   */
  readonly clave: string;
  /** Cómo se muestra en la explicación. */
  readonly texto: string;
  readonly categoria: CategoriaParte;
  readonly tipo: TipoParteUml;
  /** El nombre que tiene que aparecer en la línea del .h que la declara. */
  readonly nombre: string;
  /** Para lectores de pantalla («privado dato de tipo int»). */
  readonly enPalabras: string;
  readonly marco: MarcoParte;
  /** Su dibujo: textos de una caja (índices en `caja.textos`) o un trazo. */
  readonly donde:
    { readonly caja: number; readonly textos: readonly number[] } | { readonly trazo: number };
}

/** Puntos de un <path> hecho con `ruta` (solo M, H y V). */
function puntosDe(d: string): { x: number; y: number }[] {
  const partes = d.split(' ');
  const puntos: { x: number; y: number }[] = [];
  let x = 0;
  let y = 0;
  for (let i = 0; i < partes.length; i += 1) {
    const orden = partes[i];
    if (orden === 'M') {
      x = Number(partes[i + 1]);
      y = Number(partes[i + 2]);
      i += 2;
    } else if (orden === 'H') {
      x = Number(partes[i + 1]);
      i += 1;
    } else if (orden === 'V') {
      y = Number(partes[i + 1]);
      i += 1;
    } else {
      throw new Error(`Diagrama: orden de trazo inesperada «${String(orden)}».`);
    }
    puntos.push({ x, y });
  }
  return puntos;
}

/**
 * El marco de un trazo sin pisar las cajas: en el Estudio las relaciones se
 * pintan encima de las cajas (para leerse después de ellas), y un marco
 * iluminado taparía su borde. Por cada caja que solapa, recorta el lado que
 * menos entra (los trazos solo tocan las cajas en su borde: las puntas y los
 * rombos salen hacia fuera). Deja 1,5 de aire para el borde de la caja.
 */
function marcoFueraDeCajas(marco: MarcoParte, cajas: readonly CajaDiagrama[]): MarcoParte {
  const aire = 1.5;
  let { x, y } = marco;
  let derecha = marco.x + marco.ancho;
  let abajo = marco.y + marco.alto;
  for (const c of cajas) {
    const cDerecha = c.x + c.ancho;
    const cAbajo = c.y + c.alto;
    if (x >= cDerecha || derecha <= c.x || y >= cAbajo || abajo <= c.y) continue;
    const entra = [
      { lado: 'izquierda', cuanto: cDerecha - x },
      { lado: 'derecha', cuanto: derecha - c.x },
      { lado: 'arriba', cuanto: cAbajo - y },
      { lado: 'abajo', cuanto: abajo - c.y },
    ].sort((a, b) => a.cuanto - b.cuanto)[0];
    if (entra?.lado === 'izquierda') x = cDerecha + aire;
    else if (entra?.lado === 'derecha') derecha = c.x - aire;
    else if (entra?.lado === 'arriba') y = cAbajo + aire;
    else abajo = c.y - aire;
  }
  // Un marco sin área no se dibuja ni recibe el toque: la parte quedaría sin poder elegirse.
  if (derecha - x <= 0 || abajo - y <= 0)
    throw new Error('Diagrama: el marco de una relación queda tapado por las cajas.');
  return {
    x: redondear(x),
    y: redondear(y),
    ancho: redondear(derecha - x),
    alto: redondear(abajo - y),
  };
}

/** El rectángulo que abarca un trazo, sus puntas y sus etiquetas. */
function marcoDeTrazo(trazo: TrazoDiagrama): MarcoParte {
  const { letra } = MEDIDAS;
  // La punta y el rombo sobresalen del extremo; el texto sube una letra desde su línea base.
  const holgura = 10;
  const xs: number[] = [];
  const ys: number[] = [];
  for (const p of puntosDe(trazo.d)) {
    xs.push(p.x - holgura, p.x + holgura);
    ys.push(p.y - holgura, p.y + holgura);
  }
  for (const e of trazo.etiquetas) {
    const ancho = anchoTexto(e.texto);
    const x0 = e.ancla === 'fin' ? e.x - ancho : e.x;
    xs.push(x0 - 4, x0 + ancho + 4);
    ys.push(e.y - letra - 2, e.y + 6);
  }
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return {
    x: redondear(x),
    y: redondear(y),
    ancho: redondear(Math.max(...xs) - x),
    alto: redondear(Math.max(...ys) - y),
  };
}

function tipoDeOperacion(o: OperacionUml, clase: string): TipoParteUml {
  if (o.nombre === clase) return 'constructor';
  if (o.nombre === `~${clase}`) return 'destructor';
  if (o.nombre.startsWith('operator')) return 'operador';
  return 'metodo';
}

/**
 * Las partes del diagrama en orden de recorrido: por cada clase, la clase, sus
 * atributos y sus operaciones; después, las relaciones.
 */
export function partesDeDiagrama(uml: Uml, diagrama: Diagrama): ParteDiagrama[] {
  const { linea, relleno } = MEDIDAS;
  if (
    diagrama.cajas.length !== uml.clases.length ||
    diagrama.trazos.length !== uml.relaciones.length
  )
    throw new Error('Diagrama: las cajas o los trazos no corresponden a la parte «uml».');
  // El marco de un renglón queda dentro del borde de la caja (1,5) con su propio borde (2).
  const dentro = 2;
  const renglon = (caja: CajaDiagrama, inicio: number, i: number): MarcoParte => ({
    x: caja.x + dentro,
    y: redondear(inicio + relleno / 2 + i * linea),
    ancho: redondear(caja.ancho - 2 * dentro),
    alto: linea,
  });

  const partes: ParteDiagrama[] = [];
  uml.clases.forEach((clase, k) => {
    const caja = diagrama.cajas[k];
    if (caja === undefined) return;
    const [yAtributos = caja.y, yOperaciones = caja.y] = caja.separadores;
    const nAtributos = clase.atributos.length;
    const nOperaciones = clase.operaciones.length;
    // Textos de la caja: el nombre, los atributos, las operaciones y, al final, la plantilla.
    const plantilla = clase.plantilla === undefined ? [] : [1 + nAtributos + nOperaciones];
    partes.push({
      clave: `clase ${clase.nombre}`,
      texto: clase.plantilla === undefined ? clase.nombre : `${clase.nombre}<${clase.plantilla}>`,
      categoria: 'clase',
      tipo: 'clase',
      nombre: clase.nombre,
      enPalabras: clase.nombre,
      // Con plantilla, el marco crece hasta cubrir el recuadro que va sobre la esquina.
      marco: ((): MarcoParte => {
        const p = caja.plantilla;
        const arriba = p === undefined ? caja.y + dentro : p.y;
        const derecha = p === undefined ? caja.x + caja.ancho - dentro : p.x + p.ancho;
        return {
          x: caja.x + dentro,
          y: redondear(arriba),
          ancho: redondear(derecha - caja.x - dentro),
          alto: redondear(caja.y + caja.altoEncabezado - dentro - arriba),
        };
      })(),
      donde: { caja: k, textos: [0, ...plantilla] },
    });
    clase.atributos.forEach((a, i) => {
      const texto = textoAtributo(a);
      partes.push({
        clave: `${clase.nombre} | ${texto}`,
        texto,
        categoria: 'atributo',
        tipo: 'atributo',
        nombre: a.nombre,
        enPalabras: atributoEnPalabras(a),
        marco: renglon(caja, yAtributos, i),
        donde: { caja: k, textos: [1 + i] },
      });
    });
    clase.operaciones.forEach((o, i) => {
      const texto = textoOperacion(o);
      partes.push({
        clave: `${clase.nombre} | ${texto}`,
        texto,
        categoria: 'operacion',
        tipo: tipoDeOperacion(o, clase.nombre),
        nombre: o.nombre,
        enPalabras: operacionEnPalabras(o, clase.nombre),
        marco: renglon(caja, yOperaciones, i),
        donde: { caja: k, textos: [1 + nAtributos + i] },
      });
    });
  });
  uml.relaciones.forEach((r, i) => {
    const trazo = diagrama.trazos[i];
    if (trazo === undefined) return;
    const rol = r.rol === undefined ? '' : ` ${r.rol}`;
    const extremos = [r.rol, r.multiplicidadHasta].filter((t) => t !== undefined).join(' ');
    partes.push({
      clave: `${r.tipo} ${r.desde} -> ${r.hasta}${rol}`,
      texto: `${r.desde} → ${r.hasta}${extremos === '' ? '' : ` (${extremos})`}`,
      categoria: 'relacion',
      tipo: r.tipo,
      // En una relación estructural, el .h la declara con el atributo del rol.
      nombre: r.rol ?? r.hasta,
      enPalabras: relacionEnPalabras(r),
      marco: marcoFueraDeCajas(marcoDeTrazo(trazo), diagrama.cajas),
      donde: { trazo: i },
    });
  });
  const claves = new Set<string>();
  for (const p of partes) {
    if (claves.has(p.clave)) throw new Error(`Diagrama: la parte «${p.clave}» está repetida.`);
    claves.add(p.clave);
  }
  return partes;
}
