// Hoja de nombres de la transición compartida: el libro de cada materia lleva el
// mismo view-transition-name en el estante, el menú y la ficha. Sin estilos en
// línea: una regla por materia, generada a partir de los slugs (validados aquí
// antes de llegar al CSS).

const COMENTARIO =
  '/* Generado por scripts/generar-transiciones.ts; no editar a mano. Nombre de la transición compartida de cada libro, sin estilos en línea. */';

const SLUG_VALIDO = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Nombre de la transición de una materia; lanza si el slug no es seguro para CSS. */
export function nombreTransicion(slug: string): string {
  if (!SLUG_VALIDO.test(slug) || slug.length > 60) {
    throw new Error(`nombreTransicion: slug inválido «${slug}».`);
  }
  return `cuaderno-${slug}`;
}

/** Devuelve el contenido exacto de `src/styles/transiciones.css`. */
export function cssTransiciones(slugs: readonly string[]): string {
  if (slugs.length === 0) {
    throw new Error('cssTransiciones: hace falta al menos una materia.');
  }
  if (new Set(slugs).size !== slugs.length) {
    throw new Error('cssTransiciones: hay slugs repetidos.');
  }
  const bloques: string[] = [COMENTARIO];
  for (const slug of slugs) {
    bloques.push(
      `.libro[data-transicion][data-materia='${slug}'] {\n  view-transition-name: ${nombreTransicion(slug)};\n}`,
    );
  }
  return `${bloques.join('\n\n')}\n`;
}
