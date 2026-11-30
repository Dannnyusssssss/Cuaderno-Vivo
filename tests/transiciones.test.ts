// Transición compartida: la hoja versionada coincide con el generador y los
// slugs se validan antes de llegar al CSS.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SITE } from '../src/config/site.ts';
import { cssTransiciones, nombreTransicion } from '../src/lib/transiciones.ts';

const hoja = readFileSync('src/styles/transiciones.css', 'utf8');
const base = readFileSync('src/styles/base.css', 'utf8');

describe('nombres de la transición compartida', () => {
  it('la hoja versionada es idéntica a la generada', () => {
    expect(hoja, 'Hoja desactualizada: corre `npm run gen:transiciones`.').toBe(
      cssTransiciones(SITE.materiasVisibles),
    );
  });

  it('una regla por materia visible, con su nombre', () => {
    expect(hoja.match(/view-transition-name:/g)).toHaveLength(SITE.materiasVisibles.length);
    expect(hoja).toContain(
      ".libro[data-transicion][data-materia='estructura-de-datos'] {\n  view-transition-name: cuaderno-estructura-de-datos;\n}",
    );
  });

  it('rechaza slugs que no son seguros para CSS', () => {
    const malos = ['', 'A', 'a b', "a'b", 'a;b', 'a}b', '-a', 'a-', 'a--b', 'x'.repeat(61)];
    for (const malo of malos) {
      expect(() => nombreTransicion(malo), malo).toThrow(/slug inválido/);
    }
  });

  it('rechaza listas vacías o con repetidos', () => {
    expect(() => cssTransiciones([])).toThrow();
    expect(() => cssTransiciones(['a', 'a'])).toThrow(/repetidos/);
  });

  it('la transición entre páginas solo se activa sin «reducir movimiento» del sistema', () => {
    expect(base).toMatch(
      /@media \(prefers-reduced-motion: no-preference\) \{\s*@view-transition \{\s*navigation: auto;/,
    );
    expect(base.match(/@view-transition/g)).toHaveLength(1);
  });

  it('con el menú abierto, el libro de la página suelta su nombre (no se repite)', () => {
    expect(base).toContain(
      ':root:has(#menu-materias:popover-open) .libro[data-transicion]:not(#menu-materias .libro)',
    );
  });

  it('la opción del sitio quita animaciones y transiciones', () => {
    expect(base).toContain(":root[data-movimiento='reducido'] *");
    expect(base).toMatch(/animation: none !important;\s*transition: none !important;/);
  });
});
