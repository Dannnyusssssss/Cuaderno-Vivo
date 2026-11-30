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
  if (clase.plantilla !== undefined) {
    textos.push({
      texto: clase.plantilla,
      x: x + ancho - relleno / 2,
      y: y - relleno / 2,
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

function disenarTrazo(
  relacion: RelacionUml,
  cajas: ReadonlyMap<string, CajaDiagrama>,
): TrazoDiagrama | undefined {
  const desde = cajas.get(relacion.desde);
  const hasta = cajas.get(relacion.hasta);
  if (desde === undefined || hasta === undefined) return undefined;
  const estilo = marcadores(relacion.tipo);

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
  const y = redondear(Math.min(desde.y, hasta.y) + desde.altoEncabezado / 2);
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
    o.consulta === true ? 'consulta (const)' : undefined,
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
  const relaciones = uml.relaciones.map((r) => {
    const destino = r.desde === r.hasta ? 'sí misma' : r.hasta;
    const rol = r.rol === undefined ? '' : ` por «${r.rol}»`;
    const multiplicidad =
      r.multiplicidadHasta === undefined ? '' : ` (multiplicidad ${r.multiplicidadHasta})`;
    return `${r.desde} ${NOMBRES_RELACION[r.tipo]} ${destino}${rol}${multiplicidad}.`;
  });
  return [...clases, ...relaciones].join(' ');
}

/** Calcula el diagrama completo de la parte `uml` de un meta.json. */
export function disenarDiagrama(uml: Uml): Diagrama {
  const { margen, separacion, lazo, relleno } = MEDIDAS;
  const hayPlantilla = uml.clases.some((c) => c.plantilla !== undefined);
  const y = margen + (hayPlantilla ? relleno : 0);

  const cajas: CajaDiagrama[] = [];
  let x = margen;
  for (const clase of uml.clases) {
    const caja = disenarCaja(clase, x, y);
    cajas.push(caja);
    x += caja.ancho + separacion;
  }
  const porNombre = new Map(cajas.map((c) => [c.nombre, c]));
  const trazos = uml.relaciones
    .map((r) => disenarTrazo(r, porNombre))
    .filter((t): t is TrazoDiagrama => t !== undefined);

  const hayLazo = uml.relaciones.some((r) => r.desde === r.hasta);
  const derecha = Math.max(...cajas.map((c) => c.x + c.ancho));
  // Espacio extra a la derecha para el lazo y sus etiquetas («0..1», el rol).
  const ancho = Math.ceil(derecha + (hayLazo ? lazo + MEDIDAS.caracter * 6 : 0) + margen);
  const alto = Math.ceil(Math.max(...cajas.map((c) => c.y + c.alto)) + margen);
  return { ancho, alto, cajas, trazos, descripcion: describir(uml) };
}
