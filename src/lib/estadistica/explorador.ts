// Explorador de distribuciones (bloque vivo de la unidad 1.2): lógica pura, sin
// DOM. La usan el componente (en el build) y la isla (en el navegador), así el
// primer pintado y el recálculo dan lo mismo.
//   - leerNumero: borde de validación de cada campo (coma o punto, con topes);
//   - calcular: la probabilidad pedida, μ, σ² y σ, y la llamada de R equivalente
//     (check:r la evalúa en R y la compara);
//   - planExplorador: las barras o el área bajo la curva como nodos SVG.

import {
  CATALOGO,
  ErrorDeCampo,
  parametrosValidos,
  puntosDeGrafico,
  type NombreDistribucion,
} from './distribuciones.ts';
import { literal } from './entrada-datos.ts';
import { escalaLineal, f, formatoNumero, limpiar, marcasEje } from './graficos.ts';
import { conTitulo, nodo, type NodoSvg } from './nodo-svg.ts';

export const EVENTOS = ['menor', 'mayor', 'entre', 'igual'] as const;
export type Evento = (typeof EVENTOS)[number];

export const ROTULO_EVENTO: Readonly<Record<Evento, string>> = {
  menor: 'P(X ≤ b)',
  mayor: 'P(X ≥ a)',
  entre: 'P(a ≤ X ≤ b)',
  igual: 'P(X = a)',
};

/** Qué extremos usa cada evento. */
export const USA: Readonly<Record<Evento, { readonly a: boolean; readonly b: boolean }>> = {
  menor: { a: false, b: true },
  mayor: { a: true, b: false },
  entre: { a: true, b: true },
  igual: { a: true, b: false },
};

/** Tope de a y b en valor absoluto (en una discreta, además, enteros desde 0). */
export const EXTREMO_MAXIMO = 1_000_000;
export const EXTREMO_DISCRETO_MAXIMO = 1000;

export const esEvento = (valor: unknown): valor is Evento =>
  typeof valor === 'string' && (EVENTOS as readonly string[]).includes(valor);

const NUMERO = /^[+\-−]?\d{1,9}(?:[.,]\d{1,9})?$/;

/** Un campo del lector como número (coma o punto decimal), o null si no lo es. */
export function leerNumero(texto: unknown): number | null {
  if (typeof texto !== 'string' || texto.length > 40) return null;
  const limpio = texto.trim();
  if (!NUMERO.test(limpio)) return null;
  return Number(limpio.replace('−', '-').replace(',', '.'));
}

/** Un número como lo escribe el campo: con coma decimal. */
export const escribirNumero = (valor: number): string => literal(valor).replace('.', ',');

export interface Consulta {
  readonly distribucion: NombreDistribucion;
  readonly parametros: readonly number[];
  readonly evento: Evento;
  readonly a: number;
  readonly b: number;
}

export interface Calculo {
  readonly consulta: Consulta;
  readonly probabilidad: number;
  readonly media: number;
  readonly varianza: number;
  readonly desviacion: number;
  /** Ningún valor posible de X cumple el evento: la probabilidad es 0 exacto. */
  readonly imposible: boolean;
  /** Todos los valores posibles de X lo cumplen: la probabilidad es 1 exacto. */
  readonly seguro: boolean;
  /** La expresión de R que da la probabilidad. */
  readonly expresionR: string;
}

function extremo(valor: number, nombre: 'a' | 'b', discreta: boolean): number {
  if (!Number.isFinite(valor)) throw new ErrorDeCampo(`${nombre} debe ser un número.`, nombre);
  if (discreta) {
    if (!Number.isInteger(valor) || valor < 0 || valor > EXTREMO_DISCRETO_MAXIMO) {
      throw new ErrorDeCampo(
        `${nombre} debe ser un entero de 0 a ${String(EXTREMO_DISCRETO_MAXIMO)}: X es discreta.`,
        nombre,
      );
    }
  } else if (Math.abs(valor) > EXTREMO_MAXIMO) {
    throw new ErrorDeCampo(`${nombre} debe estar entre −1000000 y 1000000.`, nombre);
  }
  return valor;
}

/** ¿El evento no puede ocurrir, u ocurre siempre? Sale del soporte, no de la cuenta redondeada. */
function certeza(
  consulta: Consulta,
  [primero, ultimo]: readonly [number, number],
  discreta: boolean,
): { imposible: boolean; seguro: boolean } {
  const { evento, a, b } = consulta;
  const desde = evento === 'menor' ? -Infinity : a;
  const hasta = evento === 'menor' || evento === 'entre' ? b : evento === 'igual' ? a : Infinity;
  const fuera = desde > ultimo || hasta < primero;
  const sinArea = Math.max(desde, primero) >= Math.min(hasta, ultimo);
  return {
    imposible: fuera || (!discreta && sinArea),
    seguro: desde <= primero && hasta >= ultimo,
  };
}

