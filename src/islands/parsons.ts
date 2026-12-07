// Isla de los Problemas de Parsons (Hito 3.3 B): ↑ ↓ y «No va» por bloque,
// «Comprobar» y «Empezar de nuevo». Desde el Hito 5 P5, también arrastrar
// (Pointer Events: con ratón desde cualquier parte de la fila salvo sus botones; con
// dedo o lápiz solo desde el agarre «⋮⋮», para no bloquear el desplazamiento) y «elegir y tocar el destino»
// (tocar una línea o su agarre la elige; tocar otra la pone en su lugar; tocar la
// misma o Escape cancela). Las flechas siguen para teclado (WCAG 2.5.7). El HTML ya trae la cara viva con los
// controles inactivos (src/components/Parsons.astro); montar solo los activa.
// Solo textContent y atributos. Si falta una pieza, lanza: cargarIsla deja la
// versión estática.

import {
  corregirParsons,
  moverEn,
  ranuraDeCaida,
  resumenParsons,
  type Veredicto,
} from '../lib/parsons-evaluar.ts';

const LUGAR = /^(?:no-va|\d{1,2})$/;

const TEXTO_VEREDICTO: Readonly<Record<Veredicto, string>> = {
  bien: '',
  fuera: '✗ Fuera de orden.',
  sobra: '✗ No va.',
  falta: '✗ Sí va: el código la necesita.',
};

