// Orden y filtro de las materias (estante, menú y filtros), la tapa de cada una
// y la configuración de la que dependen: áreas, slugs visibles, tapas, reglas
// de color de materias.css y el tope de materias.

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SITE, esSlugMateria, type SlugArea, type SlugMateria } from '../src/config/site.ts';
import { TAPAS } from '../src/config/tapas.ts';
import { construirTemarios } from '../src/lib/esquemas-contenido.ts';
import {
  filtrarMaterias,
  listaDeMaterias,
  ordenarMaterias,
  type MateriaOrdenable,
} from '../src/lib/materias.ts';
import { tapaDe } from '../src/lib/tapas-materias.ts';
import { variablesCss } from '../src/lib/tokens-css.ts';

const RAIZ = join(import.meta.dirname, '..');
const CARPETA = join(RAIZ, 'src', 'content', 'materias');

/** Las materias reales como las entrega la colección: `id` (slug) y `data`. */
function entradasReales() {
  const archivos = Object.fromEntries(
    readdirSync(CARPETA).map((nombre) => [
      `./content/materias/${nombre}`,
      JSON.parse(readFileSync(join(CARPETA, nombre), 'utf8')) as unknown,
    ]),
  );
  return [...construirTemarios(archivos)].map(([id, data]) => ({ id, data }));
}

/** Materia mínima para ordenar; el nombre completo, si no se da, es el corto. */
const m = (
  slug: string,
  nombreCorto: string,
  semestre: number,
  area: SlugArea,
  nombre = nombreCorto,
): MateriaOrdenable => ({ slug, nombreCorto, nombre, semestre, area });

const slugs = (lista: readonly { readonly slug: string }[]) => lista.map((x) => x.slug);

describe('configuración de materias', () => {
  it('al menos un área, con slug y nombre únicos', () => {
    const areas = SITE.areas.map((a) => a.slug);
    expect(areas.length).toBeGreaterThan(0);
    expect(new Set(areas).size).toBe(areas.length);
    expect(SITE.areas.map((a) => a.nombre)).toEqual(['Ciencias Exactas', 'Computación']);
  });

  it('slugs visibles únicos, bien formados y dentro del tope de diseño', () => {
    expect(new Set(SITE.materiasVisibles).size).toBe(SITE.materiasVisibles.length);
    for (const slug of SITE.materiasVisibles) expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    expect(SITE.materiasVisibles.length).toBeLessThanOrEqual(SITE.maxMaterias);
  });

  it('nombres de tapa únicos y bien formados', () => {
    expect(new Set(TAPAS).size).toBe(TAPAS.length);
    for (const tapa of TAPAS) expect(tapa).toMatch(/^[a-z]+(-[a-z]+)*$/);
  });

  it('esSlugMateria solo acepta las visibles', () => {
    expect(esSlugMateria('estructura-de-datos')).toBe(true);
    expect(esSlugMateria('quimica')).toBe(false);
    expect(esSlugMateria('')).toBe(false);
  });
});

