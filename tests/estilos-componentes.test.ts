// El CSS de los componentes usa los roles de color que miden los tests de
// contraste, y toda variable CSS que se usa está definida en algún lado.

import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PARES_CONTRASTE } from '../src/config/contraste.ts';
import { RESORTES_ESTANTE } from '../src/config/movimiento.ts';
import { TAPAS } from '../src/config/tapas.ts';
import { SANGRIA_MAXIMA } from '../src/lib/lineas-cpp.ts';
import { CLASE_TOKEN } from '../src/lib/tokenizador-cpp.ts';

const SRC = join(import.meta.dirname, '..', 'src');

/** Archivos .astro y .css de src/, con su ruta relativa y su texto. */
function hojas(): { ruta: string; texto: string }[] {
  const lista: { ruta: string; texto: string }[] = [];
  const recorrer = (carpeta: string): void => {
    for (const entrada of readdirSync(carpeta, { withFileTypes: true })) {
      const ruta = join(carpeta, entrada.name);
      if (entrada.isDirectory()) recorrer(ruta);
      else if (/\.(astro|css)$/.test(entrada.name)) {
        lista.push({
          ruta: relative(SRC, ruta).replaceAll('\\', '/'),
          texto: readFileSync(ruta, 'utf8'),
        });
      }
    }
  };
  recorrer(SRC);
  return lista;
}

const HOJAS = hojas();
const leer = (ruta: string): string => HOJAS.find((h) => h.ruta === ruta)?.texto ?? '';

/**
 * Propiedades que escribe el JavaScript de una isla con `style.setProperty` (no
 * tienen declaración en CSS): el alza y el giro de la ola del estante, y el
 * avance de la visita en el índice de subtemas.
 */
const DEFINIDAS_POR_JS: readonly string[] = ['--alza', '--giro', '--progreso'];

