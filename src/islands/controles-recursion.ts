// Controles comunes del árbol de llamadas, las Torres de Hanói y la pila de
// expresiones (DESIGN.md §5): «← Anterior | Siguiente →», «Reproducir» / «Pausar»,
// ← → con el foco en el bloque (no en un campo ni en un selector) y «tus datos»
// (un entero, una lista o una expresión, validados por quien llama; la búsqueda
// suma el número que se busca y la tabla hash, además, el tamaño m). Nacen inactivos en el build (aria-disabled, fuera del orden de Tab);
// aquí se activan. Nada arranca solo: «Reproducir» lo pulsa el lector, se para
// al final y al ocultarse la pestaña.

import type { Resultado } from '../lib/validation.ts';

/** Cada cuánto avanza «Reproducir» (ms). */
export const RITMO_REPRODUCIR_MS = 900;

export interface OpcionesControles<T> {
  /** Cuántos pasos hay (el último paso es `total`). */
  readonly total: () => number;
  /** Pinta el paso (0..total). */
  readonly pintar: (paso: number) => void;
  readonly datos: {
    readonly validar: (texto: string) => Resultado<T>;
    /**
     * El texto que se valida, si el formulario no tiene campo de datos
     * ([data-rec-entrada]): el editor de grafos lee su propio estado.
     */
    readonly leer?: () => string;
    /** Cambia los datos (ya validados); después se pinta el paso 0. */
    readonly usar: (valor: T) => void;
    /** Cómo queda escrito en el campo lo aceptado (por defecto, el valor como texto). */
    readonly mostrar?: (valor: T, texto: string) => string;
    /**
     * Si el formulario tiene otros campos (el número que se busca, el tamaño m),
     * el campo que falló la última validación: es el que queda marcado con
     * aria-invalid. Por defecto, el de los datos.
     */
    readonly campoConError?: () => HTMLInputElement | HTMLSelectElement;
  };
}

export interface Controles {
  readonly irA: (paso: number) => void;
  /** Para «Reproducir» (al cambiar de pestaña o de ejemplo). */
  readonly parar: () => void;
}

/**
 * Al ocultarse la pestaña se para toda reproducción: un solo listener para todos
 * los bloques de la página (cada uno registra aquí su forma de parar).
 */
const paradas = new Set<() => void>();
document.addEventListener('visibilitychange', () => {
  if (document.hidden) for (const parar of paradas) parar();
});

