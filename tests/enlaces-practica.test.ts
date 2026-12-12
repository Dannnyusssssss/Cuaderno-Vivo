// Enlaces de la teoría a los ejercicios propuestos («Practica este tema en
// Práctica: …», desde la 1.3): cada ancla es la que genera Propuestos.astro para
// un propuesto de la misma unidad, y el texto del enlace empieza con el título de
// su meta.json, el mismo que el lector ve al llegar.

import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { leerMeta } from '../src/lib/ejercicios-cpp.ts';
import { idPropuesto } from '../src/lib/propuestos.ts';

const CARPETA = 'src/content/unidades/estructura-de-datos';
const unidades = readdirSync(CARPETA).filter((f) => f.endsWith('.mdx'));

/** Las rutas de los ejercicios del bloque `propuestos:` del frontmatter. */
function propuestosDe(mdx: string): string[] {
  const frontmatter = mdx.split(/^---$/m)[1] ?? '';
  const desde = frontmatter.search(/^propuestos:/m);
  if (desde === -1) return [];
  const resto = frontmatter.slice(desde + 'propuestos:'.length);
  const fin = resto.search(/^\S/m);
  const bloque = fin === -1 ? resto : resto.slice(0, fin);
  return [...bloque.matchAll(/^ {2}- ejercicio: (\S+)$/gm)].map((m) => m[1] ?? '');
}

describe.each(unidades)('%s: enlaces a la Práctica', (archivo) => {
  const mdx = readFileSync(`${CARPETA}/${archivo}`, 'utf8');
  const cuerpo = mdx.split(/^---$/m).slice(2).join('---');
  const enlaces = [...cuerpo.matchAll(/\[([^\]]+)\]\(#(propuesto-[^)]+)\)/g)].map((m) => ({
    texto: m[1] ?? '',
    ancla: m[2] ?? '',
  }));
  const propuestos = propuestosDe(mdx);

  it('cada ancla es un propuesto de la unidad y el texto empieza con su título', () => {
    for (const { texto, ancla } of enlaces) {
      const ejercicio = propuestos.find((p) => idPropuesto(p) === ancla);
      expect(ejercicio, ancla).toBeDefined();
      if (ejercicio !== undefined)
        expect(texto, ancla).toMatch(new RegExp(`^${escapar(leerMeta(ejercicio).titulo)}`));
    }
  });

  it('cada enlace a la Práctica dice que salta a la Práctica', () => {
    for (const { ancla } of enlaces) {
      const linea = cuerpo.split('\n').find((l) => l.includes(`(#${ancla})`)) ?? '';
      expect(linea, ancla).toMatch(/^Practica este tema en Práctica: /);
    }
  });
});

describe.each([
  ['1-3-listas.mdx', 4],
  ['1-4-pilas.mdx', 6],
  ['1-5-colas.mdx', 5],
  ['2-1-ordenacion-interna.mdx', 1],
  ['2-2-ordenacion-externa.mdx', 1],
  ['2-3-busqueda.mdx', 1],
])('%s enlaza a todos sus propuestos', (archivo, cuantos) => {
  it('desde el final de sus subtemas', () => {
    const mdx = readFileSync(`${CARPETA}/${archivo}`, 'utf8');
    const anclas = [...mdx.matchAll(/\(#(propuesto-[^)]+)\)/g)].map((m) => m[1]);
    const propuestos = propuestosDe(mdx);
    expect(propuestos).toHaveLength(cuantos);
    expect(new Set(anclas)).toEqual(new Set(propuestos.map(idPropuesto)));
  });
});

function escapar(texto: string): string {
  return texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
