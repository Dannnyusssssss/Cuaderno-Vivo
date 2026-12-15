// Piezas comunes de las islas de ordenación (islands/ordenacion.ts: barras y
// cubetas), de mezcla (islands/mezcla.ts: cintas), de búsqueda, de la tabla
// hash, de los árboles (islands/arbol-binario.ts, arbol-multivia.ts) y de los
// grafos (islands/grafo-vivo.ts, solo la línea de código): buscar en el build los
// enganches de ControlesOrdenacion.astro, copiar la línea de código del paso
// desde el <template> (nunca se arma HTML con texto) y los ejemplos.

/**
 * Nombres de línea seguros para un selector (los de los motores lo son): «cmp» o,
 * en los árboles, «función.nombre» («insertar.menor»).
 */
const NOMBRE_LINEA = /^[A-Za-z0-9]+(?:\.[A-Za-z0-9]+)?$/;

/** La plantilla de los pasos de resumen de los árboles (sin línea nueva). */
const RESUMEN = 'resumen';

export interface Piezas {
  readonly vivo: HTMLElement;
  readonly cuenta: HTMLElement;
  readonly mensaje: HTMLElement;
  /** El párrafo de la línea de código; null en un bloque sin programa (el árbol B+). */
  readonly codigo: HTMLElement | null;
  readonly plantillas: ReadonlyMap<string, HTMLElement>;
  readonly variables: HTMLElement;
  readonly entrada: HTMLInputElement;
  readonly form: HTMLFormElement;
  readonly ejemplos: readonly HTMLElement[];
}

/**
 * Las piezas comunes del build, o undefined si falta alguna o alguna línea del
 * motor. Sin nombres de línea (el árbol B+), el bloque no lleva línea de código.
 */
export function piezas(raiz: HTMLElement, nombres: readonly string[]): Piezas | undefined {
  const vivo = raiz.querySelector<HTMLElement>('[data-orden-cara="vivo"]');
  if (vivo === null) return undefined;
  const cuenta = vivo.querySelector<HTMLElement>('[data-rec-cuenta]');
  const mensaje = vivo.querySelector<HTMLElement>('[data-rec-mensaje]');
  const codigo = vivo.querySelector<HTMLElement>('[data-orden-codigo]');
  const plantilla = vivo.querySelector<HTMLTemplateElement>('template[data-orden-lineas]');
  const variables = vivo.querySelector<HTMLElement>('[data-orden-variables]');
  const entrada = vivo.querySelector<HTMLInputElement>('[data-rec-entrada]');
  const form = vivo.querySelector<HTMLFormElement>('[data-rec-datos]');
  if (
    cuenta === null ||
    mensaje === null ||
    (nombres.length > 0 && (codigo === null || plantilla === null)) ||
    variables === null ||
    entrada === null ||
    form === null
  ) {
    return undefined;
  }
  const plantillas = leerPlantillas(plantilla, nombres);
  if (plantillas === undefined) return undefined;
  const ejemplos = [...vivo.querySelectorAll<HTMLElement>('[data-orden-ejemplo]')];
  return { vivo, cuenta, mensaje, codigo, plantillas, variables, entrada, form, ejemplos };
}

/**
 * Las líneas de los nombres del motor en la plantilla del build (y la de
 * resumen, si la hay); undefined si falta alguna o un nombre no es seguro.
 */
export function leerPlantillas(
  plantilla: HTMLTemplateElement | null,
  nombres: readonly string[],
): ReadonlyMap<string, HTMLElement> | undefined {
  const plantillas = new Map<string, HTMLElement>();
  for (const nombre of nombres) {
    if (!NOMBRE_LINEA.test(nombre)) return undefined;
    const p = plantilla?.content.querySelector<HTMLElement>(`[data-linea="${nombre}"]`) ?? null;
    if (p === null) return undefined;
    plantillas.set(nombre, p);
  }
  const resumen = plantilla?.content.querySelector<HTMLElement>(`[data-linea="${RESUMEN}"]`);
  if (resumen) plantillas.set(RESUMEN, resumen);
  return plantillas;
}

export function elemento<K extends keyof HTMLElementTagNameMap>(
  etiqueta: K,
  clase: string,
  texto?: string,
): HTMLElementTagNameMap[K] {
  const el = document.createElement(etiqueta);
  el.className = clase;
  if (texto !== undefined) el.textContent = texto;
  return el;
}

/**
 * Copia en el párrafo del código la línea del paso (del <template> del build);
 * null es un paso de resumen. En un bloque sin programa no hace nada.
 */
export function pintarCodigo(
  p: Pick<Piezas, 'codigo' | 'plantillas'>,
  nombre: string | null,
): void {
  if (p.codigo === null) return;
  const plantilla = p.plantillas.get(nombre ?? RESUMEN);
  if (plantilla === undefined) {
    // piezas() ya comprobó todas las líneas del motor: esto no debería pasar.
    console.error(`Ordenación: el paso usa la línea «${String(nombre)}», que el build no dejó.`);
    p.codigo.replaceChildren();
    return;
  }
  p.codigo.replaceChildren(...[...plantilla.childNodes].map((n) => n.cloneNode(true)));
}

/** Ejemplos: escriben la lista en el campo y la envían (pasa por la misma validación). */
export function prepararEjemplos(p: Piezas, listas: readonly (readonly number[])[]): void {
  for (const b of p.ejemplos) {
    b.addEventListener('click', () => {
      const k = Number(b.dataset['ordenEjemplo']);
      const valores = Number.isSafeInteger(k) ? listas[k] : undefined;
      if (valores === undefined) return;
      p.entrada.value = valores.join(' ');
      p.form.requestSubmit();
    });
  }
}

export const fallar = (raiz: HTMLElement, bloque: string): void => {
  console.error(`${bloque}: falta una pieza del build; queda la versión estática.`);
  raiz.dataset['sinIsla'] = '';
};
