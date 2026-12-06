// Isla de «Estudio» (DESIGN.md §5). Monta sobre el HTML del build, que ya
// pinta la cara viva (el CSS la elige con `scripting: enabled`): cambia
// atributos (data-activa, aria-pressed, tabindex, role, hidden), mueve nodos
// que ya trae la página y, en el código, mete la primera línea de cada tramo en
// un <button> (createElement; nunca HTML en texto).
//
// - El cursor encima solo ilumina la línea (CSS): no cambia el panel.
// - Clic, toque, ↑ ↓ (Inicio, Fin) o Intro eligen la parte; tocar la elegida o
//   Esc la sueltan; Esc desde la explicación devuelve el foco al código.
// - El artefacto es una sola parada de Tab: la primera línea de cada tramo
//   lleva un <button> (en el diagrama, la primera parte es el botón) con
//   tabindex itinerante. La lista de líneas sigue siendo lista (Hito 4 P1: un
//   `li role="button"` dejaba el árbol de accesibilidad mal formado); el SVG
//   deja de ser una imagen.
// - En celular (< 64rem) la explicación se muestra bajo la línea tocada o, en
//   el diagrama, justo debajo del diagrama.

import { tramoTrasTecla, tramoTrasToque } from '../lib/estudio-teclado.ts';

/** La misma frontera que el CSS del componente (`width < 64rem`). */
const ESTRECHO = '(width < 64rem)';

/** Una línea del código (<li>) o una parte del diagrama (<g> del SVG). */
type Fila = HTMLElement | SVGElement;

/** Mete el contenido de una línea en un <button> (mismo aspecto, por CSS) y lo devuelve. */
function botonEnLinea(linea: HTMLElement): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'estudio__boton';
  b.append(...linea.childNodes);
  linea.append(b);
  return b;
}

/**
 * Lo que se anuncia al elegir: «Línea 8, Atributo. `sig` guarda…» o, en el
 * diagrama, la etiqueta de la parte («Atributo: privado sig de tipo puntero
 * a Nodo. …»), porque «- sig : Nodo*» se lee mal en voz alta.
 */
function textoDeEntrada(entrada: HTMLElement, etiqueta: string | undefined): string {
  const ref = entrada.querySelector('.estudio__lineas-ref')?.textContent.trim() ?? '';
  const tipo = entrada.querySelector('.estudio__tipo')?.textContent.trim() ?? '';
  const corta = entrada.querySelector('[data-estudio-corta]')?.textContent.trim() ?? '';
  return etiqueta === undefined ? `${ref}, ${tipo}. ${corta}` : `${etiqueta}. ${corta}`;
}

/** El tramo de una fila (`data-tramo` del build), o null si no es un entero válido. */
function tramoDe(fila: Fila, total: number): number | null {
  const n = Number(fila.dataset['tramo']);
  return Number.isInteger(n) && n >= 0 && n < total ? n : null;
}