/** Calcula la consulta. Lanza un RangeError con un mensaje para el lector. */
export function calcular(consulta: Consulta): Calculo {
  const d = CATALOGO[consulta.distribucion];
  const p = parametrosValidos(consulta.distribucion, consulta.parametros);
  const discreta = d.tipo === 'discreta';
  const usa = USA[consulta.evento];
  const a = usa.a ? extremo(consulta.a, 'a', discreta) : consulta.a;
  const b = usa.b ? extremo(consulta.b, 'b', discreta) : consulta.b;
  if (consulta.evento === 'entre' && a > b) {
    throw new ErrorDeCampo('a no puede ser mayor que b.', 'a');
  }

  // En una discreta, P(X ≥ a) = 1 − P(X ≤ a − 1); en una continua, el extremo no pesa.
  const antesDeA = discreta ? a - 1 : a;
  const args = d.argumentosR(p);
  const acumulada = (q: number) => `p${d.sufijoR}(${literal(q)}, ${args})`;
  let probabilidad: number;
  let expresionR: string;
  switch (consulta.evento) {
    case 'menor':
      probabilidad = d.F(b, p, true);
      expresionR = acumulada(b);
      break;
    case 'mayor':
      probabilidad = d.F(antesDeA, p, false);
      expresionR = `1 - ${acumulada(antesDeA)}`;
      break;
    case 'entre':
      // Pasada la mediana se restan las colas de la derecha: dos acumuladas casi
      // iguales a 1 se anularían y una probabilidad pequeña saldría 0.
      probabilidad =
        d.F(antesDeA, p, true) > 0.5
          ? d.F(antesDeA, p, false) - d.F(b, p, false)
          : d.F(b, p, true) - d.F(antesDeA, p, true);
      expresionR = `${acumulada(b)} - ${acumulada(antesDeA)}`;
      break;
    case 'igual':
      probabilidad = discreta ? d.f(a, p) : 0;
      expresionR = discreta ? `d${d.sufijoR}(${literal(a)}, ${args})` : '0';
      break;
  }
  const varianza = d.varianza(p);
  return {
    consulta: { ...consulta, parametros: p, a, b },
    probabilidad: Math.min(1, Math.max(0, probabilidad)),
    media: d.media(p),
    varianza,
    desviacion: Math.sqrt(varianza),
    ...certeza({ ...consulta, a, b }, d.soporte(p), discreta),
    expresionR,
  };
}

/** El código R que ve el lector: la expresión y, si hace falta, su aviso. */
export function codigoExplorador(c: Calculo): string {
  const { evento, distribucion } = c.consulta;
  const discreta = CATALOGO[distribucion].tipo === 'discreta';
  if (evento === 'igual' && !discreta) {
    return '# En una continua, un solo punto no tiene área:\n0';
  }
  if ((evento === 'mayor' || evento === 'entre') && discreta) {
    return `# Discreta: se resta hasta a - 1 para no perder P(X = a)\n${c.expresionR}`;
  }
  return c.expresionR;
}

/**
 * Probabilidad con 4 decimales; si es menor que lo que se ve, lo dice. Solo escribe
 * 0 o 1 cuando lo son de verdad: la cuenta también da 0 o 1 en una cola lejana.
 */
export function textoProbabilidad(p: number, imposible = p === 0, seguro = p === 1): string {
  if (p < 0.00005 && !imposible) return 'menor que 0,0001';
  if (p > 0.99995 && !seguro) return 'mayor que 0,9999';
  return formatoNumero(p, 4);
}

/** Decimal con coma, sin notación científica ni ceros de más («0,000001»). */
function decimal(valor: number, decimales: number): string {
  const texto = limpiar(valor).toFixed(Math.min(20, decimales));
  const corto = texto.includes('.') ? texto.replace(/\.?0+$/, '') : texto;
  return (corto === '-0' ? '0' : corto).replace('-', '−').replace('.', ',');
}

/** Cuatro decimales, o cuatro cifras significativas si el valor es más pequeño. */
export function textoMedida(valor: number): string {
  const orden = valor === 0 ? 0 : Math.floor(Math.log10(Math.abs(valor)));
  return decimal(valor, Math.max(4, 3 - orden));
}

/** Decimales con los que se distinguen dos valores separados por ese paso. */
const decimalesDe = (paso: number): number =>
  paso > 0 ? Math.max(0, Math.ceil(-Math.log10(paso) - 1e-9)) + 1 : 4;

const EXPONENTES = '⁰¹²³⁴⁵⁶⁷⁸⁹';

