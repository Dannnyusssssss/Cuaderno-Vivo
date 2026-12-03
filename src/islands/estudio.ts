// Isla de «Estudio» (DESIGN.md §5). Monta sobre el HTML del build y nunca
// construye HTML: cambia atributos (data-activa, aria-pressed, tabindex, role,
// hidden) y mueve nodos que ya trae la página.
//
// - El cursor encima solo ilumina la línea (CSS): no cambia el panel.
// - Clic, toque, ↑ ↓ (Inicio, Fin) o Intro eligen la parte; tocar la elegida o
//   Esc la sueltan; Esc desde la explicación devuelve el foco al código.
// - El código es una sola parada de Tab: la primera línea de cada tramo es un
//   botón con tabindex itinerante; la lista deja de anunciarse como lista.
// - En celular (< 64rem) la explicación se muestra bajo la línea tocada.

import { tramoTrasTecla, tramoTrasToque } from '../lib/estudio-teclado.ts';

/** La misma frontera que el CSS del componente (`width < 64rem`). */
const ESTRECHO = '(width < 64rem)';

/** «Línea 8, Atributo. `sig` guarda la dirección…»: lo que se anuncia al elegir. */
function textoDeEntrada(entrada: HTMLElement): string {
  const ref = entrada.querySelector('.estudio__lineas-ref')?.textContent.trim() ?? '';
  const tipo = entrada.querySelector('.estudio__tipo')?.textContent.trim() ?? '';
  const corta = entrada.querySelector('[data-estudio-corta]')?.textContent.trim() ?? '';
  return `${ref}, ${tipo}. ${corta}`;
}

/** El tramo de una fila (`data-tramo` del build), o null si no es un entero válido. */
function tramoDe(fila: HTMLElement, total: number): number | null {
  const n = Number(fila.dataset['tramo']);
  return Number.isInteger(n) && n >= 0 && n < total ? n : null;
}

