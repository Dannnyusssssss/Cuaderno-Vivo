// «Reducir movimiento» del sitio, sumado al del sistema. Lo importan todas las
// páginas (Base) y las islas que animan: al evaluarse lee la preferencia
// guardada y pone data-movimiento en <html>, antes de que corra cualquier isla
// que lo importe. Sin estado propio (todo vive en el DOM), así es inofensivo si
// el módulo llegara a evaluarse dos veces.
//
// Limitación: los scripts de módulo son diferidos; con la opción del sitio (no
// la del sistema), la primera pintura puede mostrar unas décimas de segundo de
// la entrada animada.

import { CLAVE_MOVIMIENTO, type Movimiento } from '../lib/preferencias.ts';
import { claveCompleta, leer } from '../lib/storage.ts';

const CONSULTA_SISTEMA = '(prefers-reduced-motion: reduce)';
/** Evento que avisa a las islas de que cambió la opción del sitio. */
const EVENTO = 'cuaderno:movimiento';

/** ¿La opción del sitio pide quitar el movimiento? */
export function reducidoPorSitio(): boolean {
  return document.documentElement.dataset['movimiento'] === 'reducido';
}

/** ¿Hay que quitar el movimiento (por el sistema o por el sitio)? */
export function movimientoReducido(): boolean {
  return reducidoPorSitio() || window.matchMedia(CONSULTA_SISTEMA).matches;
}

/** Llama a `aviso` cuando cambia la preferencia del sistema o la del sitio. */
export function alCambiarMovimiento(aviso: () => void): void {
  window.matchMedia(CONSULTA_SISTEMA).addEventListener('change', aviso);
  document.addEventListener(EVENTO, aviso);
}

/** Refleja la opción en <html> y avisa a las islas (no guarda nada). */
export function aplicarMovimiento(valor: Movimiento): void {
  const raiz = document.documentElement;
  if (valor === 'reducido') {
    raiz.dataset['movimiento'] = 'reducido';
  } else {
    delete raiz.dataset['movimiento'];
  }
  document.dispatchEvent(new Event(EVENTO));
}

// Al cargar: la preferencia guardada (validada; ante cualquier rareza, «auto»).
if (leer(CLAVE_MOVIMIENTO) === 'reducido') {
  document.documentElement.dataset['movimiento'] = 'reducido';
}

// Otra pestaña cambió o borró la preferencia: se relee (validada) y se aplica.
window.addEventListener('storage', (evento) => {
  if (evento.key === null || evento.key === claveCompleta(CLAVE_MOVIMIENTO)) {
    aplicarMovimiento(leer(CLAVE_MOVIMIENTO));
  }
});

// Con la opción del sitio, la transición entre páginas se salta (la del sistema
// ya la quita el CSS). La página que se va decide; la que llega lo repite por
// si la otra no pudo.
const saltarSiReducido = (evento: Event): void => {
  if (!reducidoPorSitio()) return;
  const transicion = (evento as Event & { readonly viewTransition?: ViewTransition | null })
    .viewTransition;
  transicion?.skipTransition();
};
window.addEventListener('pageswap', saltarSiReducido);
window.addEventListener('pagereveal', saltarSiReducido);
