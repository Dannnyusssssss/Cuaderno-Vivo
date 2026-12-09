// Respaldo con medidas ajustadas (fuentes.css y fuente-portada.css): cada cara
// web tiene su par local con el mismo peso, estilo y caracteres, para que el
// cambio de fuente no recoloque la página. El `size-adjust` se mide contra
// Arial, Georgia y Courier New (no están en el CI): aquí se comprueba que sea
// plausible; la cobertura y las métricas verticales sí se recalculan desde los
// .woff de @fontsource.

import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { variablesCss } from '../src/lib/tokens-css.ts';

const HOJAS = ['src/styles/fuentes.css', 'src/styles/fuente-portada.css'] as const;
const SUFIJO = ' Respaldo';
const requerir = createRequire(import.meta.url);

/** Fuente local de cada cara de respaldo, por familia, estilo y peso. */
const LOCALES: Record<string, Record<string, string[]>> = {
  'IBM Plex Sans': {
    'normal 400': ['Arial', 'ArialMT'],
    'italic 400': ['Arial Italic', 'Arial-ItalicMT'],
    'normal 600': ['Arial Bold', 'Arial-BoldMT'],
  },
  'Instrument Serif': {
    'normal 400': ['Georgia'],
    'italic 400': ['Georgia Italic', 'Georgia-Italic'],
  },
  'JetBrains Mono': { 'normal 400': ['Courier New', 'CourierNewPSMT'] },
};

/** Final de la lista de cada token, después del respaldo (genéricos del sistema). */
const GENERICOS: Record<string, string[]> = {
  '--fuente-display': ['georgia', 'serif'],
  '--fuente-texto': ['system-ui', 'sans-serif'],
  '--fuente-codigo': ['ui-monospace', 'monospace'],
};

/** Caracteres que van en caras aparte en Plex (miden distinto que en Arial). */
const APARTE = ['U+30-39', 'U+2191, U+2193'] as const;

interface Cara {
  familia: string;
  peso: string;
  estilo: string;
  cuerpo: string;
}

/** Las reglas `@font-face` de un CSS, con familia, peso y estilo. */
function caras(css: string): Cara[] {
  return [...css.matchAll(/@font-face\s*\{([^}]*)\}/g)].map((m) => {
    const cuerpo = m[1] ?? '';
    return {
      familia: valor(cuerpo, 'font-family').replace(/^'|'$/g, ''),
      peso: valor(cuerpo, 'font-weight'),
      estilo: valor(cuerpo, 'font-style'),
      cuerpo,
    };
  });
}

function valor(cuerpo: string, prop: string): string {
  return (new RegExp(`(?:^|;)\\s*${prop}\\s*:\\s*([^;]+);`).exec(cuerpo)?.[1] ?? '').trim();
}

/** Un porcentaje de la cara como fracción (`99.5%` → 0.995). */
function porcentaje(c: Cara, prop: string): number {
  const v = /^([\d.]+)%$/.exec(valor(c.cuerpo, prop))?.[1];
  expect(v, `${c.familia} ${c.estilo} ${c.peso}: falta ${prop} en %`).toBeDefined();
  return Number(v) / 100;
}

/** Caras web que importa una hoja (los CSS de @fontsource), con la ruta de su .woff. */
function carasWeb(hoja: string): (Cara & { woff: string })[] {
  return [...readFileSync(hoja, 'utf8').matchAll(/@import '(@fontsource\/[^']+\.css)';/g)].flatMap(
    (m) => {
      const ruta = requerir.resolve(m[1] ?? '');
      return caras(readFileSync(ruta, 'utf8')).map((c) => {
        const woff = /url\(\.\/([^)]+\.woff)\)/.exec(c.cuerpo)?.[1] ?? '';
        expect(woff, `${ruta}: no se encontró la ruta del .woff`).not.toBe('');
        return { ...c, woff: join(dirname(ruta), woff) };
      });
    },
  );
}

