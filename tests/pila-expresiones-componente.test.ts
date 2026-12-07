// La pila de expresiones pintada en el build (DESIGN.md §5, «Pila de
// expresiones»): dos caras (la viva en el paso 0 con todas sus filas y los
// controles inactivos; la estática, la tabla terminada del ejemplo con su
// resultado), sin estilos en línea (CSP) y las props con lista blanca.
import { readFileSync } from 'node:fs';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import { etiquetas } from '../scripts/lib/dist.ts';
import PilaExpresiones from '../src/components/PilaExpresiones.astro';
import { COMPONENTES_MDX } from '../src/config/mdx.ts';

const pintar = async (props: Record<string, unknown>): Promise<string> => {
  const contenedor = await AstroContainer.create();
  return contenedor.renderToString(PilaExpresiones, { props });
};
const cara = (html: string, nombre: 'vivo' | 'estatico'): string =>
  nombre === 'vivo'
    ? html.slice(html.indexOf('data-pexp-cara="vivo"'), html.indexOf('data-pexp-cara="estatico"'))
    : html.slice(html.indexOf('data-pexp-cara="estatico"'));

describe('PilaExpresiones', () => {
  it('sin JS solo se ve la cara estática: ninguna regla de .pexp__cara declara display', () => {
    // La viva se oculta en recursion.css (.pexp__vivo { display: none }); expresiones.css va
    // después con la misma especificidad: un display en .pexp__cara mostraría las dos caras.
    const css = readFileSync('src/styles/expresiones.css', 'utf8');
    const bloque = /\.pexp__cara \{([^}]*)\}/.exec(css)?.[1] ?? '';
    expect(bloque).not.toContain('display');
    expect(css).not.toMatch(/\.pexp__vivo[^{]*\{[^}]*display/);
    const recursion = readFileSync('src/styles/recursion.css', 'utf8');
    expect(recursion).toMatch(/\.hanoi__vivo,\s*\.pexp__vivo \{\s*display: none;/);
  });

  it('está en el registro cerrado de componentes MDX', () => {
    expect(COMPONENTES_MDX).toContain('PilaExpresiones');
  });

  it('cara viva: paso 0, todas las filas vacías y los controles inactivos', async () => {
    const html = await pintar({ titulo: 'De infija a postfija' });
    const todas = etiquetas(html);
    expect(todas.filter((e) => e.atributos.has('style'))).toEqual([]);
    expect(
      todas
        .filter((e) => e.atributos.has('data-pexp-cara'))
        .map((e) => e.atributos.get('data-pexp-cara')),
    ).toEqual(['vivo', 'estatico']);
    const controles = todas.filter((e) => e.nombre === 'button' || e.nombre === 'input');
    // 3 pestañas + 2 «Convertir a» + 3 pasos + Usar + 9 ejemplos + el campo.
    expect(controles).toHaveLength(19);
    expect(controles.every((b) => b.atributos.get('aria-disabled') === 'true')).toBe(true);
    expect(controles.every((b) => b.atributos.get('tabindex') === '-1')).toBe(true);
    const vivo = cara(html, 'vivo');
    expect(vivo).toContain('Paso 0 de 10');
    expect(vivo.match(/data-estado="falta"/g)).toHaveLength(10);
    expect(vivo).toContain('Postfija: <span>(al terminar)</span>');
    expect(vivo).toContain('value="a + b * (c - d)"');
    // Sin maxlength: pegar algo largo no se recorta en silencio; el borde dice cuánto sobra.
    expect(vivo).not.toContain('maxlength');
    expect(vivo).toContain('(hasta 60 caracteres)');
    // Los ejemplos de las otras pestañas están, pero ocultos.
    expect(vivo.match(/data-pexp-ejemplos="[a-z]+" hidden/g)).toHaveLength(2);
  });

  it('cara estática: la tabla terminada con su resultado', async () => {
    const estatico = cara(await pintar({ titulo: 'Conversión' }), 'estatico');
    expect(estatico.match(/data-estado="hecho"/g)).toHaveLength(10);
    expect(estatico).toContain('Postfija: a b c d - * +');
    expect(estatico).toContain('<td>+ * ( -</td>');
  });

  it('pestaña evaluar: la fila del error y el resultado con el porqué', async () => {
    const html = await pintar({ titulo: 'Evaluar', pestana: 'evaluar' });
    expect(cara(html, 'vivo')).toContain('Resultado: <span>(al terminar)</span>');
    expect(cara(html, 'vivo')).toContain('Operación');
    expect(cara(html, 'estatico')).toContain('Resultado: 26');
    const par = await pintar({ titulo: 'Paréntesis', pestana: 'parentesis' });
    expect(cara(par, 'estatico')).toContain('✓ Están balanceados');
    expect(cara(par, 'vivo')).toMatch(/data-pexp-destino hidden/);
  });

  it.each([
    { titulo: '' },
    { titulo: 'x', pestana: 'prefija' },
    { titulo: 'x', pestana: 1 },
    { titulo: 'x', expresion: 'a + b' },
    { titulo: 'x', esencial: 'si' },
    { titulo: '¡¡¡!!!' },
  ])('rechaza props fuera de la lista blanca (%o)', async (props) => {
    await expect(pintar(props)).rejects.toThrow();
  });
});