/** Activa los controles de `cara`; undefined si falta alguno (el bloque vuelve a sin JS). */
export function prepararControles<T>(
  raiz: HTMLElement,
  cara: HTMLElement,
  opciones: OpcionesControles<T>,
): Controles | undefined {
  const boton = (accion: string) =>
    cara.querySelector<HTMLButtonElement>(`[data-rec-accion="${accion}"]`);
  const anterior = boton('anterior');
  const siguiente = boton('siguiente');
  const reproducir = boton('reproducir');
  const form = cara.querySelector<HTMLFormElement>('[data-rec-datos]');
  const entrada = cara.querySelector<HTMLInputElement>('[data-rec-entrada]');
  const errorDatos = cara.querySelector<HTMLElement>('[data-rec-error]');
  if (
    anterior === null ||
    siguiente === null ||
    reproducir === null ||
    form === null ||
    (entrada === null && opciones.datos.leer === undefined) ||
    errorDatos === null
  ) {
    console.error('Controles: falta una pieza del build; queda la versión estática.');
    return undefined;
  }

  let paso = 0;
  let reloj: number | undefined;
  // Mientras se reproduce, el mensaje no se anuncia en cada paso (se amontonaría en
  // el lector de pantalla); al parar vuelve a anunciarse.
  const mensaje = cara.querySelector<HTMLElement>('[data-rec-mensaje]');

  const inactivo = (b: HTMLElement, si: boolean) => {
    if (si) b.setAttribute('aria-disabled', 'true');
    else b.removeAttribute('aria-disabled');
  };
  const pararReproducir = () => {
    if (reloj !== undefined) window.clearInterval(reloj);
    reloj = undefined;
    reproducir.textContent = 'Reproducir';
    mensaje?.setAttribute('aria-live', 'polite');
  };
  paradas.add(pararReproducir);
  const irA = (nuevo: number) => {
    const total = opciones.total();
    paso = Math.min(Math.max(nuevo, 0), total);
    opciones.pintar(paso);
    inactivo(anterior, paso === 0);
    inactivo(siguiente, paso === total);
  };

  // Activar: fuera aria-disabled y de vuelta al orden de Tab.
  for (const el of cara.querySelectorAll<HTMLElement>('[aria-disabled][tabindex="-1"]')) {
    el.removeAttribute('aria-disabled');
    el.removeAttribute('tabindex');
  }

  // Un control inactivo (aria-disabled) no hace nada, tampoco parar la reproducción.
  anterior.addEventListener('click', () => {
    if (paso === 0) return;
    pararReproducir();
    irA(paso - 1);
  });
  siguiente.addEventListener('click', () => {
    if (paso >= opciones.total()) return;
    pararReproducir();
    irA(paso + 1);
  });
  reproducir.addEventListener('click', () => {
    if (reloj !== undefined) {
      pararReproducir();
      return;
    }
    // Al final, «Reproducir» vuelve a empezar.
    if (paso >= opciones.total()) irA(0);
    reproducir.textContent = 'Pausar';
    mensaje?.setAttribute('aria-live', 'off');
    reloj = window.setInterval(() => {
      if (paso >= opciones.total()) {
        pararReproducir();
        return;
      }
      irA(paso + 1);
      if (paso >= opciones.total()) pararReproducir();
    }, RITMO_REPRODUCIR_MS);
  });
  // ← → con el foco dentro del bloque, salvo en un campo o un selector (las flechas son suyas).
  raiz.addEventListener('keydown', (evento) => {
    if (
      evento.target instanceof HTMLInputElement ||
      evento.target instanceof HTMLSelectElement ||
      evento.altKey ||
      evento.ctrlKey ||
      evento.metaKey
    )
      return;
    if (evento.key === 'ArrowRight' && paso < opciones.total()) {
      evento.preventDefault();
      pararReproducir();
      irA(paso + 1);
    } else if (evento.key === 'ArrowLeft' && paso > 0) {
      evento.preventDefault();
      pararReproducir();
      irA(paso - 1);
    }
  });
  // El campo marcado con aria-invalid (uno a la vez).
  let marcado: HTMLInputElement | HTMLSelectElement | undefined;
  const marcar = (campo: HTMLInputElement | HTMLSelectElement | undefined) => {
    marcado?.removeAttribute('aria-invalid');
    marcado = campo;
    campo?.setAttribute('aria-invalid', 'true');
  };
  form.addEventListener('submit', (evento) => {
    evento.preventDefault();
    const texto = opciones.datos.leer?.() ?? entrada?.value ?? '';
    const r = opciones.datos.validar(texto);
    if (!r.ok) {
      errorDatos.textContent = `✗ ${r.error}`;
      marcar(opciones.datos.campoConError?.() ?? entrada ?? undefined);
      return;
    }
    errorDatos.textContent = '';
    marcar(undefined);
    if (entrada !== null) {
      entrada.value = opciones.datos.mostrar?.(r.valor, entrada.value) ?? String(r.valor);
    }
    pararReproducir();
    try {
      opciones.datos.usar(r.valor);
    } catch (e) {
      // El borde ya validó: si el motor aun así falla, se dice en vez de quedar en la consola.
      console.error('Controles: el motor no aceptó los datos validados.', e);
      errorDatos.textContent = '✗ No se pudieron usar estos datos. Prueba con otros.';
      marcar(entrada ?? undefined);
      return;
    }
    irA(0);
  });

  irA(0);
  return { irA, parar: pararReproducir };
}