/** Las marcas de un eje como textos distintos entre sí; las muy pequeñas, por potencias de 10. */
export function textosDeMarcas(marcas: readonly number[]): string[] {
  const paso = Math.abs((marcas[1] ?? 0) - (marcas[0] ?? 0));
  const mayor = Math.max(...marcas.map(Math.abs));
  if (mayor > 0 && mayor < 0.001) {
    const orden = Math.floor(Math.log10(mayor) + 1e-9);
    const exponente = String(-orden).replace(/\d/g, (c) => EXPONENTES[Number(c)] ?? '');
    return marcas.map((m) => (m === 0 ? '0' : `${decimal(m / 10 ** orden, 2)}·10⁻${exponente}`));
  }
  return marcas.map((m) => decimal(m, decimalesDe(paso)));
}

function eventoEscrito(c: Calculo): string {
  const { evento } = c.consulta;
  const a = decimal(c.consulta.a, 9);
  const b = decimal(c.consulta.b, 9);
  if (evento === 'menor') return `P(X ≤ ${b})`;
  if (evento === 'mayor') return `P(X ≥ ${a})`;
  if (evento === 'entre') return `P(${a} ≤ X ≤ ${b})`;
  return `P(X = ${a})`;
}

/** Lo que se muestra (clave del dato → texto). */
export function textosExplorador(c: Calculo): Readonly<Record<string, string>> {
  const p = textoProbabilidad(c.probabilidad, c.imposible, c.seguro);
  const exacta = /^[01]?,?\d*$/.test(p);
  return {
    probabilidad: exacta
      ? `${eventoEscrito(c)} = ${p} (${formatoNumero(c.probabilidad * 100, 2)} %)`
      : `${eventoEscrito(c)}: ${p}`,
    media: textoMedida(c.media),
    varianza: textoMedida(c.varianza),
    desviacion: textoMedida(c.desviacion),
    nota: CATALOGO[c.consulta.distribucion].nota,
  };
}

// ---------------------------------------------------------------------------
// Gráfico

export const LIENZO_EXPLORADOR = { ancho: 360, alto: 210 } as const;
const IZQUIERDA = 46;
const DERECHA = 14;
const ARRIBA = 14;
const BASE = LIENZO_EXPLORADOR.alto - 28;
/** Ancho aproximado de una cifra de los rótulos (14 px), en unidades del lienzo. */
const ANCHO_DE_CIFRA = 8.5;

/** ¿El valor x está en el evento? */
function enEvento(x: number, { evento, a, b }: Consulta): boolean {
  if (evento === 'menor') return x <= b;
  if (evento === 'mayor') return x >= a;
  if (evento === 'entre') return x >= a && x <= b;
  return x === a;
}

function ejes(
  marcasX: readonly number[],
  x: (v: number) => number,
  marcasY: readonly number[],
  y: (v: number) => number,
): NodoSvg {
  const derecha = LIENZO_EXPLORADOR.ancho - DERECHA;
  const textosX = textosDeMarcas(marcasX);
  const textosY = textosDeMarcas(marcasY);
  // Con textos largos («99999,9995») se rotula una marca de cada dos o tres.
  const espacio = Math.abs(x(marcasX[1] ?? 1) - x(marcasX[0] ?? 0));
  const largo = Math.max(...textosX.map((t) => t.length)) * ANCHO_DE_CIFRA + 6;
  const salto = Math.max(1, Math.ceil(largo / espacio));
  // El primero y el último no se salen del dibujo.
  const centrado = (px: number, texto: string): number => {
    const mitad = (texto.length * ANCHO_DE_CIFRA) / 2;
    return Math.min(Math.max(px, mitad), LIENZO_EXPLORADOR.ancho - mitad);
  };
  return nodo(
    'g',
    { class: 'grafico-vivo__eje' },
    {
      hijos: [
        nodo('line', { x1: f(IZQUIERDA), x2: f(derecha), y1: f(BASE), y2: f(BASE) }),
        ...marcasX.flatMap((m, i) => [
          nodo('line', { x1: f(x(m)), x2: f(x(m)), y1: f(BASE), y2: f(BASE + 4) }),
          ...(i % salto === 0
            ? [
                nodo(
                  'text',
                  {
                    class: 'grafico-vivo__marca',
                    x: f(centrado(x(m), textosX[i] ?? '')),
                    y: f(BASE + 18),
                    'text-anchor': 'middle',
                  },
                  { texto: textosX[i] ?? '' },
                ),
              ]
            : []),
        ]),
        ...marcasY.flatMap((m, i) => [
          nodo('line', { x1: f(IZQUIERDA - 4), x2: f(IZQUIERDA), y1: f(y(m)), y2: f(y(m)) }),
          nodo(
            'text',
            {
              class: 'grafico-vivo__marca',
              x: f(IZQUIERDA - 5),
              y: f(y(m) + 4),
              'text-anchor': 'end',
            },
            { texto: textosY[i] ?? '' },
          ),
        ]),
      ],
    },
  );
}

