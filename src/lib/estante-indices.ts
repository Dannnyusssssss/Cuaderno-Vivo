// Hoja de índices del estante: una regla por posición, sin estilos en línea.

const COMENTARIO =
  '/* Generado por scripts/generar-estante-indices.ts; no editar a mano. Índices del estante sin estilos en línea: la CSP no admite atributos style y sibling-index() aún no es Baseline. */';

/** Devuelve el contenido exacto de `src/styles/estante-indices.css`. */
export function cssIndicesEstante(max: number): string {
  if (!Number.isInteger(max) || max < 1 || max > 200) {
    throw new Error(
      `cssIndicesEstante: max debe ser un entero entre 1 y 200 (recibido ${String(max)}).`,
    );
  }
  const bloques: string[] = [COMENTARIO];
  for (let i = 0; i < max; i++) {
    bloques.push(`.estante__item[data-i='${String(i)}'] {\n  --i: ${String(i)};\n}`);
  }
  for (let n = 1; n <= max; n++) {
    bloques.push(`.estante__fila[data-n='${String(n)}'] {\n  --n: ${String(n)};\n}`);
  }
  return `${bloques.join('\n\n')}\n`;
}
