// Piezas comunes de las islas de ordenación (islands/ordenacion.ts: barras y
// cubetas) y de mezcla (islands/mezcla.ts: cintas): buscar en el build los
// enganches de ControlesOrdenacion.astro, copiar la línea de código del paso
// desde el <template> (nunca se arma HTML con texto) y los ejemplos.

/** Nombres de línea seguros para un selector (los de los motores lo son). */
const NOMBRE_LINEA = /^[A-Za-z0-9]+$/;

export interface Piezas {
  readonly vivo: HTMLElement;
  readonly cuenta: HTMLElement;
  readonly mensaje: HTMLElement;
  readonly codigo: HTMLElement;
  readonly plantillas: ReadonlyMap<string, HTMLElement>;
  readonly variables: HTMLElement;
  readonly entrada: HTMLInputElement;
  readonly form: HTMLFormElement;
  readonly ejemplos: readonly HTMLElement[];
}

/** Las piezas comunes del build, o undefined si falta alguna o alguna línea del motor. */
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
    codigo === null ||
    plantilla === null ||
    variables === null ||
    entrada === null ||
    form === null
  ) {
    return undefined;
  }
  const plantillas = new Map<string, HTMLElement>();
  for (const nombre of nombres) {
    if (!NOMBRE_LINEA.test(nombre)) return undefined;
    const p = plantilla.content.querySelector<HTMLElement>(`[data-linea="${nombre}"]`);
    if (p === null) return undefined;
    plantillas.set(nombre, p);
  }
  const ejemplos = [...vivo.querySelectorAll<HTMLElement>('[data-orden-ejemplo]')];
  return { vivo, cuenta, mensaje, codigo, plantillas, variables, entrada, form, ejemplos };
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

/** Copia en el párrafo del código la línea del paso (del <template> del build). */
export function pintarCodigo(p: Piezas, nombre: string): void {
  const plantilla = p.plantillas.get(nombre);
  if (plantilla === undefined) {
    // piezas() ya comprobó todas las líneas del motor: esto no debería pasar.
    console.error(`Ordenación: el paso usa la línea «${nombre}», que el build no dejó.`);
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
