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
// además a las fuentes, con tope, y pausa ese respaldo mientras tanto
// (<html data-fuentes-espera>). El build precarga este módulo y lo que
// importa (src/integraciones/precarga-modos.ts), para que llegue pronto.

import {
  CLAVE_MODO,
  DESCRIPCION_MODO,
  MODOS,
  NOMBRE_MODO,
  cabeceraVisible,
  carasPendientes,
  esperarFuentes,
  msHastaTope,
  seccionDelLector,
  type Modo,
} from '../lib/modos.ts';
import {
  ESPERA_MAXIMA_MS,
  SELECTOR_DIFERIDOS,
  SELECTOR_REANUDAR,
  compensarPorEncima,
  crearReanudacion,
  dibujarPorTurnos,
  estaCerca,
} from '../lib/bloques-diferidos.ts';
import { EVENTO_DATOS_BORRADOS } from '../lib/preferencias.ts';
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

/** Quita la contención de un bloque: se maqueta y vuelve al árbol de accesibilidad. */
const dibujar = (bloque: HTMLElement): void => {
  bloque.dataset['dibujado'] = '';
};

/** El siguiente rato libre (Safari no tiene requestIdleCallback: un turno corto). */
const ratoLibre = (continuar: () => void): void => {
  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(continuar, { timeout: ESPERA_MAXIMA_MS });
  } else {
    setTimeout(continuar, 50);
  }
};

// Al volver a «Completo», el contenido lejano se maqueta después del clic
// (lib/bloques-diferidos.ts, crearReanudacion).
const reanudacion = crearReanudacion<HTMLElement>(
  (bloque) => {
    bloque.dataset['reanuda'] = '';
  },
  (bloque) => {
    delete bloque.dataset['reanuda'];
  },
  ratoLibre,
  // Lo lejano por encima de la pantalla crece al soltarlo: sin anclaje de scroll
  // (Safari) empujaría el texto que se lee; se compensa lo que se movió su borde.
  (bloque) => {
    const antes = bloque.getBoundingClientRect().bottom;
    delete bloque.dataset['reanuda'];
    if (antes > 0) return;
    const desplazar = compensarPorEncima(antes, bloque.getBoundingClientRect().bottom);
    if (desplazar !== 0) window.scrollBy({ top: desplazar, behavior: 'instant' });
  },
);

const modoActual = (): string => raiz.dataset['modo'] ?? 'completo';

/** Pone el modo; si cambia, lo que quedaba por soltar de una vuelta anterior se suelta ya. */
function aplicar(modo: Modo): void {
  if (modo !== modoActual()) reanudacion.cancelar();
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
  const reanudar = modo === 'completo' && modoActual() !== 'completo';
  aplicar(modo);
  // Las marcas van antes de que el navegador recalcule nada (lo fuerzan la
  // comprobación de qué cabeceras se ven y el salto).
  if (reanudar) {
    reanudacion.marcar([...document.querySelectorAll<HTMLElement>(SELECTOR_REANUDAR)]);
  }
  escribir(CLAVE_MODO, modo);
  if (estado !== null) {
    estado.textContent = `Modo ${NOMBRE_MODO[modo]}: ${DESCRIPCION_MODO[modo]}`;
  }
  let destino: HTMLElement | null = null;
  if (actual !== null) {
    const id = cabeceraVisible(
      lista.map((el) => el.id),
      (x) => esVisible(document.getElementById(x)),
      actual,
    );
    destino = id === null ? null : document.getElementById(id);
    destino?.scrollIntoView({ block: 'start', behavior: 'instant' });
  }
  if (reanudar) {
    const alto = window.innerHeight;
    reanudacion.soltar((bloque) => estaCerca(bloque.getBoundingClientRect(), alto));
    // Soltar cambia el alto de lo cercano, también por encima de la cabecera: se
    // vuelve a ella sin esperar al anclaje de scroll, que no todos los navegadores hacen.
    destino?.scrollIntoView({ block: 'start', behavior: 'instant' });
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

const diferidos = [...document.querySelectorAll<HTMLElement>(SELECTOR_DIFERIDOS)];
// Con un ancla se dibuja todo ya: el salto y las fuentes que espera dependen de
// los altos reales. Sin ella, primero se pinta la cabecera (dos fotogramas).
if (location.hash.length > 1) {
  diferidos.forEach(dibujar);
} else {
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      dibujarPorTurnos(diferidos, dibujar, ratoLibre);
    });
  });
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
  let tope = 0;
  const mostrar = (): void => {
    if (mostrado) return;
    mostrado = true;
    window.clearTimeout(tope);
    irAlAncla();
    raiz.dataset['modoListo'] = '';
    delete raiz.dataset['fuentesEspera'];
  };
  // Con un ancla, el cuerpo espera también a las fuentes: si no, su llegada
  // recoloca lo que hay encima del ancla (lib/modos.ts, esperarFuentes). La marca
  // pausa el respaldo CSS de 1,5 s (que contaba desde el estilo y podía mostrar
  // el cuerpo antes que las fuentes): desde aquí decide la isla, con su tope
  // contado desde la navegación.
  if (esperarFuentes(location.hash, 'fonts' in document)) {
    raiz.dataset['fuentesEspera'] = '';
    tope = window.setTimeout(mostrar, msHastaTope(performance.now()));
    // Dos fotogramas: el segundo llega tras un layout, cuando el navegador ya
    // pidió todas las caras que usa el cuerpo; entonces se espera a cada una de
    // las que siguen cargando y, por si alguna empezó tarde, `document.fonts.ready`.
    // `ready` solo no basta: medido, a veces es aún la promesa resuelta de antes
    // de que empezaran a cargar y el cuerpo se mostraba ~50 ms después (P9).
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        void Promise.allSettled(carasPendientes(document.fonts).map((cara) => cara.loaded))
          .then(() => document.fonts.ready)
          .then(mostrar, mostrar);
      });
    });
  } else {
    mostrar();
  }

  // Borrado desde el pie de esta misma página: vuelve el modo por defecto (lo que
  // queda guardado), sin escribir nada. El pie no se mueve de donde estaba el lector.
  document.addEventListener(EVENTO_DATOS_BORRADOS, () => {
    const pie = document.querySelector<HTMLElement>('[data-preferencias]');
    const antes = pie?.getBoundingClientRect().top;
    aplicar(leer(CLAVE_MODO));
    if (estado !== null) estado.textContent = '';
    const despues = pie?.getBoundingClientRect().top;
    if (antes !== undefined && despues !== undefined && despues !== antes) {
      window.scrollBy({ top: despues - antes, behavior: 'instant' });
    }
  });

  // Otra pestaña cambió o borró el modo: se relee (validado) y se aplica.
  window.addEventListener('storage', (evento) => {
    if (evento.key === null || evento.key === claveCompleta(CLAVE_MODO)) {
      aplicar(leer(CLAVE_MODO));
    }
  });
}