/** Tablas de una fuente WOFF 1 (se usa el .woff: el .woff2 trae las mismas fuentes). */
function tablas(rutaWoff: string): Map<string, Buffer> {
  const b = readFileSync(rutaWoff);
  expect(b.toString('ascii', 0, 4)).toBe('wOFF');
  const t = new Map<string, Buffer>();
  for (let i = 0; i < b.readUInt16BE(12); i++) {
    const o = 44 + i * 20;
    const desde = b.readUInt32BE(o + 4);
    const comprimido = b.readUInt32BE(o + 8);
    const crudo = b.subarray(desde, desde + comprimido);
    t.set(
      b.toString('ascii', o, o + 4),
      comprimido < b.readUInt32BE(o + 12) ? inflateSync(crudo) : crudo,
    );
  }
  return t;
}

/**
 * Puntos de código del cmap (formatos 4 y 12, los que traen estas fuentes). Un
 * punto de un segmento cuenta como cubierto: en estos subconjuntos ningún
 * segmento mapea al glifo 0.
 */
function cobertura(t: Map<string, Buffer>): Set<number> {
  const c = t.get('cmap');
  if (!c) throw new Error('la fuente no tiene cmap');
  const puntos = new Set<number>();
  for (let i = 0; i < c.readUInt16BE(2); i++) {
    const sub = c.readUInt32BE(8 + i * 8);
    const formato = c.readUInt16BE(sub);
    if (formato === 4) {
      const segX2 = c.readUInt16BE(sub + 6);
      const finales = sub + 14;
      const iniciales = finales + segX2 + 2;
      for (let s = 0; s < segX2 / 2; s++) {
        const fin = c.readUInt16BE(finales + s * 2);
        for (let cp = c.readUInt16BE(iniciales + s * 2); cp <= fin && cp !== 0xffff; cp++) {
          puntos.add(cp);
        }
      }
    } else if (formato === 12) {
      for (let g = 0; g < c.readUInt32BE(sub + 12); g++) {
        const o = sub + 16 + g * 12;
        for (let cp = c.readUInt32BE(o); cp <= c.readUInt32BE(o + 4); cp++) puntos.add(cp);
      }
    }
  }
  return puntos;
}

/** Ascenso, descenso e interlineado (tabla OS/2, con USE_TYPO_METRICS) en em. */
function metricas(t: Map<string, Buffer>): { asc: number; desc: number; gap: number } {
  const head = t.get('head');
  const os2 = t.get('OS/2');
  if (!head || !os2) throw new Error('la fuente no tiene head u OS/2');
  expect(os2.readUInt16BE(62) & 0x80, 'la fuente web debería usar USE_TYPO_METRICS').toBe(0x80);
  const upm = head.readUInt16BE(18);
  return {
    asc: os2.readInt16BE(68) / upm,
    desc: -os2.readInt16BE(70) / upm,
    gap: os2.readInt16BE(72) / upm,
  };
}

/** Puntos de código de un `unicode-range` (`U+20-7E, U+A0`). */
function rango(texto: string): Set<number> {
  const puntos = new Set<number>();
  for (const parte of texto.split(',')) {
    const m = /^U\+([0-9A-F]+)(?:-([0-9A-F]+))?$/i.exec(parte.trim());
    expect(m, `unicode-range con una parte rara: «${parte}»`).not.toBeNull();
    const ini = parseInt(m?.[1] ?? '0', 16);
    const fin = parseInt(m?.[2] ?? m?.[1] ?? '0', 16);
    for (let cp = ini; cp <= fin; cp++) puntos.add(cp);
  }
  return puntos;
}

const ordenados = (s: Set<number>) => [...s].sort((a, b) => a - b);
const unicodeDe = (c: Cara) => valor(c.cuerpo, 'unicode-range').replace(/\s+/g, ' ');

