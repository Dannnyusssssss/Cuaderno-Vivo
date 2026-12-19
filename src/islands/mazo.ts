// Mazo de tarjetas de repaso (DESIGN.md §4.5): una tarjeta a la vez, que se voltea
// y se responde con «Lo sé» o «Repasar». Las reglas de las tres cajas viven en
// src/lib/tarjetas.ts. Los textos salen de la lista que ya trae el HTML (la que se
// lee sin JavaScript) y se ponen con textContent.
//
// Si falta una pieza, lanza antes de tocar nada y queda la lista (data-sin-isla).

import { EVENTO_DATOS_BORRADOS } from '../lib/preferencias.ts';
import { claveCompleta, esDeLocalStorage } from '../lib/storage.ts';
import {
  armarRonda,
  avanzar,
  cajaDe,
  claveTarjetas,
  contar,
  guardadoTarjetas,
  type Respuesta,
} from '../lib/tarjetas.ts';

interface Tarjeta {
  readonly id: string;
  readonly unidad: string;
  readonly rotulo: string;
  readonly pregunta: string;
  readonly respuesta: string;
}

function pieza(raiz: ParentNode, selector: string): HTMLElement {
  const el = raiz.querySelector<HTMLElement>(selector);
  if (el === null) throw new Error(`Mazo: falta ${selector}.`);
  return el;
}

const texto = (raiz: ParentNode, selector: string): string =>
  pieza(raiz, selector).textContent.trim();

/** Las tarjetas de la lista estática, en el orden del sílabo. */
function leerTarjetas(raiz: HTMLElement): Tarjeta[] {
  return [...raiz.querySelectorAll<HTMLElement>('[data-grupo]')].flatMap((grupo) =>
    [...grupo.querySelectorAll<HTMLElement>('[data-tarjeta]')].map((t) => ({
      id: t.dataset['tarjeta'] ?? '',
      unidad: grupo.dataset['grupo'] ?? '',
      rotulo: grupo.dataset['rotulo'] ?? '',
      pregunta: texto(t, '[data-pregunta]'),
      respuesta: texto(t, '[data-respuesta]'),
    })),
  );
}

const tarjetas = (n: number): string => (n === 1 ? '1 tarjeta' : `${String(n)} tarjetas`);