export function montarEstudio(raiz: HTMLElement): void {
  if (raiz.dataset['vivo'] !== undefined) return;
  // Sin una pieza del build, el bloque vuelve a su versión sin JS: se lee entero.
  const sinIsla = (): void => {
    raiz.dataset['sinIsla'] = '';
  };
  const esDiagrama = raiz.dataset['estudioTipo'] === 'uml';
  const codigo = raiz.querySelector<HTMLElement>('[data-estudio-artefacto]');
  // La lista de líneas o el SVG del diagrama: lo que deja de anunciarse como tal.
  const lista = codigo?.querySelector(esDiagrama ? 'svg' : '.estudio__lineas') ?? null;
  const panel = raiz.querySelector<HTMLElement>('[data-estudio-panel]');
  const debajo = raiz.querySelector<HTMLElement>('[data-estudio-debajo]');
  const estado = raiz.querySelector<HTMLElement>('[data-estudio-estado]');
  const vacio = raiz.querySelector<HTMLElement>('[data-estudio-vacio]');
  if (codigo === null || lista === null || panel === null || debajo === null || estado === null) {
    sinIsla();
    return;
  }

  const selectorFila = esDiagrama ? '.uml__parte' : '.estudio__linea';
  const filas = [...lista.querySelectorAll<Fila>(selectorFila)];
  const entradas = [...panel.querySelectorAll<HTMLElement>('[data-entrada]')];
  const total = entradas.length;
  const filasDe = (t: number): Fila[] => filas.filter((f) => f.dataset['tramo'] === String(t));
  // La primera fila de cada tramo: donde va la explicación en celular.
  const posibles = entradas.map((_, t) => filasDe(t)[0]);
  if (total === 0 || posibles.some((c) => c === undefined)) {
    sinIsla();
    return;
  }
  const cabezas = posibles.filter((c): c is Fila => c !== undefined);
  const cabeza = (t: number): Fila | undefined => cabezas[t];

  if (esDiagrama) {
    // Una imagen no tiene partes que se puedan elegir: el SVG pasa a ser un grupo
    // (con su título y su descripción) y cada botón se nombra con su etiqueta.
    // Las demás partes de un tramo las nombra ya la etiqueta de su botón.
    lista.setAttribute('role', 'group');
    for (const f of filas) if (!cabezas.includes(f)) f.setAttribute('aria-hidden', 'true');
  }
  // Lo que recibe el foco: en el código, un <button> dentro de la línea; en el
  // diagrama, la parte (en un SVG no cabe un <button>).
  const botones: Fila[] = cabezas.map((c) =>
    esDiagrama || !(c instanceof HTMLElement) ? c : botonEnLinea(c),
  );
  const boton = (t: number): Fila | undefined => botones[t];
  botones.forEach((b, t) => {
    const etiqueta = b.dataset['etiqueta'];
    if (esDiagrama && etiqueta !== undefined) b.setAttribute('aria-label', etiqueta);
    if (esDiagrama) b.setAttribute('role', 'button');
    b.setAttribute('aria-pressed', 'false');
    b.setAttribute('aria-controls', entradas[t]?.id ?? '');
    b.tabIndex = t === 0 ? 0 : -1;
  });
  // Las líneas llevan ahora el foco: el contenedor deja de ser parada de Tab.
  codigo.removeAttribute('tabindex');
  raiz.dataset['vivo'] = '';

  let actual: number | null = null;
  let ultimo = 0;
  const estrecho = window.matchMedia(ESTRECHO);

  /**
   * En celular, la entrada elegida va bajo su línea (en el diagrama, bajo el
   * diagrama: `debajo` ya está ahí); en escritorio, en el panel. Las demás
   * vuelven siempre al panel, en su orden.
   */
  const colocar = (fila: Fila | undefined): void => {
    const entrada = actual === null ? undefined : entradas[actual];
    const abajo = estrecho.matches && entrada !== undefined && fila !== undefined;
    for (const e of entradas) if (!(abajo && e === entrada)) panel.append(e);
    if (abajo) {
      if (!esDiagrama) fila.after(debajo);
      debajo.append(entrada);
    }
    debajo.hidden = !abajo;
  };

  /** Escritorio: deja la parte a la vista dentro del artefacto, sin mover la página. */
  const verEnCodigo = (fila: Fila): void => {
    const r = fila.getBoundingClientRect();
    const c = codigo.getBoundingClientRect();
    const margen = 8;
    if (r.top < c.top) codigo.scrollTop -= c.top - r.top + margen;
    else if (r.bottom > c.bottom) codigo.scrollTop += r.bottom - c.bottom + margen;
    // El diagrama también se desplaza a lo ancho si no cabe.
    if (r.left < c.left) codigo.scrollLeft -= c.left - r.left + margen;
    else if (r.right > c.right) codigo.scrollLeft += r.right - c.right + margen;
  };

  /**
   * Celular: la parte y el comienzo de su explicación a la vista (mueve la
   * página). En el código la explicación va justo bajo la línea; en el
   * diagrama, bajo el diagrama entero.
   */
  const verEnPagina = (fila: Fila): void => {
    const r = fila.getBoundingClientRect();
    const fin = esDiagrama ? debajo.getBoundingClientRect().top : r.bottom;
    const espacio = Math.min(160, window.innerHeight / 4);
    if (r.top < 0 || fin + espacio > window.innerHeight) {
      fila.scrollIntoView({ block: 'start', inline: 'nearest', behavior: 'instant' });
    }
    // Un diagrama más alto que la pantalla deja la explicación fuera aun con la
    // parte arriba: entonces manda la explicación (la parte sigue resaltada).
    if (esDiagrama && debajo.getBoundingClientRect().top + espacio > window.innerHeight) {
      debajo.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
  };

  const elegir = (
    t: number | null,
    { fila, enfocar }: { fila?: Fila; enfocar?: 'puntero' | 'teclado' } = {},
  ): void => {
    if (t !== null && !(Number.isInteger(t) && t >= 0 && t < total)) return;
    actual = t;
    if (t !== null) ultimo = t;
    for (const f of filas)
      f.toggleAttribute('data-activa', t !== null && f.dataset['tramo'] === String(t));
    botones.forEach((b, i) => {
      b.setAttribute('aria-pressed', String(i === t));
      b.tabIndex = i === ultimo ? 0 : -1;
    });
    entradas.forEach((e, i) => {
      e.toggleAttribute('data-activa', i === t);
    });
    if (vacio !== null) vacio.hidden = t !== null;
    const destino = t === null ? undefined : (fila ?? cabeza(t));
    colocar(destino);
    panel.scrollTop = 0;
    // El foco va siempre a un botón (si no, tras un clic quedaría en el body y
    // las flechas dejarían de funcionar). Con clic o toque no se pinta el
    // contorno de teclado; con ↑ ↓ o Intro, sí (el foco visible del sitio).
    if (enfocar !== undefined)
      boton(t ?? ultimo)?.focus({ preventScroll: true, focusVisible: enfocar === 'teclado' });
    if (destino !== undefined) {
      if (estrecho.matches) verEnPagina(destino);
      else verEnCodigo(destino);
    }
    const entrada = t === null ? undefined : entradas[t];
    const etiqueta = t === null ? undefined : cabeza(t)?.dataset['etiqueta'];
    estado.textContent =
      entrada === undefined
        ? esDiagrama
          ? 'Ninguna parte elegida.'
          : 'Ninguna línea elegida.'
        : textoDeEntrada(entrada, esDiagrama ? etiqueta : undefined);
  };

  codigo.addEventListener('click', (evento) => {
    const objetivo = evento.target;
    if (!(objetivo instanceof Element) || objetivo.closest('[data-entrada]') !== null) return;
    const fila = objetivo.closest<Fila>(`${selectorFila}[data-tramo]`);
    if (fila === null) return;
    const tocado = tramoDe(fila, total);
    if (tocado === null) return;
    elegir(tramoTrasToque(actual, tocado), { fila, enfocar: 'puntero' });
  });

  const alTeclado = (evento: KeyboardEvent): void => {
    if (evento.altKey || evento.ctrlKey || evento.metaKey) return;
    const objetivo = evento.target;
    if (!(objetivo instanceof Element)) return;
    // Dentro de una explicación (p. ej. «Más teoría»): solo Esc, que vuelve al código.
    if (objetivo.closest('[data-entrada]') !== null) {
      if (evento.key === 'Escape' && actual !== null) {
        evento.preventDefault();
        boton(actual)?.focus();
      }
      return;
    }
    const fila = objetivo.closest<Fila>(`${selectorFila}[data-tramo]`);
    if (fila === null) return;
    const siguiente = tramoTrasTecla(total, actual, evento.key, tramoDe(fila, total));
    if (siguiente !== null) {
      evento.preventDefault();
      elegir(siguiente, { enfocar: 'teclado' });
    } else if (evento.key === 'Enter' || evento.key === ' ') {
      evento.preventDefault();
      elegir(tramoDe(fila, total), { fila, enfocar: 'teclado' });
    } else if (evento.key === 'Escape' && actual !== null) {
      evento.preventDefault();
      elegir(null);
    }
  };
  codigo.addEventListener('keydown', alTeclado);
  // Un <button> se activa con Espacio al soltar la tecla; el keydown ya eligió.
  codigo.addEventListener('keyup', (evento) => {
    if (evento.key === ' ' && evento.target instanceof HTMLButtonElement) evento.preventDefault();
  });
  panel.addEventListener('keydown', alTeclado);
  // En el código, `debajo` vive dentro del artefacto (el evento ya llega); en el diagrama, fuera.
  if (esDiagrama) debajo.addEventListener('keydown', alTeclado);

  estrecho.addEventListener('change', () => {
    // Si el foco estaba dentro de la entrada que se mueve, vuelve a su línea.
    const activo = document.activeElement;
    const enEntrada = activo !== null && activo.closest('[data-entrada]') !== null;
    colocar(actual === null ? undefined : cabeza(actual));
    if (enEntrada && actual !== null) boton(actual)?.focus({ preventScroll: true });
  });
}
