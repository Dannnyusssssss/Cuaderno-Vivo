import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PARES_CONTRASTE } from '../src/config/contraste.ts';
import { contraste, hexARgb, type Rgb } from '../src/lib/contraste.ts';
import {
  componer,
  parsearColor,
  resolverFondo,
  resolverTexto,
  variablesCss,
} from '../src/lib/tokens-css.ts';

const variables = new Map([...variablesCss(readFileSync('src/styles/tokens.css', 'utf8'))]);

/** Color del grano de papel: los desplazamientos de color del feColorMatrix del SVG de base.css. */
function colorDelGrano(): Rgb {
  const base = readFileSync('src/styles/base.css', 'utf8');
  const datos = /url\('data:image\/svg\+xml,([^']*)'\)/.exec(base)?.[1];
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

describe('pares de color (QUALITY.md §3, AA)', () => {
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
