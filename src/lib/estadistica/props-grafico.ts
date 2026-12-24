// Props comunes de los gráficos de Estadística, validadas con lista blanca (en
// MDX no hay tipos): título, nombres de los ejes y marca «esencial».

import { marcaEsencial, sinPropsDesconocidas, textoDeProp } from '../bloques.ts';
import { sinAtributosDeAlcance } from './props.ts';

export interface PropsComunes {
  readonly titulo: string;
  readonly nombreX: string | undefined;
  readonly nombreY: string | undefined;
  readonly esencial: '' | undefined;
}

const COMUNES = ['titulo', 'nombreX', 'nombreY', 'esencial'] as const;

export function propsComunes(
  entrada: object,
  propias: readonly string[],
  componente: string,
): PropsComunes {
  const props = sinAtributosDeAlcance(entrada);
  sinPropsDesconocidas(props, [...COMUNES, ...propias], componente);
  const opcional = (campo: 'nombreX' | 'nombreY') =>
    props[campo] === undefined
      ? undefined
      : textoDeProp(props[campo], 40, `${componente}: «${campo}»`);
  return {
    titulo: textoDeProp(props['titulo'], 120, `${componente}: «titulo»`),
    nombreX: opcional('nombreX'),
    nombreY: opcional('nombreY'),
    esencial: marcaEsencial(props['esencial'], componente),
  };
}
