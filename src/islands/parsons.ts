// Isla de los Problemas de Parsons (Hito 3.3 B): ↑ ↓ y «No va» por bloque,
// «Comprobar» y «Empezar de nuevo». El HTML ya trae la cara viva con los
// controles inactivos (src/components/Parsons.astro); montar solo los activa.
// Solo textContent y atributos. Si falta una pieza, lanza: cargarIsla deja la
// versión estática.

import { corregirParsons, resumenParsons, type Veredicto } from '../lib/parsons-evaluar.ts';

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
    if (!(e.target instanceof Element)) return;
    const boton = e.target.closest<HTMLButtonElement>('button');
    if (boton === null || !raiz.contains(boton)) return;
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
