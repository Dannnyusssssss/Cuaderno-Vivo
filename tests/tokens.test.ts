// tokens.css debe reflejar DESIGN.md: si cambia uno, este test obliga a
// cambiar el otro.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { declaracionesNoche, variablesCss } from '../src/lib/tokens-css.ts';
import { NOMBRE_TAPA, TAPAS, type Tapa } from '../src/config/tapas.ts';

const design = readFileSync('DESIGN.md', 'utf8');
const tokens = variablesCss(readFileSync('src/styles/tokens.css', 'utf8'));

/** Tablas de DESIGN.md cuyas filas son tokens de color (`--color-<token>`). */
const TABLAS_DE_COLOR = [
  '### Paleta base',
  '### Colores de apoyo',
  '### Superficies y memoria',
  '### Resaltado de código',
] as const;

/** Filas de la tabla que sigue a un encabezado de DESIGN.md. */
function filasDeTabla(encabezado: string): string[][] {
  const inicio = design.indexOf(encabezado);
  expect(inicio, `DESIGN.md no tiene «${encabezado}»`).toBeGreaterThanOrEqual(0);
  const filas: string[][] = [];
  let enTabla = false;
  for (const linea of design.slice(inicio).split('\n').slice(1)) {
    if (linea.startsWith('|')) {
      enTabla = true;
      const celdas = linea
        .split('|')
        .slice(1, -1)
        .map((c) => c.trim());
      if (!celdas.every((c) => /^-+$/.test(c))) {
        filas.push(celdas);
      }
    } else if (enTabla) {
      break;
    }
  }
  return filas.slice(1); // sin la fila de títulos
}

const hexDe = (celda: string): string | undefined =>
  /#[0-9a-fA-F]{6}/.exec(celda)?.[0].toLowerCase();

const slug = (nombre: string): string =>
  nombre.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, '-');

const remAPx = (valor: string | undefined): number => {
  const m = /^([\d.]+)rem$/.exec(valor ?? '');
  return m ? Number(m[1]) * 16 : Number.NaN;
};

/** Primer grupo de una regex sobre DESIGN.md; falla si la frase cambió. */
function deDesign(regex: RegExp, descripcion: string): string[] {
  const m = regex.exec(design);
  expect(m, `DESIGN.md cambió la frase de ${descripcion}`).not.toBeNull();
  return m === null ? [] : m.slice(1);
}