describe('respaldo de fuentes con medidas ajustadas', () => {
  for (const hoja of HOJAS) {
    const propias = caras(readFileSync(hoja, 'utf8'));
    const web = carasWeb(hoja);
    const paresDe = (w: Cara) =>
      propias.filter(
        (p) => p.familia === w.familia + SUFIJO && p.peso === w.peso && p.estilo === w.estilo,
      );

    it(`${hoja}: cada cara web tiene su respaldo con el mismo peso, estilo y caracteres`, () => {
      expect(web.length).toBeGreaterThan(0);
      for (const w of web) {
        const nombre = `${w.familia} ${w.estilo} ${w.peso}`;
        // Puede repartirse en varias caras (dígitos y ↑ ↓ van aparte), sin repetir caracteres.
        const pares = paresDe(w);
        expect(pares.length, `falta el respaldo de ${nombre}`).toBeGreaterThan(0);
        const union = new Set<number>();
        for (const p of pares) {
          for (const cp of rango(unicodeDe(p))) {
            expect(union.has(cp), `${nombre}: U+${cp.toString(16)} en dos caras`).toBe(false);
            union.add(cp);
          }
        }
        expect(ordenados(union), nombre).toEqual(ordenados(cobertura(tablas(w.woff))));
      }
    });

    it(`${hoja}: en Plex, los dígitos y ↑ ↓ van en caras aparte con su propia escala`, () => {
      for (const w of web.filter((c) => c.familia === 'IBM Plex Sans')) {
        const pares = paresDe(w);
        const general = pares.find(
          (p) => !APARTE.includes(unicodeDe(p) as (typeof APARTE)[number]),
        );
        expect(general, `${w.estilo} ${w.peso}: falta la cara general`).toBeDefined();
        for (const aparte of APARTE) {
          const cara = pares.find((p) => unicodeDe(p) === aparte);
          expect(cara, `${w.estilo} ${w.peso}: falta la cara de ${aparte}`).toBeDefined();
          if (cara && general) {
            expect(porcentaje(cara, 'size-adjust')).not.toBe(porcentaje(general, 'size-adjust'));
          }
        }
      }
    });

    it(`${hoja}: los respaldos usan su fuente local y las métricas de la fuente web`, () => {
      const respaldos = propias.filter((p) => p.familia.endsWith(SUFIJO));
      expect(respaldos.length).toBeGreaterThanOrEqual(web.length);
      for (const r of respaldos) {
        const nombre = `${r.familia} ${r.estilo} ${r.peso}`;
        const w = web.find(
          (c) => c.familia + SUFIJO === r.familia && c.peso === r.peso && c.estilo === r.estilo,
        );
        expect(w, `${nombre} no tiene cara web`).toBeDefined();
        if (!w) continue;

        // Ninguna descarga: solo local() de la fuente que corresponde a ese peso y estilo.
        const esperados = LOCALES[w.familia]?.[`${w.estilo} ${w.peso}`];
        expect(esperados, `${nombre}: sin fuente local prevista`).toBeDefined();
        expect(valor(r.cuerpo, 'src'), nombre).toBe(
          (esperados ?? []).map((n) => `local('${n}')`).join(', '),
        );
        expect(r.cuerpo, nombre).not.toMatch(/url\(|font-display/);

        // size-adjust plausible; override × size-adjust = métrica de la web, redondeada
        // hacia arriba (Chrome redondea al píxel y no debe perder uno).
        const ajuste = porcentaje(r, 'size-adjust');
        expect(ajuste, `${nombre}: size-adjust`).toBeGreaterThan(0.7);
        expect(ajuste, `${nombre}: size-adjust`).toBeLessThan(1.8);
        const m = metricas(tablas(w.woff));
        for (const [prop, objetivo] of [
          ['ascent-override', m.asc],
          ['descent-override', m.desc],
        ] as const) {
          const efectivo = porcentaje(r, prop) * ajuste;
          expect(efectivo, `${nombre}: ${prop} × size-adjust`).toBeGreaterThanOrEqual(
            objetivo - 1e-9,
          );
          expect(efectivo, `${nombre}: ${prop} × size-adjust`).toBeLessThan(objetivo + 0.0005);
        }
        expect(m.gap, `${w.familia}: interlineado de la fuente web`).toBe(0);
        expect(porcentaje(r, 'line-gap-override'), `${nombre}: line-gap-override`).toBe(0);
      }
    });
  }

  it('los tokens nombran el respaldo justo después de la fuente propia y luego el sistema', () => {
    const tokens = variablesCss(readFileSync('src/styles/tokens.css', 'utf8'));
    for (const [token, genericos] of Object.entries(GENERICOS)) {
      const [propia, respaldo, ...resto] = (tokens.get(token) ?? '')
        .split(',')
        .map((f) => f.trim());
      expect(respaldo, token).toBe(`${(propia ?? '').replace(/'$/, '')}${SUFIJO}'`);
      expect(resto, token).toEqual(genericos);
    }
  });

  it('la portada importa la hoja con la cursiva y su respaldo', () => {
    expect(readFileSync('src/pages/index.astro', 'utf8')).toContain(
      "import '../styles/fuente-portada.css';",
    );
  });
});
