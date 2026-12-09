// Remisiones de las trampas (que se ven en Esencial) a lo que solo se ve en
// Completo: una pestaña de un simulador sin `esencial` o la Práctica. Cada una
// debe decirlo («en el modo Completo»), para no mandar al lector a algo que no
// encuentra (pendiente del Hito 3.2 E, cerrado en el 3.3 D).

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ESCENARIOS_MEMORIA } from '../src/engines/escenarios/index.ts';

const UNIDADES = [
  'src/content/unidades/estructura-de-datos/00-bases.mdx',
  'src/content/unidades/estructura-de-datos/1-1-tda.mdx',
  'src/content/unidades/estructura-de-datos/1-2-recursividad.mdx',
  'src/content/unidades/estructura-de-datos/1-3-listas.mdx',
  'src/content/unidades/estructura-de-datos/1-4-pilas.mdx',
  'src/content/unidades/estructura-de-datos/1-5-colas.mdx',
];
const AVISO = 'modo Completo';

/** El bloque `trampas:` del frontmatter (hasta la siguiente clave de primer nivel). */
function trampasDe(mdx: string): string {
  const frontmatter = mdx.split(/^---$/m)[1] ?? '';
  const desde = frontmatter.search(/^trampas:/m);
  if (desde === -1) return '';
  const resto = frontmatter.slice(desde + 'trampas:'.length);
  const fin = resto.search(/^\S/m);
  return fin === -1 ? resto : resto.slice(0, fin);
}

/** Lo que sigue a una remisión hasta el siguiente «)», donde va el aviso. */
const hastaParentesis = (texto: string, desde: number): string => {
  const cierre = texto.indexOf(')', desde);
  // Sin «)» después, el aviso no tiene dónde ir: la prueba falla en vez de mirar todo lo que sigue.
  expect(cierre, `remisión sin «(…)» en: ${texto.slice(desde, desde + 60)}`).toBeGreaterThan(-1);
  return texto.slice(desde, cierre + 1);
};

describe.each(UNIDADES)('%s: remisiones de las trampas', (ruta) => {
  const mdx = readFileSync(ruta, 'utf8');
  const trampas = trampasDe(mdx);
  const simuladores = [...mdx.matchAll(/<SimuladorMemoria escenario="([a-z-]+)"([^>]*)\/>/g)].map(
    (m) => ({ escenario: m[1] ?? '', esencial: /\besencial\b/.test(m[2] ?? '') }),
  );
  // Un escenario del MDX puede no estar en el registro (el build ya fallaría): se busca sin suponerlo.
  const registro: Readonly<Record<string, { readonly variantes: readonly { titulo: string }[] }>> =
    ESCENARIOS_MEMORIA;
  const titulos = (esencial: boolean) =>
    new Set(
      simuladores
        .filter((s) => s.esencial === esencial)
        .flatMap((s) => {
          expect(Object.hasOwn(registro, s.escenario), s.escenario).toBe(true);
          return (registro[s.escenario]?.variantes ?? []).map((v) => v.titulo);
        }),
    );
  // Solo los títulos que no están también en un simulador visible en Esencial.
  const visibles = titulos(true);
  const ocultos = [...titulos(false)].filter((t) => !visibles.has(t));

  it('hay trampas y simuladores que revisar (la prueba no pasa en vacío)', () => {
    expect(trampas.length).toBeGreaterThan(100);
    // Una unidad con todos sus simuladores en Esencial no tiene pestañas ocultas a
    // las que remitir; aun así debe tener simuladores (si no, no hay nada que revisar).
    expect(ocultos.length + visibles.size).toBeGreaterThan(0);
  });

  it('cada remisión a una pestaña que no se ve en Esencial dice «en el modo Completo»', () => {
    for (const titulo of ocultos) {
      const marca = `«${titulo}»`;
      for (let i = trampas.indexOf(marca); i !== -1; i = trampas.indexOf(marca, i + 1)) {
        expect(hastaParentesis(trampas, i), marca).toContain(AVISO);
      }
    }
  });

  it('cada «¿Y si …?» que citan las trampas es una pestaña de un simulador de la unidad', () => {
    const todas = new Set([...visibles, ...ocultos]);
    const citadas = [...trampas.matchAll(/«(¿Y si [^»]+)»/g)].map((m) => m[1] ?? '');
    // Si la unidad cita alguna, debe existir; así la prueba no pasa en vacío donde no hay ocultas.
    for (const titulo of citadas) expect(todas.has(titulo), titulo).toBe(true);
  });

  it('cada remisión a la Práctica (solo Completo) también lo dice', () => {
    for (let i = trampas.indexOf('(Práctica'); i !== -1; i = trampas.indexOf('(Práctica', i + 1)) {
      expect(hastaParentesis(trampas, i)).toContain(AVISO);
    }
  });
});