describe('tokens.css refleja DESIGN.md', () => {
  it.each(TABLAS_DE_COLOR)('%s', (encabezado) => {
    const filas = filasDeTabla(encabezado);
    expect(filas.length).toBeGreaterThanOrEqual(7);
    for (const [celdaToken = '', celdaValor = ''] of filas) {
      const nombre = celdaToken.replace(/`/g, '');
      const hex = hexDe(celdaValor);
      expect(hex, `valor de ${nombre}`).toBeDefined();
      const valor = tokens.get(`--color-${nombre}`);
      const alfa = /al (\d+) ?%/.exec(celdaValor)?.[1];
      if (alfa === undefined) {
        expect(valor?.toLowerCase(), nombre).toBe(hex);
      } else {
        const [r, g, b] = [1, 3, 5].map((i) => Number.parseInt((hex ?? '').slice(i, i + 2), 16));
        expect(valor, nombre).toBe(`rgb(${String(r)} ${String(g)} ${String(b)} / ${alfa}%)`);
      }
    }
  });

  it('tapas: fondo, oscuro y sobre ink, las mismas y en el mismo orden que TAPAS', () => {
    const filas = filasDeTabla('### Tapas');
    // «petróleo» → petroleo, «verde botella» → verde-botella, «añil» → anil.
    expect(filas.map(([nombre = '']) => slug(nombre))).toEqual([...TAPAS]);
    for (const [nombre = '', fondo = '', oscuro = '', sobreInk = ''] of filas) {
      const base = `--tapa-${slug(nombre)}`;
      expect(tokens.get(base)?.toLowerCase(), `${nombre}: fondo`).toBe(hexDe(fondo));
      expect(tokens.get(`${base}-oscuro`)?.toLowerCase(), `${nombre}: oscuro`).toBe(hexDe(oscuro));
      expect(tokens.get(`${base}-sobre-ink`)?.toLowerCase(), `${nombre}: sobre ink`).toBe(
        hexDe(sobreInk),
      );
      expect(NOMBRE_TAPA[slug(nombre) as Tapa], `nombre de ${nombre}`).toBe(nombre);
    }
  });

  it('familias tipográficas', () => {
    const filas = filasDeTabla('### Tipografía');
    const familia = (rol: string) => filas.find(([r]) => r === rol)?.[1]?.replace(/\s*\(.*\)$/, '');
    expect(tokens.get('--fuente-display')).toContain(`'${familia('Display') ?? ''}'`);
    expect(tokens.get('--fuente-texto')).toContain(`'${familia('Texto') ?? ''}'`);
    expect(tokens.get('--fuente-codigo')).toContain(`'${familia('Código') ?? ''}'`);
    expect(tokens.get('--fuente-mano')).toContain(`'${familia('Mano') ?? ''}'`);
  });

  it('escala tipográfica, ancho de lectura y título fluido de la portada', () => {
    const [min, max, materia, unidad, cuerpo, linea, ancho] = deDesign(
      /display (\d+)–(\d+) px en la portada, (\d+) px en títulos de materia, (\d+) px en unidades; cuerpo de (\d+) px con línea de ([\d,]+); ancho de lectura máximo de (\d+) caracteres/,
      'la escala',
    );
    expect(remAPx(tokens.get('--texto-portada-min'))).toBe(Number(min));
    expect(remAPx(tokens.get('--texto-portada-max'))).toBe(Number(max));
    expect(remAPx(tokens.get('--texto-materia'))).toBe(Number(materia));
    expect(remAPx(tokens.get('--texto-unidad'))).toBe(Number(unidad));
    expect(remAPx(tokens.get('--texto-cuerpo'))).toBe(Number(cuerpo));
    expect(tokens.get('--interlineado-cuerpo')).toBe((linea ?? '').replace(',', '.'));
    expect(tokens.get('--ancho-lectura')).toBe(`${ancho ?? ''}ch`);

    const [fluidoMin, fluidoMax] = deDesign(/fluido de (\d+) a (\d+) px/, 'el título fluido');
    const clamp = /^clamp\(([\d.]+rem), [\d.]+vw, ([\d.]+rem)\)$/.exec(
      tokens.get('--texto-portada-fluido') ?? '',
    );
    expect(clamp, '--texto-portada-fluido debe ser clamp(rem, vw, rem)').not.toBeNull();
    expect(remAPx(clamp?.[1])).toBe(Number(fluidoMin));
    expect(remAPx(clamp?.[2])).toBe(Number(fluidoMax));
  });

  it('pesos de las fuentes y archivos que se cargan', () => {
    const [plex, plexCursiva, plexFuerte, serif, serifCursiva, mono, mano] = deDesign(
      /IBM Plex Sans (\d+), (\d+) cursiva y (\d+); Instrument Serif (\d+) y (\d+) cursiva \(la cursiva, solo en la portada[^)]*\); JetBrains Mono (\d+); Caveat (\d+).*Nunca negrita ni cursiva sintéticas\./,
      'los pesos',
    );
    expect(tokens.get('--peso-texto')).toBe(plex);
    expect(tokens.get('--peso-texto-fuerte')).toBe(plexFuerte);
    expect(tokens.get('--peso-mano')).toBe(mano);

    const importados = (archivo: string) =>
      [...readFileSync(archivo, 'utf8').matchAll(/@import '@fontsource\/([^']+)\.css';/g)].map(
        (m) => m[1],
      );
    expect(importados('src/styles/fuentes.css').sort()).toEqual(
      [
        `ibm-plex-sans/latin-${plex ?? ''}`,
        `ibm-plex-sans/latin-${plexCursiva ?? ''}-italic`,
        `ibm-plex-sans/latin-${plexFuerte ?? ''}`,
        `instrument-serif/latin-${serif ?? ''}`,
        `jetbrains-mono/latin-${mono ?? ''}`,
      ].sort(),
    );
    expect(importados('src/styles/fuente-mano.css')).toEqual([`caveat/latin-${mano ?? ''}`]);
    // La cursiva del título solo se carga en la portada, con su propia hoja.
    expect(importados('src/styles/fuente-portada.css')).toEqual([
      `instrument-serif/latin-${serifCursiva ?? ''}-italic`,
    ]);
    const quienesImportan = (hoja: string) =>
      [
        'src/pages/index.astro',
        'src/layouts/Base.astro',
        'src/layouts/Cerrado.astro',
        'src/layouts/Abierto.astro',
      ].filter((archivo) => readFileSync(archivo, 'utf8').includes(hoja));
    expect(quienesImportan('fuente-portada.css')).toEqual(['src/pages/index.astro']);
  });

  it('espacios en múltiplos de 4 px', () => {
    const [lista] = deDesign(/Espacios en múltiplos de 4 px: ([\d, y]+)\./, 'los espacios');
    const px = (lista ?? '').split(/,\s*|\s+y\s+/).map(Number);
    expect(px).toHaveLength(9);
    px.forEach((valor, i) => {
      expect(remAPx(tokens.get(`--espacio-${String(i + 1)}`)), `espacio-${String(i + 1)}`).toBe(
        valor,
      );
    });
  });

  it('sombras', () => {
    const [s1, a1, s2, a2] = deDesign(
      /Sombra suave \(tapa y tarjeta\): `([^`]+)` al (\d+) % y `([^`]+)` al (\d+) %, en `ink`/,
      'la sombra suave',
    );
    expect(tokens.get('--sombra-suave')).toBe(
      `${s1 ?? ''} rgb(14 13 11 / ${a1 ?? ''}%), ${s2 ?? ''} rgb(14 13 11 / ${a2 ?? ''}%)`,
    );
    const [b1, b2, i1, i2] = deDesign(
      /Sobre `ink`: negro al (\d+) % y al (\d+) % \(`([^`]+)`, `([^`]+)`\)/,
      'la sombra sobre ink',
    );
    expect(tokens.get('--sombra-suave-ink')).toBe(
      `${i1 ?? ''} rgb(0 0 0 / ${b1 ?? ''}%), ${i2 ?? ''} rgb(0 0 0 / ${b2 ?? ''}%)`,
    );
    const [l1, la1, l2, la2] = deDesign(
      /Sombra ligera \(nota adhesiva\): `([^`]+)` al (\d+) % y `([^`]+)` al (\d+) %/,
      'la sombra ligera',
    );
    expect(tokens.get('--sombra-ligera')).toBe(
      `${l1 ?? ''} rgb(14 13 11 / ${la1 ?? ''}%), ${l2 ?? ''} rgb(14 13 11 / ${la2 ?? ''}%)`,
    );
  });

  it('radio, proporción de la tapa, giro de la nota y grano', () => {
    expect(design).toMatch(/radio 14 px/);
    expect(tokens.get('--radio')).toBe('14px');
    expect(design).toMatch(/radio total/);
    expect(tokens.get('--radio-total')).toBe('999px');
    expect(design).toMatch(/Proporción 2:3/);
    expect(tokens.get('--tapa-proporcion')).toBe('2 / 3');
    expect(design).toMatch(/±2°/);
    expect(tokens.get('--nota-giro')).toBe('2deg');
    expect(design).toMatch(/ruido al 3–4 %/);
    const grano = Number(tokens.get('--grano-opacidad'));
    expect(grano).toBeGreaterThanOrEqual(0.03);
    expect(grano).toBeLessThanOrEqual(0.04);
  });

  it('foco y estados del botón', () => {
    const [grosor, separacion] = deDesign(
      /Contorno de (\d+) px separado (\d+) px/,
      'el estilo del foco',
    );
    expect(tokens.get('--foco-grosor')).toBe(`${grosor ?? ''}px`);
    expect(tokens.get('--foco-separacion')).toBe(`${separacion ?? ''}px`);
    const [mezcla, sube] = deDesign(
      /el fondo se mezcla al (\d+) % con `ink`, sube (\d+) px/,
      'el botón con el cursor encima',
    );
    expect(tokens.get('--boton-hover-mezcla')).toBe(`${mezcla ?? ''}%`);
    expect(tokens.get('--boton-desplazamiento')).toBe(`${sube ?? ''}px`);
    const [tamano, espaciado] = deDesign(
      /mayúsculas a (\d+) px, espaciado de ([\d,]+) em/,
      'el texto del botón',
    );
    expect(remAPx(tokens.get('--boton-texto'))).toBe(Number(tamano));
    expect(tokens.get('--boton-espaciado')).toBe(`${(espaciado ?? '').replace(',', '.')}em`);
    const [zona] = deDesign(/Zonas táctiles de al menos (\d+) px/, 'la zona táctil');
    expect(tokens.get('--zona-tactil')).toBe(`${zona ?? ''}px`);
  });

  it('movimiento', () => {
    expect(design).toMatch(/ease-out de 400–700 ms/);
    expect(tokens.get('--duracion-min')).toBe('400ms');
    expect(tokens.get('--duracion-max')).toBe('700ms');
    expect(design).toMatch(/en 600 ms/);
    expect(tokens.get('--duracion-resaltador')).toBe('600ms');
    const [curva] = deDesign(/Curva de salida: `([^`]+)`/, 'la curva');
    expect(tokens.get('--curva-salida')).toBe(curva);
    const [respuesta] = deDesign(/Respuesta de botones y enlaces: (\d+) ms/, 'la respuesta');
    expect(tokens.get('--duracion-feedback')).toBe(`${respuesta ?? ''}ms`);
  });

  // Papel de noche (DESIGN.md §2): cada fila nombra el token de papel, su valor
  // claro y el token que toma en modo oscuro (uno sobre ink o uno nuevo «-noche»).
  describe('papel de noche', () => {
    const filas = filasDeTabla('### Papel de noche');
    const noche = declaracionesNoche(readFileSync('src/styles/base.css', 'utf8'));
    const nombreDe = (celda: string) => /`([a-z-]+)`/.exec(celda)?.[1] ?? '';

    it('la tabla tiene los tokens de papel', () => {
      expect(filas.map(([t = '']) => nombreDe(t))).toEqual([
        'paper',
        'paper-line',
        'text-dark',
        'muted-paper',
        'highlight',
        'success',
        'error',
        'focus-paper',
        'surface',
        'panel',
        'stack',
        'stack-accent',
        'heap',
        'heap-accent',
        'pointer',
      ]);
    });

    /** Valor CSS que escribe una celda: «`#rrggbb`» o «`#rrggbb` al N %». */
    const valorDeCelda = (celda: string): string => {
      const hex = hexDe(celda) ?? '';
      const alfa = /al (\d+) ?%/.exec(celda)?.[1];
      if (alfa === undefined) return hex;
      const [r, g, b] = [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
      return `rgb(${String(r)} ${String(g)} ${String(b)} / ${alfa}%)`;
    };

    it.each(filas.map((f) => [nombreDe(f[0] ?? ''), f] as const))('%s', (token, fila) => {
      const [, claro = '', celdaNoche = ''] = fila;
      // Columna «Claro»: el valor del token en tokens.css.
      expect(tokens.get(`--color-${token}`)?.toLowerCase(), token).toBe(valorDeCelda(claro));
      // Columna «Noche»: base.css cambia el token por var(--color-<destino>), con ese valor.
      const destino = nombreDe(celdaNoche);
      expect(noche.get(`--color-${token}`), `${token} en base.css`).toBe(`var(--color-${destino})`);
      expect(tokens.get(`--color-${destino}`)?.toLowerCase(), destino).toBe(
        valorDeCelda(celdaNoche),
      );
    });

    it('base.css no cambia ningún color de papel que la tabla no recoja', () => {
      const colores = [...noche.keys()].filter((n) => n.startsWith('--color-'));
      expect(colores.sort()).toEqual(filas.map(([t = '']) => `--color-${nombreDe(t)}`).sort());
    });
  });

  it('tiene exactamente los tokens que DESIGN.md respalda, ni uno más', () => {
    const esperados = new Set<string>([
      '--fuente-display',
      '--fuente-texto',
      '--fuente-codigo',
      '--fuente-mano',
      '--texto-portada-min',
      '--texto-portada-max',
      '--texto-portada-fluido',
      '--texto-materia',
      '--texto-unidad',
      '--texto-cuerpo',
      '--interlineado-cuerpo',
      '--ancho-lectura',
      '--peso-texto',
      '--peso-texto-fuerte',
      '--peso-mano',
      '--radio',
      '--radio-total',
      '--tapa-proporcion',
      '--nota-giro',
      '--grano-opacidad',
      '--sombra-suave',
      '--sombra-suave-ink',
      '--sombra-ligera',
      '--zona-tactil',
      '--foco-grosor',
      '--foco-separacion',
      '--boton-hover-mezcla',
      '--boton-desplazamiento',
      '--boton-texto',
      '--boton-espaciado',
      '--curva-salida',
      '--duracion-feedback',
      '--duracion-min',
      '--duracion-max',
      '--duracion-resaltador',
      ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `--espacio-${String(n)}`),
    ]);
    for (const tabla of TABLAS_DE_COLOR) {
      for (const [celdaToken = ''] of filasDeTabla(tabla)) {
        esperados.add(`--color-${celdaToken.replace(/`/g, '')}`);
      }
    }
    // Los valores nuevos del papel de noche (los «-noche» de su tabla).
    for (const [, , celdaNoche = ''] of filasDeTabla('### Papel de noche')) {
      const destino = /`([a-z-]+-noche)`/.exec(celdaNoche)?.[1];
      if (destino !== undefined) esperados.add(`--color-${destino}`);
    }
    for (const [nombre = ''] of filasDeTabla('### Tapas')) {
      const base = `--tapa-${slug(nombre)}`;
      esperados.add(base).add(`${base}-oscuro`).add(`${base}-sobre-ink`);
    }
    expect([...tokens.keys()].sort()).toEqual([...esperados].sort());
  });
});