describe('roles de color en los componentes', () => {
  it('el botón pinta su fondo con la versión oscura de la tapa (la que mide el contraste)', () => {
    const boton = leer('components/Boton.astro');
    expect(boton).toContain('--fondo-boton: var(--materia-oscuro);');
    expect(boton).toContain('--texto-boton: var(--color-text-light);');
    // El cursor encima mezcla el mismo fondo con ink, como el par «botón al pasar el cursor».
    expect(boton).toMatch(
      /color-mix\(\s*in srgb,\s*var\(--fondo-boton\)\s+var\(--boton-hover-mezcla\),\s*var\(--color-ink\)\s*\)/,
    );
  });

  it('el encabezado del diagrama usa la versión oscura de la tapa (con texto claro encima)', () => {
    // Lo dibuja DiagramaClases, para la figura (Uml) y para el Estudio de diagrama.
    const dibujo = leer('components/DiagramaClases.astro');
    expect(dibujo).toMatch(/\.uml__encabezado\s*\{[^}]*fill: var\(--materia-oscuro\);/);
    expect(dibujo).toMatch(/\.uml__texto--nombre\s*\{[^}]*fill: var\(--color-text-light\);/);
    expect(leer('components/Uml.astro')).toContain(
      "import DiagramaClases from './DiagramaClases.astro';",
    );
  });

  it('el fondo de la tapa (--materia a secas) solo lo usa la tapa del libro (portada tipográfica)', () => {
    const usan = HOJAS.filter((h) => h.texto.includes('var(--materia)')).map((h) => h.ruta);
    expect(usan).toEqual(['components/Libro.astro']);
  });

  it('los componentes no usan los tokens de tapa directamente: pasan por --materia*', () => {
    const usan = HOJAS.filter(
      (h) => h.ruta.startsWith('components/') && /var\(--tapa-(?!proporcion)/.test(h.texto),
    ).map((h) => h.ruta);
    expect(usan).toEqual([]);
  });
});

describe('trama de semitono del repaso', () => {
  it('usa la mezcla que mide el contraste', () => {
    expect(leer('components/PreguntasRepaso.astro')).toContain(
      '--trama: color-mix(in srgb, var(--materia-sobre-ink) 32%, var(--color-ink));',
    );
    const medidos = PARES_CONTRASTE.filter(
      (p) =>
        typeof p.fondo === 'object' &&
        'mezcla' in p.fondo &&
        p.fondo.mezcla[0].endsWith('-sobre-ink') &&
        p.fondo.mezcla[1] === 32 &&
        p.fondo.mezcla[2] === '--color-ink',
    );
    expect(medidos).toHaveLength(TAPAS.length);
  });
});

describe('variables CSS', () => {
  it('toda var(--…) usada en src/ está definida (en CSS o por una isla)', () => {
    const definidas = new Set<string>(DEFINIDAS_POR_JS);
    for (const { texto } of HOJAS) {
      for (const m of texto.matchAll(/(--[a-z0-9-]+)\s*:/g)) if (m[1]) definidas.add(m[1]);
    }
    const sinDefinir = HOJAS.flatMap(({ ruta, texto }) =>
      [...texto.matchAll(/var\(\s*(--[a-z0-9-]+)/g)]
        .map((m) => m[1] ?? '')
        .filter((nombre) => !definidas.has(nombre))
        .map((nombre) => `${ruta}: ${nombre}`),
    );
    expect(sinDefinir).toEqual([]);
  });
});

describe('pares de contraste de la paleta', () => {
  it('cada tapa tiene sus siete usos de texto, el relleno de las barras, el tramo abierto y el vértice terminado medidos', () => {
    for (const tapa of TAPAS) {
      const oscuro = `--tapa-${tapa}-oscuro`;
      const sobreInk = `--tapa-${tapa}-sobre-ink`;
      const pares = PARES_CONTRASTE.filter(
        (p) =>
          p.texto === oscuro ||
          p.texto === sobreInk ||
          p.fondo === oscuro ||
          (typeof p.fondo === 'object' && 'mezcla' in p.fondo && p.fondo.mezcla[0] === oscuro),
      );
      const firmas = pares.map((p) =>
        typeof p.fondo === 'string' ? `${p.texto} / ${p.fondo}` : `${p.texto} / mezcla`,
      );
      expect(firmas.sort(), tapa).toEqual(
        [
          `${oscuro} / --color-paper`,
          `${oscuro} / --color-surface`,
          `${sobreInk} / --color-ink`,
          `${sobreInk} / --color-ink-soft`,
          `--color-text-light / ${oscuro}`,
          // Botón al pasar el cursor y tarjeta de trabajo iluminada.
          '--color-text-light / mezcla',
          '--color-text-light / mezcla',
          // Relleno «ya en su sitio» de las barras de ordenación (Hito 6): un gráfico.
          `${oscuro} / --color-panel`,
          // Filete discontinuo del tramo abierto de las cintas de mezcla (Hito 6 C2).
          `${oscuro} / --color-panel`,
          // Nombre del vértice terminado sobre el relleno de la materia (Hito 7 A0).
          `--color-surface / ${oscuro}`,
        ].sort(),
      );
      for (const par of pares) {
        const grafico = par.texto === oscuro && par.fondo === '--color-panel';
        expect(par.minimo, par.uso).toBe(grafico ? 3 : 4.5);
      }
    }
  });
});

describe('estante', () => {
  it('el solapamiento depende del índice entre los visibles, no del orden en el HTML', () => {
    const estante = leer('components/Estante.astro');
    // Con «.item + .item», al filtrar fuera el primero, el primer visible heredaría
    // el margen negativo y se saldría de la cascada.
    expect(estante).not.toMatch(/\.estante__item\s*\+\s*\.estante__item/);
    expect(estante).toMatch(
      /\.estante__item:not\(\[data-i='0'\]\)\s*\{\s*margin-inline-start: calc\(var\(--paso\) - var\(--ancho-tapa\)\);/,
    );
  });
});

describe('estante: el alza nunca pisa la barra de filtros', () => {
  const estante = leer('components/Estante.astro');
  const tokens = leer('styles/tokens.css');

  it('la ola más el destacado (y un margen para la perspectiva) caben en la reserva sobre la fila', () => {
    const reservas = [...estante.matchAll(/--reserva-alza: var\(--espacio-(\d)\);/g)].map((m) => {
      const rem = new RegExp(`--espacio-${m[1] ?? ''}: ([0-9.]+)rem;`).exec(tokens)?.[1];
      return Number(rem) * 16;
    });
    expect(reservas.length).toBeGreaterThan(0);
    const destacados = [...estante.matchAll(/--alza-destacado: (\d+);/g)].map((m) => Number(m[1]));
    expect(destacados.length).toBeGreaterThan(1);
    // Margen para lo que la perspectiva y la inclinación suben el borde superior.
    const margenPerspectiva = 14;
    const alzaMaxima = RESORTES_ESTANTE.alzaMaxima + Math.max(...destacados);
    for (const reserva of reservas) {
      expect(alzaMaxima + margenPerspectiva).toBeLessThanOrEqual(reserva);
    }
  });

  it('la fila no se monta sobre los controles (sin margen negativo con la reserva)', () => {
    expect(estante).not.toMatch(/margin-block-start:\s*calc\(var\(--reserva-alza\)\s*\*\s*-1/);
  });
});

describe('zona táctil', () => {
  it('ninguna hoja escribe a mano el tamaño táctil: se usa el token --zona-tactil', () => {
    const conLiteral = HOJAS.filter(
      ({ ruta, texto }) => !ruta.startsWith('dev/') && texto.includes('2.75rem'),
    ).map(({ ruta }) => ruta);
    expect(HOJAS.length).toBeGreaterThan(10);
    expect(conLiteral).toEqual([]);
  });
});

describe('resaltado de código (una sola hoja global)', () => {
  const codigoCss = leer('styles/codigo.css');
  const clases = Object.values(CLASE_TOKEN);

  it('codigo.css colorea cada clase del tokenizador con su token de DESIGN.md', () => {
    expect(clases.length).toBe(6);
    for (const clase of clases) {
      const token = `--color-code-${clase.replace(/^c-/, '')}`;
      // `color:` justo tras la llave o tras `;`/espacio (no `background-color:`),
      // dentro de la misma regla.
      const regla = new RegExp(`\\.${clase}\\s*\\{(?:[^}]*[;\\s])?color:\\s*var\\(${token}\\)`);
      expect(codigoCss, clase).toMatch(regla);
    }
  });

  it('ninguna otra hoja ni componente redefine las clases del resaltado', () => {
    const selector = new RegExp(`\\.(?:${clases.join('|')})(?![\\w-])[^{};]*\\{`);
    const otras = HOJAS.filter(
      ({ ruta, texto }) => ruta !== 'styles/codigo.css' && selector.test(texto),
    ).map(({ ruta }) => ruta);
    expect(otras).toEqual([]);
  });

  it('todo componente que genera C++ resaltado importa codigo.css', () => {
    // Quien llama al tokenizador (directo o por sus envoltorios) emite clases c-*.
    const generan = HOJAS.filter(
      ({ ruta, texto }) =>
        ruta.endsWith('.astro') &&
        /\b(?:tokenizar|CLASE_TOKEN|lineasResaltadas|prepararEstudioCodigo)\b/.test(texto),
    ).map(({ ruta }) => ruta);
    expect(generan).toEqual(
      expect.arrayContaining([
        'components/Codigo.astro',
        'components/Estudio.astro',
        'components/SimuladorMemoria.astro',
        'components/Traza.astro',
      ]),
    );
    for (const ruta of generan) {
      expect(leer(ruta), ruta).toContain("import '../styles/codigo.css';");
    }
  });

  it('codigo.css pinta cada sangría colgante que puede dar sangriaDe (pares hasta el tope)', () => {
    for (let n = 2; n <= SANGRIA_MAXIMA; n += 2) {
      const regla = new RegExp(
        `\\[data-sangria='${String(n)}'\\]\\s*\\{\\s*--sangria:\\s*${String(n)};`,
      );
      expect(codigoCss, `sangría ${String(n)}`).toMatch(regla);
    }
    // Sin valores fuera de la lista: una regla de más delataría un tope desfasado.
    const definidas = [...codigoCss.matchAll(/\[data-sangria='([0-9]+)'\]/g)].map((m) =>
      Number(m[1]),
    );
    expect(definidas).toHaveLength(SANGRIA_MAXIMA / 2);
  });

  it('.linea-partida usa la sangría y el mismo tabulador que cuenta sangriaDe', () => {
    const regla = /\.linea-partida\s*\{([^}]*)\}/.exec(codigoCss)?.[1] ?? '';
    expect(regla).toMatch(/tab-size:\s*4;/);
    expect(regla).toMatch(/white-space:\s*pre-wrap;/);
    expect(regla).toMatch(/padding-inline-start:\s*calc\(var\(--sangria, 0\)/);
    expect(regla).toMatch(/text-indent:\s*calc\(\(var\(--sangria, 0\)/);
  });
});

describe('página de unidad: ancho y navegación (Hito 3.1 B)', () => {
  const pagina = leer('components/PaginaUnidad.astro');
  const desde80 = pagina.indexOf('@media (min-width: 80rem)');

  it('«↑ Inicio de la unidad» nace oculto y solo se muestra en la columna fija', () => {
    const oculto = pagina.search(/\.unidad__subtemas \.unidad__inicio \{\s*display: none;/);
    const visible = pagina.search(/\.unidad__subtemas \.unidad__inicio \{\s*display: inline-flex;/);
    expect(desde80).toBeGreaterThan(0);
    expect(oculto).toBeGreaterThan(0);
    expect(oculto).toBeLessThan(desde80);
    expect(visible).toBeGreaterThan(desde80);
  });

  it('lo que espera a la isla de modos es el cuerpo y el enlace fijo, no el índice', () => {
    expect(pagina).toMatch(
      /\.unidad__cuerpo,\s*\.unidad__ir-subtemas \{\s*visibility: hidden;\s*animation: mostrar-cuerpo/,
    );
    expect(pagina).toMatch(/data-modo-listo\]\)\s*:is\(\.unidad__cuerpo, \.unidad__ir-subtemas\)/);
    expect(pagina).not.toMatch(/\.unidad > :not\(\.unidad__encabezado\)/);
  });

  it('desde 80rem: índice sticky y bloques anchos de la teoría a 100cqi', () => {
    const bloque = pagina.slice(desde80);
    expect(bloque).toMatch(/\.unidad__subtemas \{[^}]*position: sticky;/);
    expect(bloque).toMatch(/inline-size: 100cqi;/);
  });

  // La solución de un propuesto se pasaba 29 px del cuerpo entre 64 y 80rem (y a
  // 80rem justos) con el margen negativo de la teoría: crea scroll horizontal.
  it('desde 64rem: cuerpo contenedor; la solución de un propuesto llega al borde con 100cqi', () => {
    const desde64 = pagina.indexOf('@media (min-width: 64rem)');
    expect(desde64).toBeGreaterThan(0);
    const bloque = pagina.slice(desde64, desde80);
    expect(bloque).toMatch(/\.unidad__cuerpo \{\s*container-type: inline-size;\s*\}/);
    expect(bloque).toMatch(
      /\.teoria > :global\(:is\(\.sim, \.bloque-codigo, \.estudio, \.arbol\)\) \{\s*margin-inline-end: calc\(/,
    );
    expect(bloque).toMatch(
      /\.propuesto__solucion :is\(\.sim, \.bloque-codigo, \.estudio\)\) \{\s*inline-size: calc\(100cqi - var\(--espacio-4\) - 1px\);\s*max-inline-size: none;/,
    );
    // El margen negativo ya no alcanza todo el cuerpo (solo la teoría).
    expect(pagina).not.toMatch(
      /\.unidad__cuerpo :global\(:is\(\.sim, \.bloque-codigo, \.estudio\)\)/,
    );
    // La sangría que resta la regla es la de la tarjeta del propuesto.
    const propuestos = leer('components/Propuestos.astro');
    expect(propuestos).toMatch(
      /\.propuesto \{[^}]*--vivo-relleno: var\(--espacio-4\);[^}]*padding: var\(--vivo-relleno\);[^}]*border: 1px solid/,
    );
  });

  it('en la columna del propuesto, el dibujo pone la pila encima del heap', () => {
    const propuestos = leer('components/Propuestos.astro');
    // Solo lo de dentro de la consulta: fuera, la regla alcanzaría al celular y a la tableta.
    const ancho =
      /@container \(min-width: 56rem\) \{\n[^]*?\n {2}\}\n/u.exec(propuestos)?.[0] ?? '';
    // Lado a lado no caben en 22rem: el heap tapaba el final de la pila.
    expect(ancho).toContain('minmax(0, 1fr) minmax(0, 22rem)');
    expect(ancho).toMatch(
      /\.propuesto > :global\(\.antes \.memoria\.memoria\) \{\s*grid-template-columns: minmax\(0, 1fr\);\s*\}/,
    );
  });
});
