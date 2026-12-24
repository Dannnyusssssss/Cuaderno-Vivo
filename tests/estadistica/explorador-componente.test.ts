// El HTML del explorador de distribuciones: nombres accesibles, campos del
// ejemplo, botón sin activar hasta que monta la isla, sin estilos en línea.
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { beforeAll, describe, expect, it } from 'vitest';
import ExploradorDistribuciones from '../../src/components/estadistica/ExploradorDistribuciones.astro';
import { etiquetas } from '../../scripts/lib/dist.ts';

describe('ExploradorDistribuciones', () => {
  let contenedor: AstroContainer;
  beforeAll(async () => {
    contenedor = await AstroContainer.create();
  });
  const pintar = (props: Record<string, unknown>) =>
    contenedor.renderToString(ExploradorDistribuciones, { props });

  it('pinta el ejemplo en el build y muestra solo sus campos', async () => {
    const html = await pintar({ id: 'explorador', distribucion: 'normal' });
    const todas = etiquetas(html);
    const grupos = todas.filter((e) => e.atributos.has('data-parametros'));
    expect(grupos).toHaveLength(7);
    expect(
      grupos
        .filter((e) => !e.atributos.has('hidden'))
        .map((e) => e.atributos.get('data-parametros')),
    ).toEqual(['normal']);
    const boton = todas.find((e) => e.nombre === 'button');
    expect(boton?.atributos.get('aria-disabled')).toBe('true');
    expect(html).toContain('P(494 ≤ X ≤ 510) = ');
    expect(todas.some((e) => e.atributos.has('style'))).toBe(false);
  });

  it('cada campo tiene su etiqueta y los id no se repiten', async () => {
    const todas = etiquetas(await pintar({ id: 'explorador', distribucion: 'binomial' }));
    const ids = todas.flatMap((e) => e.atributos.get('id') ?? []);
    expect(new Set(ids).size).toBe(ids.length);
    const para = new Set(todas.flatMap((e) => e.atributos.get('for') ?? []));
    for (const campo of todas.filter((e) => ['input', 'select'].includes(e.nombre))) {
      expect(para.has(campo.atributos.get('id') ?? '')).toBe(true);
    }
  });

  it('rechaza props inválidas', async () => {
    await expect(pintar({ id: 'Mal id', distribucion: 'normal' })).rejects.toThrow(/«id»/);
    await expect(pintar({ id: 'x', distribucion: 'gamma' })).rejects.toThrow(/«distribucion»/);
    await expect(pintar({ id: 'x', distribucion: 'normal', evento: 'z' })).rejects.toThrow(
      /«evento»/,
    );
    await expect(pintar({ id: 'x', distribucion: 'normal', color: 'z' })).rejects.toThrow(
      /desconocida/,
    );
  });
});
