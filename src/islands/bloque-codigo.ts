// Bloque de código completo (src/components/BloqueCodigo.astro).
//
// - Notación: lee la guardada (validada; ante cualquier rareza, «punteros») y la
//   pone como data-notacion en <html>; el CSS de Codigo.astro y del bloque
//   muestra la vista y la descarga que tocan. Vale para todo el sitio: cambiarla
//   en un bloque cambia todos (también en otras pestañas, por el evento storage).
//   Las dos vistas tienen las mismas líneas: cambiar no mueve el resto de la página.
// - Pestañas: la lista de archivos pasa a pestañas ARIA (flechas, Inicio y Fin;
//   se activa al moverse). Sin JavaScript se ven todos los archivos apilados; con
//   JavaScript, el CSS ya pinta las pestañas y un solo archivo antes de que esta
//   isla cargue, y data-bloque-listo le devuelve el mando a los atributos hidden.
// - Copiar: solo si el navegador permite escribir en el portapapeles; copia el
//   texto de la vista visible (el mismo del archivo). Nunca lee el portapapeles.
//
// Solo textContent y atributos: nada de HTML armado con datos.

import { ANUNCIO_NOTACION, CLAVE_NOTACION, NOTACIONES, type Notacion } from '../lib/notacion.ts';
import { EVENTO_DATOS_BORRADOS } from '../lib/preferencias.ts';
import { claveCompleta, escribir, leer } from '../lib/storage.ts';

const raiz = document.documentElement;
const bloques = [...document.querySelectorAll<HTMLElement>('[data-bloque-codigo]')];

function aplicarNotacion(notacion: Notacion): void {
  if (notacion === 'punteros') delete raiz.dataset['notacion'];
  else raiz.dataset['notacion'] = notacion;
  for (const boton of document.querySelectorAll<HTMLButtonElement>('[data-notacion-opcion]')) {
    boton.setAttribute('aria-pressed', String(boton.dataset['notacionOpcion'] === notacion));
  }
}

const notacionActual = (): Notacion =>
  raiz.dataset['notacion'] === 'corchetes' ? 'corchetes' : 'punteros';

function anunciar(bloque: HTMLElement, texto: string): void {
  const estado = bloque.querySelector<HTMLElement>('[data-bloque-estado]');
  if (estado === null) return;
  // Vaciar primero para que el mismo mensaje se vuelva a anunciar.
  estado.textContent = '';
  window.setTimeout(() => {
    estado.textContent = texto;
  }, 50);
}

function prepararPestanas(bloque: HTMLElement): void {
  const lista = bloque.querySelector<HTMLElement>('[data-pestanas]');
  const pestanas = [...bloque.querySelectorAll<HTMLButtonElement>('[data-pestana]')];
  const paneles = [...bloque.querySelectorAll<HTMLElement>('[data-panel]')];
  if (lista === null || pestanas.length < 2 || pestanas.length !== paneles.length) return;

  const seleccionar = (indice: number, enfocar: boolean): void => {
    pestanas.forEach((pestana, i) => {
      const elegida = i === indice;
      pestana.setAttribute('aria-selected', String(elegida));
      pestana.tabIndex = elegida ? 0 : -1;
      const panel = paneles[i];
      if (panel !== undefined) panel.hidden = !elegida;
    });
    if (enfocar) pestanas[indice]?.focus();
  };

  paneles.forEach((panel, i) => {
    panel.setAttribute('role', 'tabpanel');
    const pestana = pestanas[i];
    if (pestana !== undefined) panel.setAttribute('aria-labelledby', pestana.id);
  });
  pestanas.forEach((pestana, i) => {
    pestana.addEventListener('click', () => {
      seleccionar(i, false);
    });
    pestana.addEventListener('keydown', (evento) => {
      const ultimo = pestanas.length - 1;
      const destino =
        evento.key === 'ArrowRight'
          ? (i + 1) % pestanas.length
          : evento.key === 'ArrowLeft'
            ? (i - 1 + pestanas.length) % pestanas.length
            : evento.key === 'Home'
              ? 0
              : evento.key === 'End'
                ? ultimo
                : null;
      if (destino === null) return;
      evento.preventDefault();
      seleccionar(destino, true);
    });
  });
  seleccionar(0, false);
  lista.hidden = false;
}

function prepararNotacion(bloque: HTMLElement): void {
  const control = bloque.querySelector<HTMLElement>('[data-notacion-control]');
  if (control === null) return;
  for (const boton of control.querySelectorAll<HTMLButtonElement>('[data-notacion-opcion]')) {
    boton.addEventListener('click', () => {
      // Solo notaciones de la lista blanca, nunca el texto del atributo tal cual.
      const elegida = NOTACIONES.find((n) => n === boton.dataset['notacionOpcion']);
      if (elegida === undefined || elegida === notacionActual()) return;
      aplicarNotacion(elegida);
      escribir(CLAVE_NOTACION, elegida);
      anunciar(bloque, ANUNCIO_NOTACION[elegida]);
    });
  }
  control.hidden = false;
}

const puedeCopiar = (): boolean =>
  // Fuera de HTTPS el navegador no define navigator.clipboard (los tipos dicen lo contrario).
  window.isSecureContext && 'clipboard' in navigator && 'writeText' in navigator.clipboard;

/** La vista visible de un panel: la única, o la de la notación elegida. */
function vistaVisible(panel: HTMLElement): HTMLElement | null {
  const selector =
    notacionActual() === 'corchetes' ? 'pre[data-vista="corchetes"]' : 'pre[data-vista="punteros"]';
  return (
    panel.querySelector<HTMLElement>('pre[data-vista="unica"]') ??
    panel.querySelector<HTMLElement>(selector)
  );
}

function prepararCopiar(bloque: HTMLElement): void {
  if (!puedeCopiar()) return;
  for (const panel of bloque.querySelectorAll<HTMLElement>('[data-panel]')) {
    const boton = panel.querySelector<HTMLButtonElement>('[data-copiar]');
    if (boton === null) continue;
    boton.addEventListener('click', () => {
      const vista = vistaVisible(panel);
      const archivo = panel.dataset['archivo'] ?? '';
      if (vista === null) return;
      // El archivo termina con un salto de línea; la vista lo omite.
      navigator.clipboard.writeText(`${vista.textContent}\n`).then(
        () => {
          anunciar(bloque, `Copiado ${archivo}.`);
        },
        () => {
          anunciar(bloque, 'No se pudo copiar: selecciona el código y cópialo a mano.');
        },
      );
    });
    boton.hidden = false;
  }
}

aplicarNotacion(leer(CLAVE_NOTACION));
for (const bloque of bloques) {
  prepararPestanas(bloque);
  prepararNotacion(bloque);
  prepararCopiar(bloque);
  bloque.dataset['bloqueListo'] = '';
}

// Borrado desde el pie de esta página: vuelve la notación por defecto, sin escribir.
// Las dos vistas tienen las mismas líneas: nada se mueve.
document.addEventListener(EVENTO_DATOS_BORRADOS, () => {
  aplicarNotacion(leer(CLAVE_NOTACION));
});

// Si se cambia en otra pestaña del navegador (o se borran los datos del sitio).
window.addEventListener('storage', (evento) => {
  if (evento.key === null || evento.key === claveCompleta(CLAVE_NOTACION)) {
    aplicarNotacion(leer(CLAVE_NOTACION));
  }
});
