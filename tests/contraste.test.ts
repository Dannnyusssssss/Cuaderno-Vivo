import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PARES_CONTRASTE, PARES_CONTRASTE_NOCHE } from '../src/config/contraste.ts';
import { contraste, hexARgb, type Rgb } from '../src/lib/contraste.ts';
import {
  componer,
  MEDIA_NOCHE,
  parsearColor,
  resolverFondo,
  resolverTexto,
  variablesCss,
  variablesNoche,
} from '../src/lib/tokens-css.ts';

const variables = new Map([...variablesCss(readFileSync('src/styles/tokens.css', 'utf8'))]);
const baseCss = readFileSync('src/styles/base.css', 'utf8');
const noche = variablesNoche(variables, baseCss);

/** Color del grano de papel: los desplazamientos de color del feColorMatrix del SVG de base.css. */
function colorDelGrano(): Rgb {
  const datos = /url\('data:image\/svg\+xml,([^']*)'\)/.exec(baseCss)?.[1];
  const valores = /feColorMatrix values="([^"]+)"/
    .exec(decodeURIComponent(datos ?? ''))?.[1]
    ?.trim()
    .split(/\s+/)
    .map(Number);
  if (valores?.length !== 20) {
    throw new Error('No se encontró el feColorMatrix del grano en base.css');
  }
  return [(valores[4] ?? 0) * 255, (valores[9] ?? 0) * 255, (valores[14] ?? 0) * 255];
}

describe('contraste', () => {
  it('da los valores de referencia de WCAG', () => {
    expect(contraste('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(contraste('#ffffff', '#ffffff')).toBeCloseTo(1, 5);
    expect(contraste('#777777', '#ffffff')).toBeCloseTo(4.48, 2);
  });

  it('rechaza colores mal escritos', () => {
    expect(() => hexARgb('rojo')).toThrow();
    expect(() => hexARgb('#fff')).toThrow();
    expect(() => parsearColor('hsl(0 0% 0%)')).toThrow();
  });

  it('interpreta rgb con transparencia', () => {
    expect(parsearColor('rgb(244 211 94 / 55%)')).toEqual({ rgb: [244, 211, 94], alfa: 0.55 });
  });
});

// Cintas de mezcla (Hito 6 C2): el filete discontinuo del tramo abierto en las
// 12 tapas y el punteado de las celdas por llenar, en claro y en noche.
describe('pares de las cintas de mezcla', () => {
  it.each([
    ['claro', PARES_CONTRASTE],
    ['noche', PARES_CONTRASTE_NOCHE],
  ] as const)('%s: 12 tapas para el tramo abierto y la celda por llenar', (_modo, pares) => {
    const tramo = pares.filter((p) => p.uso.includes('filete discontinuo del tramo abierto'));
    expect(tramo).toHaveLength(12);
    expect(tramo.every((p) => p.fondo === '--color-panel' && p.minimo === 3)).toBe(true);
    const vacia = pares.filter((p) => p.uso.includes('celda por llenar'));
    expect(vacia).toEqual([
      expect.objectContaining({ texto: '--color-muted-paper', fondo: '--color-panel', minimo: 3 }),
    ]);
  });
});

describe('pares de color (WCAG 2.1 AA)', () => {
  it.each(PARES_CONTRASTE.map((p) => [p.uso, p] as const))('%s', (_uso, par) => {
    const valor = contraste(
      resolverTexto(variables, par.texto),
      resolverFondo(variables, par.fondo),
    );
    expect(valor, `${par.uso}: ${valor.toFixed(2)}:1`).toBeGreaterThanOrEqual(par.minimo);
  });
});

// El grano de papel se pinta encima del fondo: en el peor caso (ruido opaco al
// máximo) el papel se tiñe del color del grano a la opacidad del token.
describe('pares sobre papel con el grano en el peor caso', () => {
  const opacidad = Number(variables.get('--grano-opacidad'));
  const papel = resolverFondo(variables, '--color-paper');
  const papelConGrano = componer({ rgb: colorDelGrano(), alfa: opacidad }, papel);
  const sobrePapel = PARES_CONTRASTE.filter((p) => p.fondo === '--color-paper');

  it('hay pares sobre papel que revisar', () => {
    expect(sobrePapel.length).toBeGreaterThan(3);
  });

  it.each(sobrePapel.map((p) => [p.uso, p] as const))('%s', (_uso, par) => {
    const valor = contraste(resolverTexto(variables, par.texto), papelConGrano);
    expect(valor, `${par.uso} con grano: ${valor.toFixed(2)}:1`).toBeGreaterThanOrEqual(par.minimo);
  });
});

// Papel de noche (DESIGN.md §2): los tokens que cambia base.css en modo oscuro.
describe('pares del papel de noche (WCAG 2.1 AA)', () => {
  it('el papel de noche cambia el papel de verdad (no se mide el modo claro)', () => {
    expect(noche.get('--color-paper')).toBe(variables.get('--color-paper-noche'));
    expect(noche.get('--color-text-dark')).toBe(variables.get('--color-text-light'));
  });

  it.each(PARES_CONTRASTE_NOCHE.map((p) => [p.uso, p] as const))('%s', (_uso, par) => {
    const valor = contraste(resolverTexto(noche, par.texto), resolverFondo(noche, par.fondo));
    expect(valor, `${par.uso}: ${valor.toFixed(2)}:1`).toBeGreaterThanOrEqual(par.minimo);
  });
});

// En el papel de noche el grano se invierte (filter: invert(1)): en el peor caso,
// el papel se tiñe del color opuesto al del grano claro, a la misma opacidad.
describe('pares del papel de noche con el grano invertido en el peor caso', () => {
  const bloque = baseCss.slice(baseCss.indexOf(`@media ${MEDIA_NOCHE}`));
  const opacidad = Number(variables.get('--grano-opacidad'));
  const [r, g, b] = colorDelGrano();
  const invertido: Rgb = [255 - r, 255 - g, 255 - b];
  const papelConGrano = componer(
    { rgb: invertido, alfa: opacidad },
    resolverFondo(noche, '--color-paper'),
  );
  const sobrePapel = PARES_CONTRASTE_NOCHE.filter((p) => p.fondo === '--color-paper');

  it('base.css invierte el grano dentro del bloque del papel de noche', () => {
    expect(bloque).toMatch(/\.ambiente-papel::before\s*\{\s*filter:\s*invert\(1\);\s*\}/);
  });

  it('hay pares sobre el papel de noche que revisar', () => {
    expect(sobrePapel.length).toBeGreaterThan(10);
  });

  it.each(sobrePapel.map((p) => [p.uso, p] as const))('%s', (_uso, par) => {
    const valor = contraste(resolverTexto(noche, par.texto), papelConGrano);
    expect(valor, `${par.uso} con grano: ${valor.toFixed(2)}:1`).toBeGreaterThanOrEqual(par.minimo);
  });
});