describe('tapas y su color', () => {
  const materiasCss = readFileSync(join(RAIZ, 'src', 'styles', 'materias.css'), 'utf8');
  const tokens = variablesCss(readFileSync(join(RAIZ, 'src', 'styles', 'tokens.css'), 'utf8'));

  it('materias.css tiene exactamente una regla por tapa, y ninguna por slug', () => {
    const reglas = [...materiasCss.matchAll(/\[data-tapa='([a-z-]+)'\]/g)].map((r) => r[1]);
    expect([...reglas].sort()).toEqual([...TAPAS].sort());
    expect(materiasCss).not.toMatch(/\[data-materia=/);
  });

  it('cada regla da a la tapa sus tres valores, con los tokens de esa tapa', () => {
    const roles = [
      ['--materia', ''],
      ['--materia-oscuro', '-oscuro'],
      ['--materia-sobre-ink', '-sobre-ink'],
    ] as const;
    for (const tapa of TAPAS) {
      const bloque = new RegExp(`\\[data-tapa='${tapa}'\\]\\s*\\{([^}]*)\\}`).exec(
        materiasCss,
      )?.[1];
      for (const [propiedad, sufijo] of roles) {
        const esperado = `--tapa-${tapa}${sufijo}`;
        expect(bloque, `${tapa} ${propiedad}`).toContain(`${propiedad}: var(${esperado});`);
        expect(tokens.has(esperado), esperado).toBe(true);
      }
    }
  });

  it('dos materias del mismo semestre no comparten tapa, ni dos vecinas del estante', () => {
    const lista = listaDeMaterias(entradasReales());
    const porSemestre = new Map<number, string[]>();
    for (const materia of lista) {
      porSemestre.set(materia.semestre, [
        ...(porSemestre.get(materia.semestre) ?? []),
        materia.tapa,
      ]);
    }
    for (const [semestre, tapas] of porSemestre) {
      expect(new Set(tapas).size, `semestre ${String(semestre)}: ${tapas.join(', ')}`).toBe(
        tapas.length,
      );
    }
    // Vecinas en el estante completo y en el filtrado por área, que junta materias
    // de semestres distintos (el filtro por semestre deja vecinas que ya lo eran).
    const estantes = [lista, ...SITE.areas.map((a) => filtrarMaterias(lista, { area: a.slug }))];
    for (const estante of estantes) {
      estante.slice(1).forEach((materia, i) => {
        const anterior = estante[i];
        expect(materia.tapa, `${anterior?.slug ?? ''} / ${materia.slug}`).not.toBe(anterior?.tapa);
      });
    }
  });

  it('tapaDe devuelve la tapa del JSON de cada materia visible', () => {
    const porSlug = new Map(entradasReales().map(({ id, data }) => [id, data.tapa]));
    for (const slug of SITE.materiasVisibles) expect(tapaDe(slug), slug).toBe(porSlug.get(slug));
  });

  it('tapaDe falla ante una materia sin JSON válido', () => {
    expect(() => tapaDe('quimica' as SlugMateria)).toThrow(/no tiene un JSON válido/);
  });
});

describe('ordenarMaterias', () => {
  it('el semestre manda sobre el área y el nombre', () => {
    const orden = ordenarMaterias([
      m('z', 'Alfa', 4, 'ciencias-exactas'),
      m('y', 'Zeta', 3, 'computacion'),
    ]);
    expect(slugs(orden)).toEqual(['y', 'z']);
  });

  it('dentro del semestre, el área (orden de SITE.areas) manda sobre el nombre', () => {
    const orden = ordenarMaterias([
      m('c', 'Alfa', 3, 'computacion'),
      m('e', 'Zeta', 3, 'ciencias-exactas'),
    ]);
    expect(slugs(orden)).toEqual(['e', 'c']);
  });

  it('ordena por el nombre corto (el que se ve), no por el completo', () => {
    const orden = ordenarMaterias([
      m('u', 'Usabilidad', 4, 'computacion', 'Ingeniería de Usabilidad'),
      m('p', 'Modelos de Procesos', 4, 'computacion', 'Modelos de Procesos de Software'),
    ]);
    expect(slugs(orden)).toEqual(['p', 'u']);
  });

  it('con el mismo nombre corto desempata el completo y luego el slug', () => {
    const orden = ordenarMaterias([
      m('b', 'Igual', 3, 'computacion', 'Igual B'),
      m('y', 'Igual', 3, 'computacion', 'Igual A'),
      m('x', 'Igual', 3, 'computacion', 'Igual A'),
    ]);
    expect(slugs(orden)).toEqual(['x', 'y', 'b']);
    expect(slugs(ordenarMaterias([...orden].reverse()))).toEqual(['x', 'y', 'b']);
  });

  it('compara en español: tildes y mayúsculas no rompen el orden', () => {
    const orden = ordenarMaterias([
      m('o', 'modelos', 3, 'computacion'),
      m('e', 'Métodos', 3, 'computacion'),
      m('a', 'Álgebra', 3, 'computacion'),
    ]);
    expect(slugs(orden)).toEqual(['a', 'e', 'o']);
    // Por código, «B» (66) va antes que «a» (97): el orden en español no.
    expect(
      slugs(ordenarMaterias([m('b', 'Beta', 3, 'computacion'), m('a', 'alfa', 3, 'computacion')])),
    ).toEqual(['a', 'b']);
  });

  it('falla ante un área sin lugar en SITE.areas (no la esconde al final)', () => {
    const rara = m('r', 'Rara', 3, 'quimica' as SlugArea);
    expect(() => ordenarMaterias([rara, m('a', 'A', 3, 'computacion')])).toThrow(
      'Área sin orden en SITE.areas: «quimica».',
    );
  });

  it('devuelve una copia y acepta una lista vacía', () => {
    const lista = [m('b', 'B', 4, 'computacion'), m('a', 'A', 3, 'computacion')];
    const orden = ordenarMaterias(lista);
    expect(slugs(lista)).toEqual(['b', 'a']);
    expect(orden).not.toBe(lista);
    expect(ordenarMaterias([])).toEqual([]);
  });
});

describe('filtrarMaterias', () => {
  const lista = [
    m('a', 'A', 3, 'ciencias-exactas'),
    m('b', 'B', 3, 'computacion'),
    m('c', 'C', 4, 'computacion'),
  ];

  it('sin filtro devuelve todas, en el mismo orden', () => {
    expect(slugs(filtrarMaterias(lista, {}))).toEqual(['a', 'b', 'c']);
  });

  it('por área, por semestre y por los dos', () => {
    expect(slugs(filtrarMaterias(lista, { area: 'computacion' }))).toEqual(['b', 'c']);
    expect(slugs(filtrarMaterias(lista, { semestre: 3 }))).toEqual(['a', 'b']);
    expect(slugs(filtrarMaterias(lista, { area: 'computacion', semestre: 3 }))).toEqual(['b']);
  });

  it('un filtro sin coincidencias devuelve una lista vacía', () => {
    expect(filtrarMaterias(lista, { semestre: 9 })).toEqual([]);
  });
});

describe('listaDeMaterias (datos reales)', () => {
  it('las seis materias en el orden del estante', () => {
    expect(slugs(listaDeMaterias(entradasReales()))).toEqual([
      'estadistica',
      'metodos-numericos',
      'estructura-de-datos',
      'modelos-discretos',
      'modelos-de-procesos',
      'usabilidad',
    ]);
  });

  it('en una lista mezclada omite las no visibles y conserva las visibles con su slug', () => {
    const reales = entradasReales();
    const [primera] = reales;
    if (primera === undefined) throw new Error('Sin materias');
    const lista = listaDeMaterias([{ id: 'quimica', data: primera.data }, ...reales]);
    expect(lista).toHaveLength(SITE.materiasVisibles.length);
    expect(slugs(lista)).not.toContain('quimica');
    expect(lista.find((x) => x.slug === primera.id)?.nombre).toBe(primera.data.nombre);
  });
});
