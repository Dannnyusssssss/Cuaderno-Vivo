// Modos de lectura de la página de unidad (Completo, Esencial, Repaso rápido).
// Lee el modo guardado (validado; ante cualquier rareza, «completo»), lo pone
// como data-modo en <html> (el CSS de la página oculta lo que no toca) y muestra
// el selector, que nace oculto: sin JavaScript se ve todo, en modo Completo.
// Al cambiar de modo, el lector se queda en la sección donde estaba. Todo el
// contenido ya está en el HTML: cambiar de modo no descarga nada.
//
// Los scripts de módulo son diferidos: para que aplicar el modo guardado no mueva
// lo que ya se veía, el CSS de la página mantiene invisible el cuerpo de la
// unidad hasta que esta isla marca <html data-modo-listo> (con respaldo CSS a
// los 1,5 s si la isla no corre). Al llegar con un ancla, la marca espera
// además a las fuentes, con tope. El build precarga este módulo y lo que
// importa (src/integraciones/precarga-modos.ts), para que llegue pronto.

import {
  CLAVE_MODO,
  DESCRIPCION_MODO,
  MODOS,
  NOMBRE_MODO,
  TOPE_FUENTES_ANCLA_MS,
  cabeceraVisible,
  esperarFuentes,
  seccionDelLector,
  type Modo,
} from '../lib/modos.ts';
import { claveCompleta, escribir, leer } from '../lib/storage.ts';

const raiz = document.documentElement;
const control = document.querySelector<HTMLElement>('[data-modos-control]');
const estado = document.querySelector<HTMLElement>('[data-modos-estado]');
const botones = [...document.querySelectorAll<HTMLButtonElement>('[data-modo-opcion]')];

/** Cabeceras de la unidad que sirven de punto de referencia, en orden. */
const cabeceras = (): HTMLElement[] => [
  ...document.querySelectorAll<HTMLElement>('.unidad :is(section[id], h2[id], h3[id])'),
];

const esVisible = (el: HTMLElement | null): boolean =>
  el !== null && el.getClientRects().length > 0;

function aplicar(modo: Modo): void {
  if (modo === 'completo') delete raiz.dataset['modo'];
  else raiz.dataset['modo'] = modo;
  for (const boton of botones) {
    boton.setAttribute('aria-pressed', String(boton.dataset['modoOpcion'] === modo));
  }
}

function cambiar(modo: Modo): void {
  const lista = cabeceras();
  const linea = window.innerHeight / 4;
  const actual = seccionDelLector(
    lista
      .filter((el) => esVisible(el))
      .map((el) => ({ id: el.id, arriba: el.getBoundingClientRect().top })),
    linea,
  );
  aplicar(modo);
  escribir(CLAVE_MODO, modo);
  if (estado !== null) {
    estado.textContent = `Modo ${NOMBRE_MODO[modo]}: ${DESCRIPCION_MODO[modo]}`;
  }
  if (actual === null) return;
  const destino = cabeceraVisible(
    lista.map((el) => el.id),
    (id) => esVisible(document.getElementById(id)),
    actual,
  );
  if (destino !== null) {
    document.getElementById(destino)?.scrollIntoView({ block: 'start', behavior: 'instant' });
  }
}

/**
 * Si la página llegó con un ancla (#1-3-2), el navegador ya saltó a ella con el
 * modo Completo; tras aplicar el modo guardado se vuelve a ella si sigue a la
 * vista (si el modo la oculta, el lector queda donde está).
 */
function irAlAncla(): void {
  if (location.hash.length < 2) return;
  let id: string;
  try {
    id = decodeURIComponent(location.hash.slice(1));
  } catch {
    return;
  }
  const destino = document.getElementById(id);
  if (esVisible(destino)) destino?.scrollIntoView({ block: 'start', behavior: 'instant' });
}

if (control !== null) {
  aplicar(leer(CLAVE_MODO));
  for (const boton of botones) {
    const modo = MODOS.find((m) => m === boton.dataset['modoOpcion']);
    if (modo === undefined) continue;
    boton.addEventListener('click', () => {
      cambiar(modo);
    });
  }
  control.hidden = false;
  // El modo ya está aplicado: marcarlo hace que el CSS muestre el cuerpo. Una
  // sola vez (la espera de las fuentes y su tope pueden llegar los dos).
  let mostrado = false;
  const mostrar = (): void => {
    if (mostrado) return;
    mostrado = true;
    irAlAncla();
    raiz.dataset['modoListo'] = '';
  };
  // Con un ancla, el cuerpo espera también a las fuentes (con tope): si no, su
  // llegada recoloca lo que hay encima del ancla (lib/modos.ts, esperarFuentes).
  const estadoFuentes = 'fonts' in document ? document.fonts.status : undefined;
  if (esperarFuentes(location.hash, estadoFuentes)) {
    const tope = window.setTimeout(mostrar, TOPE_FUENTES_ANCLA_MS);
    void document.fonts.ready.then(() => {
      window.clearTimeout(tope);
      mostrar();
    });
  } else {
    mostrar();
  }

  // Otra pestaña cambió o borró el modo: se relee (validado) y se aplica.
  window.addEventListener('storage', (evento) => {
    if (evento.key === null || evento.key === claveCompleta(CLAVE_MODO)) {
      aplicar(leer(CLAVE_MODO));
    }
  });
}