export function montarEstudio(raiz: HTMLElement): void {
  if (raiz.dataset['vivo'] !== undefined) return;
  const codigo = raiz.querySelector<HTMLElement>('[data-estudio-codigo]');
  const lista = codigo?.querySelector<HTMLElement>('.estudio__lineas') ?? null;
  const panel = raiz.querySelector<HTMLElement>('[data-estudio-panel]');
  const debajo = raiz.querySelector<HTMLElement>('[data-estudio-debajo]');
  const estado = raiz.querySelector<HTMLElement>('[data-estudio-estado]');
  const vacio = raiz.querySelector<HTMLElement>('[data-estudio-vacio]');
  const ayuda = raiz.querySelector<HTMLElement>('[data-estudio-ayuda]');
  // Sin estas piezas el bloque se queda como sin JS: se lee entero.
  if (codigo === null || lista === null || panel === null || debajo === null || estado === null)
    return;

  const filas = [...lista.querySelectorAll<HTMLElement>('.estudio__linea')];
  const entradas = [...panel.querySelectorAll<HTMLElement>('[data-entrada]')];
  const total = entradas.length;
  const filasDe = (t: number): HTMLElement[] =>
    filas.filter((f) => f.dataset['tramo'] === String(t));
  const botones = entradas.map((_, t) => filasDe(t)[0]);
  if (total === 0 || botones.some((b) => b === undefined)) return;
  const boton = (t: number): HTMLElement | undefined => botones[t];

  // Una lista solo admite elementos de lista: al volverse botones, la lista y
  // sus demás filas dejan de anunciarse como tales (el código se lee igual).
  lista.setAttribute('role', 'none');
  debajo.setAttribute('role', 'none');
  for (const f of filas) if (!botones.includes(f)) f.setAttribute('role', 'none');
  botones.forEach((b, t) => {
    if (b === undefined) return;
    b.setAttribute('role', 'button');
    b.setAttribute('aria-pressed', 'false');
    b.setAttribute('aria-controls', entradas[t]?.id ?? '');
    b.tabIndex = t === 0 ? 0 : -1;
  });
  // Las líneas llevan ahora el foco: el contenedor deja de ser parada de Tab.
  codigo.removeAttribute('tabindex');
  ayuda?.removeAttribute('hidden');
  vacio?.removeAttribute('hidden');
  raiz.dataset['vivo'] = '';

  let actual: number | null = null;
  let ultimo = 0;
  const estrecho = window.matchMedia(ESTRECHO);

  /**
   * En celular, la entrada elegida va bajo su línea; en escritorio, en el panel.
   * Las demás vuelven siempre al panel, en su orden.
   */
  const colocar = (fila: HTMLElement | undefined): void => {
    const entrada = actual === null ? undefined : entradas[actual];
    const bajoLinea = estrecho.matches && entrada !== undefined && fila !== undefined;
    for (const e of entradas) if (!(bajoLinea && e === entrada)) panel.append(e);
    if (bajoLinea) {
      fila.after(debajo);
      debajo.append(entrada);
    }
    debajo.hidden = !bajoLinea;
  };

  /** Escritorio: deja la línea a la vista dentro del código, sin mover la página. */
  const verEnCodigo = (fila: HTMLElement): void => {
    const r = fila.getBoundingClientRect();
    const c = codigo.getBoundingClientRect();
    const margen = 8;
    if (r.top < c.top) codigo.scrollTop -= c.top - r.top + margen;
    else if (r.bottom > c.bottom) codigo.scrollTop += r.bottom - c.bottom + margen;
  };

  /** Celular: la línea y el comienzo de su explicación a la vista (mueve la página). */
  const verEnPagina = (fila: HTMLElement): void => {
    const r = fila.getBoundingClientRect();
    const espacio = Math.min(160, window.innerHeight / 4);
    if (r.top < 0 || r.bottom + espacio > window.innerHeight) {
      fila.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
  };

  const elegir = (
    t: number | null,
    { fila, enfocar = false }: { fila?: HTMLElement; enfocar?: boolean } = {},
  ): void => {
    if (t !== null && !(Number.isInteger(t) && t >= 0 && t < total)) return;
    actual = t;
    if (t !== null) ultimo = t;
    for (const f of filas)
      f.toggleAttribute('data-activa', t !== null && f.dataset['tramo'] === String(t));
    botones.forEach((b, i) => {
      b?.setAttribute('aria-pressed', String(i === t));
      if (b !== undefined) b.tabIndex = i === ultimo ? 0 : -1;
    });
    entradas.forEach((e, i) => {
      e.toggleAttribute('data-activa', i === t);
    });
    if (vacio !== null) vacio.hidden = t !== null;
    const destino = t === null ? undefined : (fila ?? boton(t));
    colocar(destino);
    panel.scrollTop = 0;
    // El foco va siempre a un botón (si no, tras un clic quedaría en el body y
    // las flechas dejarían de funcionar). Con ratón, el navegador no pinta el
    // contorno de teclado; `focusVisible: false` lo asegura donde se admite.
    if (enfocar) boton(t ?? ultimo)?.focus({ preventScroll: true, focusVisible: false });
    if (destino !== undefined) {
      if (estrecho.matches) verEnPagina(destino);
      else verEnCodigo(destino);
    }
    const entrada = t === null ? undefined : entradas[t];
    estado.textContent = entrada === undefined ? 'Ninguna línea elegida.' : textoDeEntrada(entrada);
  };

  codigo.addEventListener('click', (evento) => {
    const objetivo = evento.target;
    if (!(objetivo instanceof Element) || objetivo.closest('[data-entrada]') !== null) return;
    const fila = objetivo.closest<HTMLElement>('.estudio__linea[data-tramo]');
    if (fila === null) return;
    const tocado = tramoDe(fila, total);
    if (tocado === null) return;
    elegir(tramoTrasToque(actual, tocado), { fila, enfocar: true });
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
    const fila = objetivo.closest<HTMLElement>('.estudio__linea[data-tramo]');
    if (fila === null) return;
    const siguiente = tramoTrasTecla(total, actual, evento.key, tramoDe(fila, total));
    if (siguiente !== null) {
      evento.preventDefault();
      elegir(siguiente, { enfocar: true });
    } else if (evento.key === 'Enter' || evento.key === ' ') {
      evento.preventDefault();
      elegir(tramoDe(fila, total), { fila, enfocar: true });
    } else if (evento.key === 'Escape' && actual !== null) {
      evento.preventDefault();
      elegir(null);
    }
  };
  codigo.addEventListener('keydown', alTeclado);
  panel.addEventListener('keydown', alTeclado);

  estrecho.addEventListener('change', () => {
    // Si el foco estaba dentro de la entrada que se mueve, vuelve a su línea.
    const activo = document.activeElement;
    const enEntrada = activo !== null && activo.closest('[data-entrada]') !== null;
    colocar(actual === null ? undefined : boton(actual));
    if (enEntrada && actual !== null) boton(actual)?.focus({ preventScroll: true });
  });
}
