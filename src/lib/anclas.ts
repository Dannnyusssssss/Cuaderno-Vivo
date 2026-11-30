// Anclas de los subtemas: «## 1.3.2 Operaciones básicas» → id «1-3-2», igual
// que la numeración del sílabo y la URL de las unidades. Lógica pura.

const NUMERO_SUBTEMA = /^\s*((?:0|[1-9][0-9]?)(?:\.[1-9][0-9]?){1,2})(?=\s)/;

/** Id del subtema si el título empieza con su número («0.4», «1.3.2»); si no, null. */
export function anclaDeSubtema(titulo: string): string | null {
  const m = NUMERO_SUBTEMA.exec(titulo);
  return m?.[1] === undefined ? null : m[1].replaceAll('.', '-');
}
