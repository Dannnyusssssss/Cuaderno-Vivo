// Categorías de los gráficos de barras y sectores: nombre corto y valor finito
// no negativo, con tope de cantidad y sin nombres repetidos.

import { tieneCaracteresDeControl } from '../esquemas-contenido.ts';
import { CATEGORIAS_MAXIMAS, ErrorGrafico, MAGNITUD_MAXIMA } from './graficos.ts';

export interface Categoria {
  readonly nombre: string;
  readonly valor: number;
}

export function categoriasValidas(
  valor: unknown,
  componente: string,
  maximo = CATEGORIAS_MAXIMAS,
): Categoria[] {
  if (!Array.isArray(valor) || valor.length === 0 || valor.length > maximo) {
    throw new ErrorGrafico(componente, `«categorias» lleva de 1 a ${String(maximo)} elementos.`);
  }
  const nombres = new Set<string>();
  return valor.map((c: unknown, i) => {
    const donde = `«categorias».${String(i)}`;
    if (typeof c !== 'object' || c === null)
      throw new ErrorGrafico(componente, `${donde} debe ser { nombre, valor }.`);
    const claves = Object.keys(c);
    if (claves.some((k) => k !== 'nombre' && k !== 'valor')) {
      throw new ErrorGrafico(componente, `${donde} solo lleva «nombre» y «valor».`);
    }
    const { nombre, valor: v } = c as { nombre?: unknown; valor?: unknown };
    if (typeof nombre !== 'string') throw new ErrorGrafico(componente, `${donde}: falta «nombre».`);
    const limpio = nombre.trim();
    if (limpio === '' || limpio.length > 24 || tieneCaracteresDeControl(limpio)) {
      throw new ErrorGrafico(
        componente,
        `${donde}: nombre vacío, de más de 24 caracteres o con caracteres de control.`,
      );
    }
    if (nombres.has(limpio.toLocaleLowerCase('es')))
      throw new ErrorGrafico(componente, `${donde}: nombre repetido.`);
    nombres.add(limpio.toLocaleLowerCase('es'));
    if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > MAGNITUD_MAXIMA) {
      throw new ErrorGrafico(
        componente,
        `${donde}: «valor» debe ser un número finito no negativo.`,
      );
    }
    return { nombre: limpio, valor: v };
  });
}