export function montarMazo(raiz: HTMLElement): void {
  const materia = raiz.dataset['materia'] ?? '';
  const todas = leerTarjetas(raiz);
  const porId = new Map(todas.map((t) => [t.id, t]));
  if (todas.length === 0) throw new Error('Mazo: no hay tarjetas.');
  const guardado = guardadoTarjetas(materia, new Set(porId.keys()));
  const clave = claveCompleta(claveTarjetas(materia));

  const unidad = raiz.querySelector<HTMLSelectElement>('[data-mazo-unidad]');
  if (unidad === null) throw new Error('Mazo: falta el selector de unidad.');
  const mesa = pieza(raiz, '[data-mazo-mesa]');
  const naipe = pieza(raiz, '[data-mazo-naipe]');
  const frente = pieza(naipe, '[data-cara="frente"]');
  const dorso = pieza(naipe, '[data-cara="dorso"]');
  const voltear = pieza(raiz, '[data-mazo-voltear]');
  const fin = pieza(raiz, '[data-mazo-fin]');
  const finTexto = pieza(raiz, '[data-mazo-fin-texto]');
  const otra = pieza(raiz, '[data-mazo-otra]');
  const quedan = pieza(raiz, '[data-mazo-quedan]');
  const estado = pieza(raiz, '[data-mazo-estado]');
  const lectura = pieza(raiz, '[data-mazo-lectura]');
  const cuentas = ['0', '1', '2', '3'].map((n) => pieza(raiz, `[data-mazo-cuenta="${n}"]`));
  const responder = [...raiz.querySelectorAll<HTMLElement>('[data-mazo-responder]')];
  if (responder.length !== 2) throw new Error('Mazo: faltan «Repasar» y «Lo sé».');

  let ronda: string[] = [];
  let respondidas = new Set<string>();
  let volteada = false;

  const elegidas = (): string[] =>
    todas.filter((t) => unidad.value === '' || t.unidad === unidad.value).map((t) => t.id);

  const pintarCuentas = (): void => {
    const { sinVer, cajas } = contar(guardado.leer(), elegidas());
    [sinVer, ...cajas].forEach((n, i) => {
      const cuenta = cuentas[i];
      if (cuenta !== undefined) cuenta.textContent = String(n);
    });
  };

  const girar = (aDorso: boolean): void => {
    volteada = aDorso;
    naipe.toggleAttribute('data-volteada', aDorso);
    frente.inert = aDorso;
    dorso.inert = !aDorso;
    voltear.textContent = aDorso ? 'Ver la pregunta' : 'Ver la respuesta';
    for (const b of responder) b.setAttribute('aria-disabled', String(!aDorso));
    lectura.textContent = aDorso ? texto(dorso, '[data-mazo-respuesta]') : '';
  };

  const pintarTarjeta = (): void => {
    const actual = porId.get(ronda[0] ?? '');
    mesa.hidden = actual === undefined;
    fin.hidden = actual !== undefined;
    pintarCuentas();
    // Sin la animación de giro: al volver al frente se leería la respuesta nueva.
    naipe.setAttribute('data-al-instante', '');
    girar(false);
    if (actual === undefined) {
      finTexto.textContent = `Terminaste la ronda: ${tarjetas(respondidas.size)}.`;
      quedan.textContent = '';
      return;
    }
    const caja = cajaDe(guardado.leer(), actual.id);
    for (const el of naipe.querySelectorAll('[data-mazo-rotulo]')) el.textContent = actual.rotulo;
    for (const el of naipe.querySelectorAll('[data-mazo-caja]'))
      el.textContent = caja === 0 ? 'Sin ver' : `Caja ${String(caja)}`;
    for (const el of naipe.querySelectorAll('[data-mazo-pregunta]'))
      el.textContent = actual.pregunta;
    pieza(dorso, '[data-mazo-respuesta]').textContent = actual.respuesta;
    quedan.textContent =
      ronda.length === 1
        ? 'Última tarjeta de la ronda'
        : `Quedan ${tarjetas(ronda.length)} en la ronda`;
    naipe.getBoundingClientRect(); // Aplica los cambios antes de devolver la animación.
    naipe.removeAttribute('data-al-instante');
  };

  const enfocar = (): void => {
    (ronda.length === 0 ? otra : voltear).focus({ preventScroll: true });
  };

  const empezar = (): void => {
    ronda = armarRonda(guardado.leer(), elegidas());
    respondidas = new Set();
    estado.textContent = '';
    pintarTarjeta();
  };

  const contestar = (respuesta: Respuesta): void => {
    const id = ronda[0];
    if (id === undefined) return;
    if (!volteada) {
      estado.textContent = 'Primero mira la respuesta; después dime si la sabías.';
      return;
    }
    const seGuardo = guardado.anotar(id, respuesta);
    respondidas.add(id);
    ronda = avanzar(ronda, respuesta);
    const caja = String(cajaDe(guardado.leer(), id));
    const movida =
      respuesta === 'repasar'
        ? 'Va a la caja 1 y sale otra vez en esta ronda.'
        : `Va a la caja ${caja}.`;
    estado.textContent = seGuardo
      ? movida
      : `${movida} No se pudo guardar en este navegador: vale solo hasta cerrar la página.`;
    pintarTarjeta();
    enfocar();
  };

  voltear.addEventListener('click', () => {
    estado.textContent = '';
    girar(!volteada);
  });
  // Tocar la tarjeta también la voltea; el botón es la vía del teclado. Si se está
  // seleccionando texto, no.
  naipe.addEventListener('click', () => {
    if (window.getSelection()?.isCollapsed === false) return;
    estado.textContent = '';
    girar(!volteada);
  });
  for (const boton of responder) {
    const respuesta = boton.dataset['mazoResponder'] === 'lo-se' ? 'lo-se' : 'repasar';
    boton.addEventListener('click', () => {
      contestar(respuesta);
    });
  }
  unidad.addEventListener('change', empezar);
  otra.addEventListener('click', () => {
    empezar();
    enfocar();
  });

  // Se borraron los datos (en esta pestaña o en otra): vuelta a empezar. Si otra
  // pestaña solo anotó una respuesta, basta con las cuentas.
  const desdeCero = (): void => {
    guardado.olvidar();
    empezar();
  };
  document.addEventListener(EVENTO_DATOS_BORRADOS, desdeCero);
  window.addEventListener('storage', (evento) => {
    if (!esDeLocalStorage(evento.storageArea)) return;
    if (evento.key === null || (evento.key === clave && evento.newValue === null)) desdeCero();
    else if (evento.key === clave) pintarCuentas();
  });
  // Al volver atrás con la página congelada no llegó ningún aviso: se lee otra vez. Si
  // ya no queda nada, se borró; si queda, la ronda sigue donde estaba.
  window.addEventListener('pageshow', (evento) => {
    if (!evento.persisted) return;
    const { cajas } = contar(guardado.leer(), [...porId.keys()]);
    if (cajas.every((n) => n === 0)) desdeCero();
    else pintarCuentas();
  });

  voltear.setAttribute('aria-disabled', 'false');
  empezar();
}