/** Barras (discreta) o curva con su área (continua), con el evento resaltado. */
export function planExplorador(c: Calculo): NodoSvg {
  const { consulta } = c;
  const d = CATALOGO[consulta.distribucion];
  const puntos = puntosDeGrafico(consulta.distribucion, consulta.parametros);
  const desde = puntos.x[0] ?? 0;
  const hasta = puntos.x.at(-1) ?? 1;
  const alto = Math.max(...puntos.y);
  const marcasY = marcasEje(0, alto > 0 ? alto : 1, 3);
  const y = escalaLineal([0, marcasY.at(-1) ?? 1], [BASE, ARRIBA]);
  const rangoX = [IZQUIERDA, LIENZO_EXPLORADOR.ancho - DERECHA] as const;
  const dentroDe = (m: number) => m >= desde && m <= hasta;

  if (d.tipo === 'discreta') {
    const x = escalaLineal([desde - 0.6, hasta + 0.6], rangoX);
    const ancho = Math.max(1.5, (x(1) - x(0)) * 0.72);
    const marcasX = (
      puntos.x.length <= 12
        ? puntos.x
        : marcasEje(desde, hasta, 6).filter((m) => Number.isInteger(m))
    ).filter(dentroDe);
    return nodo(
      'g',
      {},
      {
        hijos: [
          ejes(marcasX, x, marcasY, y),
          ...puntos.x.map((valor, i) => {
            const masa = puntos.y[i] ?? 0;
            const clase = enEvento(valor, consulta) ? 'grafico-vivo__caja' : 'grafico-vivo__hueco';
            return conTitulo(
              nodo('rect', {
                class: clase,
                x: f(x(valor) - ancho / 2),
                y: f(y(masa)),
                width: f(ancho),
                height: f(Math.max(0, BASE - y(masa))),
              }),
              `f(${formatoNumero(valor)}) = ${textoProbabilidad(masa)}`,
            );
          }),
        ],
      },
    );
  }

  const x = escalaLineal([desde, hasta], rangoX);
  const punto = (vx: number, vy: number) => `${f(x(vx))} ${f(y(vy))}`;
  const curva = puntos.x
    .map((vx, i) => `${i === 0 ? 'M' : 'L'} ${punto(vx, puntos.y[i] ?? 0)}`)
    .join(' ');
  const izquierda = consulta.evento === 'menor' ? desde : Math.max(desde, consulta.a);
  const derecha = consulta.evento === 'mayor' ? hasta : Math.min(hasta, consulta.b);
  const hijos = [ejes(marcasEje(desde, hasta, 5).filter(dentroDe), x, marcasY, y)];
  if (consulta.evento === 'igual') {
    if (dentroDe(consulta.a)) {
      const px = f(x(consulta.a));
      const tope = y(d.f(consulta.a, consulta.parametros));
      hijos.push(
        nodo('line', { class: 'grafico-vivo__valla', x1: px, x2: px, y1: f(BASE), y2: f(tope) }),
      );
    }
  } else if (derecha > izquierda) {
    const medio = puntos.x
      .map((vx, i) => [vx, puntos.y[i] ?? 0] as const)
      .filter(([vx]) => vx > izquierda && vx < derecha);
    const borde = (vx: number) => [vx, d.f(vx, consulta.parametros)] as const;
    const contorno = [borde(izquierda), ...medio, borde(derecha)]
      .map(([vx, vy]) => `L ${punto(vx, vy)}`)
      .join(' ');
    hijos.push(
      nodo('path', {
        class: 'grafico-vivo__area',
        d: `M ${f(x(izquierda))} ${f(BASE)} ${contorno} L ${f(x(derecha))} ${f(BASE)} Z`,
      }),
    );
  }
  hijos.push(nodo('path', { class: 'grafico-vivo__curva', d: curva }));
  return nodo('g', {}, { hijos });
}

/** Texto alternativo del gráfico (aria-label del SVG). */
export function descripcionExplorador(c: Calculo): string {
  const d = CATALOGO[c.consulta.distribucion];
  const { x } = puntosDeGrafico(c.consulta.distribucion, c.consulta.parametros);
  const [primero, ultimo] = [x[0] ?? 0, x.at(-1) ?? 0];
  const decimales = Math.max(2, decimalesDe(ultimo - primero) + 1);
  const desde = decimal(primero, decimales);
  const rango =
    primero === ultimo
      ? `con un solo valor posible, ${desde}`
      : `de ${desde} a ${decimal(ultimo, decimales)}`;
  const forma =
    d.tipo === 'discreta'
      ? `Barras de la distribución ${d.nombre.toLowerCase()}`
      : `Curva de la distribución ${d.nombre.toLowerCase()}`;
  return `${forma}, ${rango}. Resaltado: ${textosExplorador(c)['probabilidad'] ?? ''}.`;
}