export function montarParsons(raiz: HTMLElement): void {
  const lista = raiz.querySelector<HTMLElement>('[data-parsons-lista]');
  const resultado = raiz.querySelector<HTMLElement>('[data-resultado]');
  const anuncio = raiz.querySelector<HTMLElement>('[data-anuncio]');
  if (lista === null || resultado === null || anuncio === null) {
    throw new Error('Parsons: faltan partes del bloque.');
  }
  const ordenOriginal = [...lista.querySelectorAll<HTMLElement>('[data-bloque]')];
  if (ordenOriginal.length === 0) throw new Error('Parsons: sin bloques.');
  for (const b of ordenOriginal) {
    if (!LUGAR.test(b.dataset['lugar'] ?? '')) throw new Error('Parsons: lugar inválido.');
  }
  const bloques = (): HTMLElement[] => [...lista.querySelectorAll<HTMLElement>('[data-bloque]')];
  const estados = (todos: readonly HTMLElement[]) =>
    todos.map((b) => {
      const lugar = b.dataset['lugar'] ?? 'no-va';
      return {
        lugar: lugar === 'no-va' ? null : Number(lugar),
        descartado: b.hasAttribute('data-descartado'),
      };
    });
  // Los lugares deben ir de 0 a n - 1 sin repetir: si no, lanza y queda la versión estática.
  corregirParsons(estados(ordenOriginal));
  const nombre = (b: HTMLElement): string => b.dataset['nombre'] ?? '';
  const parte = (b: HTMLElement, selector: string): HTMLElement | null =>
    b.querySelector<HTMLElement>(selector);

  /** Lo que espera al cuadro siguiente (resumen y aviso); se cancela si algo cambia antes. */
  let resumenPendiente = 0;
  let avisoPendiente = 0;
  /** Vacía el aviso y lo escribe en el cuadro siguiente: el mismo texto se vuelve a anunciar. */
  const avisar = (texto: string): void => {
    anuncio.textContent = '';
    cancelAnimationFrame(avisoPendiente);
    avisoPendiente = requestAnimationFrame(() => {
      anuncio.textContent = texto;
    });
  };

  const limpiar = (): void => {
    cancelAnimationFrame(resumenPendiente);
    resultado.textContent = '';
    delete resultado.dataset['estado'];
    bloques().forEach((b, i) => {
      delete b.dataset['estado'];
      const numero = parte(b, '[data-parsons-numero]');
      if (numero !== null) numero.textContent = String(i + 1);
      const veredicto = parte(b, '[data-veredicto]');
      if (veredicto !== null) veredicto.textContent = '';
    });
  };

  const actualizar = (): void => {
    const todos = bloques();
    todos.forEach((b, i) => {
      parte(b, '[data-mover="arriba"]')?.setAttribute('aria-disabled', String(i === 0));
      parte(b, '[data-mover="abajo"]')?.setAttribute(
        'aria-disabled',
        String(i === todos.length - 1),
      );
    });
    limpiar();
  };

  const mover = (bloque: HTMLElement, hacia: 'arriba' | 'abajo'): void => {
    // Se mueve el vecino, no el bloque que tiene el foco: así el foco no se pierde.
    const vecino = hacia === 'arriba' ? bloque.previousElementSibling : bloque.nextElementSibling;
    if (vecino === null) {
      avisar(`«${nombre(bloque)}» ya está ${hacia} del todo.`);
      return;
    }
    if (hacia === 'arriba') bloque.after(vecino);
    else bloque.before(vecino);
    bloques().forEach((b) => {
      b.toggleAttribute('data-movido', b === bloque);
    });
    actualizar();
    const todos = bloques();
    avisar(
      `«${nombre(bloque)}» pasa al lugar ${String(todos.indexOf(bloque) + 1)} de ${String(todos.length)}.`,
    );
  };

  /** Pone `bloque` exactamente en el lugar `hasta` (índice de la lista) y lo anuncia. */
  const ponerEn = (bloque: HTMLElement, hasta: number): void => {
    const todos = bloques();
    const desde = todos.indexOf(bloque);
    if (desde === -1) return;
    if (desde === hasta) {
      avisar(`«${nombre(bloque)}» se queda en el lugar ${String(desde + 1)}.`);
      return;
    }
    // Reordenar saca y vuelve a poner los nodos: si el foco se pierde, vuelve adonde estaba.
    const activo = document.activeElement;
    lista.append(...moverEn(todos, desde, hasta));
    if (
      activo instanceof HTMLElement &&
      activo !== document.activeElement &&
      lista.contains(activo)
    ) {
      activo.focus({ preventScroll: true });
    }
    bloques().forEach((b) => {
      b.toggleAttribute('data-movido', b === bloque);
    });
    actualizar();
    avisar(
      `«${nombre(bloque)}» pasa al lugar ${String(bloques().indexOf(bloque) + 1)} de ${String(todos.length)}.`,
    );
  };

  // --- Elegir y tocar el destino ---
  let elegido: HTMLElement | null = null;
  const elegir = (bloque: HTMLElement | null): void => {
    elegido = bloque;
    for (const b of bloques()) {
      b.toggleAttribute('data-elegido', b === bloque);
      parte(b, '[data-agarre]')?.setAttribute('aria-pressed', String(b === bloque));
    }
  };
  const cancelarEleccion = (): void => {
    if (elegido === null) return;
    elegir(null);
    avisar('Elección cancelada.');
  };
  /** Tocar una línea (o su agarre): la elige, la suelta o pone la elegida en su lugar. */
  const tocar = (bloque: HTMLElement): void => {
    if (elegido === null) {
      elegir(bloque);
      avisar(
        `«${nombre(bloque)}» elegida: toca la línea donde va (o activa su ⋮⋮); Escape cancela.`,
      );
      return;
    }
    if (elegido === bloque) {
      cancelarEleccion();
      return;
    }
    const origen = elegido;
    elegir(null);
    ponerEn(origen, bloques().indexOf(bloque));
  };

  // --- Arrastrar por el agarre (Pointer Events: ratón, dedo y lápiz) ---
  /** Píxeles que hay que mover antes de que un toque al agarre se vuelva arrastre. */
  const UMBRAL = 6;
  /** Cerca de este margen de la ventana, la página se desplaza para seguir arrastrando. */
  const BORDE = 48;
  let arrastre: {
    bloque: HTMLElement;
    id: number;
    x: number;
    y: number;
    activo: boolean;
    ranura: number;
  } | null = null;
  /** El clic que el navegador manda tras soltar no debe elegir la línea. */
  let ignorarClic = false;
  const ignorarSiguienteClic = (): void => {
    ignorarClic = true;
    setTimeout(() => {
      ignorarClic = false;
    }, 0);
  };
  /**
   * Arrastre cancelado con Escape con el botón aún apretado: su clic llega al
   * soltar, más tarde; hasta ese pointerup hay que seguir ignorándolo.
   */
  let canceladoSinSoltar: number | null = null;
  const quitarMarca = (): void => {
    for (const b of bloques()) b.removeAttribute('data-caer');
  };
  const marcarCaida = (y: number): void => {
    if (arrastre === null) return;
    const actual = arrastre.bloque;
    const resto = bloques().filter((b) => b !== actual);
    const centros = resto.map((b) => {
      const r = b.getBoundingClientRect();
      return r.top + r.height / 2;
    });
    const ranura = ranuraDeCaida(centros, y);
    arrastre.ranura = ranura;
    quitarMarca();
    const destino = resto[ranura] ?? resto.at(-1);
    destino?.setAttribute('data-caer', ranura < resto.length ? 'antes' : 'despues');
  };
  const terminarArrastre = (soltar: boolean, conEscape = false): void => {
    if (arrastre === null) return;
    const { bloque, activo, ranura, id } = arrastre;
    arrastre = null;
    quitarMarca();
    bloque.removeAttribute('data-arrastrando');
    if (!activo) return;
    if (conEscape) canceladoSinSoltar = id;
    else ignorarSiguienteClic();
    if (soltar && ranura >= 0) ponerEn(bloque, ranura);
    else avisar(`«${nombre(bloque)}» vuelve a su lugar.`);
  };

  lista.addEventListener('pointerdown', (e) => {
    if (!(e.target instanceof Element) || e.button !== 0 || arrastre !== null) return;
    const bloque = e.target.closest<HTMLElement>('[data-bloque]');
    if (bloque === null || !lista.contains(bloque)) return;
    const agarre = e.target.closest<HTMLElement>('[data-agarre]');
    // ↑, ↓ y «No va» nunca empiezan un arrastre.
    if (agarre === null && e.target.closest('button') !== null) return;
    // Con ratón, desde cualquier parte de la fila; con dedo o lápiz, solo desde el agarre,
    // para no quitarle a la página el desplazamiento vertical.
    if (e.pointerType !== 'mouse' && agarre === null) return;
    arrastre = { bloque, id: e.pointerId, x: e.clientX, y: e.clientY, activo: false, ranura: -1 };
    (agarre ?? bloque).setPointerCapture(e.pointerId);
  });
  lista.addEventListener('pointermove', (e) => {
    if (arrastre?.id !== e.pointerId) return;
    if (!arrastre.activo) {
      if (Math.hypot(e.clientX - arrastre.x, e.clientY - arrastre.y) < UMBRAL) return;
      arrastre.activo = true;
      elegir(null);
      arrastre.bloque.setAttribute('data-arrastrando', '');
    }
    e.preventDefault();
    // Cerca del borde, la página se desplaza (sin animar) y la marca se calcula después.
    if (e.clientY < BORDE) window.scrollBy({ top: -16, behavior: 'instant' });
    else if (e.clientY > window.innerHeight - BORDE)
      window.scrollBy({ top: 16, behavior: 'instant' });
    marcarCaida(e.clientY);
  });
  lista.addEventListener('pointerup', (e) => {
    if (canceladoSinSoltar === e.pointerId) {
      canceladoSinSoltar = null;
      ignorarSiguienteClic();
      return;
    }
    if (arrastre?.id === e.pointerId) terminarArrastre(true);
  });
  for (const tipo of ['pointercancel', 'lostpointercapture'] as const) {
    lista.addEventListener(tipo, (e) => {
      if (tipo === 'pointercancel' && canceladoSinSoltar === e.pointerId) canceladoSinSoltar = null;
      if (arrastre?.id === e.pointerId) terminarArrastre(false);
    });
  }
  // Escape cancela el arrastre o la elección (también si el foco no está en el bloque),
  // salvo que otro componente ya lo haya usado.
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || e.defaultPrevented) return;
    if (arrastre?.activo === true) terminarArrastre(false, true);
    else cancelarEleccion();
  });

  const comprobar = (): void => {
    limpiar();
    const todos = bloques();
    const correccion = corregirParsons(estados(todos));
    todos.forEach((b, i) => {
      const v = correccion.veredictos[i] ?? 'bien';
      b.dataset['estado'] = v === 'bien' ? 'bien' : 'mal';
      const numero = parte(b, '[data-parsons-numero]');
      if (numero !== null) numero.textContent = v === 'bien' ? '✓' : '✗';
      const veredicto = parte(b, '[data-veredicto]');
      if (veredicto !== null) {
        veredicto.textContent =
          v === 'sobra'
            ? `${TEXTO_VEREDICTO.sobra} ${b.dataset['porque'] ?? ''}`
            : TEXTO_VEREDICTO[v];
      }
    });
    resultado.dataset['estado'] = correccion.completo ? 'bien' : 'mal';
    // En el cuadro siguiente: si el resumen es el mismo de antes, se vuelve a anunciar.
    const resumen = resumenParsons(correccion);
    resumenPendiente = requestAnimationFrame(() => {
      resultado.textContent = resumen;
    });
  };

  const reiniciar = (): void => {
    elegir(null);
    lista.replaceChildren(...ordenOriginal);
    for (const b of ordenOriginal) {
      b.removeAttribute('data-descartado');
      b.removeAttribute('data-movido');
      parte(b, '[data-descartar]')?.setAttribute('aria-pressed', 'false');
    }
    actualizar();
    avisar('Los bloques vuelven al orden del principio.');
  };

  raiz.addEventListener('click', (e) => {
    if (!(e.target instanceof Element) || ignorarClic) return;
    const boton = e.target.closest<HTMLButtonElement>('button');
    if (boton === null || !raiz.contains(boton)) {
      // Tocar la línea (fuera de sus botones) la elige o la usa de destino.
      const bloque = e.target.closest<HTMLElement>('[data-bloque]');
      if (bloque !== null && lista.contains(bloque)) tocar(bloque);
      return;
    }
    if (boton.hasAttribute('data-agarre')) {
      const bloque = boton.closest<HTMLElement>('[data-bloque]');
      if (bloque !== null) tocar(bloque);
      return;
    }
    // Cualquier otro botón: la elección pendiente se cancela antes de actuar.
    cancelarEleccion();
    // «↑» del primero y «↓» del último siguen enfocables: avisan que no hay adónde ir.
    if (boton.getAttribute('aria-disabled') === 'true' && boton.dataset['mover'] === undefined) {
      return;
    }
    const bloque = boton.closest<HTMLElement>('[data-bloque]');
    const hacia = boton.dataset['mover'];
    if (bloque !== null && (hacia === 'arriba' || hacia === 'abajo')) {
      mover(bloque, hacia);
    } else if (bloque !== null && boton.hasAttribute('data-descartar')) {
      const ahora = !bloque.hasAttribute('data-descartado');
      bloque.toggleAttribute('data-descartado', ahora);
      boton.setAttribute('aria-pressed', String(ahora));
      limpiar();
      avisar(
        ahora ? `«${nombre(bloque)}» marcada: no va.` : `«${nombre(bloque)}» vuelve al código.`,
      );
    } else if (boton.dataset['accion'] === 'comprobar') {
      comprobar();
    } else if (boton.dataset['accion'] === 'reiniciar') {
      reiniciar();
    }
  });

  raiz.querySelectorAll<HTMLElement>('[data-parsons-inactivo]').forEach((b) => {
    b.removeAttribute('data-parsons-inactivo');
    b.setAttribute('aria-disabled', 'false');
    b.removeAttribute('tabindex');
  });
  actualizar();
  raiz.dataset['montado'] = '';
}
