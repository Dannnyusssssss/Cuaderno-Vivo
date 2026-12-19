// Simulacro de un parcial: el reloj opcional, la corrección y el último intento. Las
// reglas viven en src/lib/simulacro.ts y src/lib/practica.ts; lo que escribe el lector
// solo se compara, y los textos se ponen con textContent. Se guarda qué preguntas se
// acertaron, nunca lo escrito.

import { separarFormas } from '../lib/huecos-vivos.ts';
import { FORMATO_EXPRESION, revisarHueco, revisarTraza } from '../lib/practica.ts';
import { EVENTO_DATOS_BORRADOS } from '../lib/preferencias.ts';
import {
  avisoReloj,
  claveSimulacro,
  DURACIONES,
  enumerar,
  formatoReloj,
  guardarIntento,
  leerIntento,
  resumenIntento,
  segundosQueFaltan,
  type Intento,
} from '../lib/simulacro.ts';
import { claveCompleta, esDeLocalStorage } from '../lib/storage.ts';

function exigir<E extends HTMLElement>(el: E | null, que: string): E {
  if (el === null) throw new Error(`Simulacro: falta ${que}.`);
  return el;
}

const pieza = (raiz: ParentNode, selector: string): HTMLElement =>
  exigir(raiz.querySelector<HTMLElement>(selector), selector);

/** Un dato que el build siempre pone; sin él no se puede corregir. */
function dato(el: HTMLElement, nombre: string): string {
  const valor = el.dataset[nombre];
  if (valor === undefined || valor === '') throw new Error(`Simulacro: falta data-${nombre}.`);
  return valor;
}

interface Correccion {
  readonly bien: boolean;
  /** Lo que se dice junto a la pregunta, sin el ✓ o ✗. */
  readonly texto: string;
}

/** Lo propio de cada tipo de pregunta. */
interface Propio {
  /** «nada»: sin tocar. «parte»: quedan huecos. «todo»: respondida. */
  readonly respondida: () => 'nada' | 'parte' | 'todo';
  /** Compara, pone las marcas de su tipo y bloquea los campos. */
  readonly corregir: () => Correccion;
  readonly limpiar: () => void;
}

interface Pregunta extends Propio {
  readonly el: HTMLElement;
  readonly id: string;
  readonly unidad: string;
  readonly resultado: HTMLElement;
  readonly respuesta: HTMLElement;
}

const SIN_RESPONDER = 'Sin responder.';

function marcarCampo(campo: HTMLInputElement, bien: boolean): void {
  campo.setAttribute('aria-invalid', String(!bien));
  campo.readOnly = true;
}

function limpiarCampo(campo: HTMLInputElement): void {
  campo.value = '';
  campo.readOnly = false;
  campo.removeAttribute('aria-invalid');
}

function teoria(el: HTMLElement): Propio {
  const correcta = dato(el, 'correcta');
  const opciones = [...el.querySelectorAll<HTMLElement>('[data-opcion]')].map((etiqueta) => ({
    etiqueta,
    valor: dato(etiqueta, 'opcion'),
    radio: exigir(etiqueta.querySelector<HTMLInputElement>('input'), 'una opción'),
  }));
  if (!opciones.some(({ valor }) => valor === correcta)) {
    throw new Error('Simulacro: una pregunta no tiene su opción correcta.');
  }
  const elegida = (): string | undefined => opciones.find(({ radio }) => radio.checked)?.valor;
  return {
    respondida: () => (elegida() === undefined ? 'nada' : 'todo'),
    corregir: () => {
      const marcada = elegida();
      for (const { etiqueta, valor, radio } of opciones) {
        radio.disabled = true;
        if (valor === correcta) etiqueta.setAttribute('data-estado', 'bien');
        else if (valor === marcada) etiqueta.setAttribute('data-estado', 'mal');
      }
      if (marcada === undefined) return { bien: false, texto: SIN_RESPONDER };
      return marcada === correcta
        ? { bien: true, texto: 'Correcta.' }
        : { bien: false, texto: 'No es esa.' };
    },
    limpiar: () => {
      for (const { etiqueta, radio } of opciones) {
        radio.checked = false;
        radio.disabled = false;
        etiqueta.removeAttribute('data-estado');
      }
    },
  };
}

function traza(el: HTMLElement): Propio {
  const campo = exigir(el.querySelector<HTMLInputElement>('[data-campo]'), 'el campo');
  const esperada = dato(el, 'esperada');
  const errores = Object.fromEntries(
    [...el.querySelectorAll<HTMLElement>('[data-fichas]')].map((li) => [
      dato(li, 'fichas'),
      li.textContent.trim(),
    ]),
  );
  const revisar = () =>
    revisarTraza(
      campo.value,
      esperada,
      el.dataset['cadena'] === 'si',
      errores,
      el.dataset['expresion'] === 'si',
    );
  return {
    respondida: () => (revisar().estado === 'vacio' ? 'nada' : 'todo'),
    corregir: () => {
      const { estado, significa, ilegible } = revisar();
      marcarCampo(campo, estado === 'bien');
      if (estado === 'bien') return { bien: true, texto: 'Correcta.' };
      if (estado === 'vacio') return { bien: false, texto: SIN_RESPONDER };
      const porque = ilegible === true ? FORMATO_EXPRESION : significa;
      return { bien: false, texto: porque === undefined ? 'No es eso.' : `No es eso. ${porque}` };
    },
    limpiar: () => {
      limpiarCampo(campo);
    },
  };
}

function codigo(el: HTMLElement): Propio {
  const marcas = [...el.querySelectorAll<HTMLElement>('[data-marca]')];
  const huecos = [...el.querySelectorAll<HTMLInputElement>('[data-campo]')].map((campo, i) => {
    const marca = marcas[i];
    if (marca === undefined) throw new Error('Simulacro: un hueco no tiene su marca.');
    return { campo, marca, aceptadas: separarFormas(dato(campo, 'aceptadas')) };
  });
  if (huecos.length === 0) throw new Error('Simulacro: un código a completar no tiene huecos.');
  const estados = () => huecos.map((h) => revisarHueco(h.campo.value, h.aceptadas));
  return {
    respondida: () => {
      const vacios = estados().filter((e) => e === 'vacio').length;
      return vacios === huecos.length ? 'nada' : vacios > 0 ? 'parte' : 'todo';
    },
    corregir: () => {
      const revisados = estados();
      huecos.forEach(({ campo, marca }, i) => {
        const bien = revisados[i] === 'bien';
        marcarCampo(campo, bien);
        marca.setAttribute('data-estado', bien ? 'bien' : 'mal');
        marca.textContent = bien ? '✓' : '✗';
      });
      if (revisados.every((e) => e === 'vacio')) return { bien: false, texto: SIN_RESPONDER };
      const bien = revisados.filter((e) => e === 'bien').length;
      return bien === huecos.length
        ? { bien: true, texto: 'Todos los huecos bien.' }
        : { bien: false, texto: `${String(bien)} de ${String(huecos.length)} huecos bien.` };
    },
    limpiar: () => {
      for (const { campo, marca } of huecos) {
        limpiarCampo(campo);
        marca.removeAttribute('data-estado');
        marca.textContent = '';
      }
    },
  };
}

const TIPOS = new Map([
  ['teoria', teoria],
  ['traza', traza],
  ['codigo', codigo],
]);

interface Reloj {
  /** Al corregir: queda a la vista lo que sobró, ya sin botones. */
  readonly terminar: () => void;
  /** Lo devuelve al principio. */
  readonly quitar: () => void;
}

function montarReloj(raiz: HTMLElement): Reloj {
  const duracion = pieza(raiz, '[data-reloj-duracion]');
  const minutos = exigir(raiz.querySelector<HTMLSelectElement>('[data-reloj-minutos]'), 'minutos');
  const tiempo = pieza(raiz, '[data-reloj-tiempo]');
  const accion = pieza(raiz, '[data-reloj-accion]');
  const botonQuitar = pieza(raiz, '[data-reloj-quitar]');
  const aviso = pieza(raiz, '[data-reloj-aviso]');

  /** Segundos que quedan; undefined si no se ha puesto. */
  let quedan: number | undefined;
  let fin = 0;
  let intervalo: number | undefined;

  const pintar = (): void => {
    const corre = intervalo !== undefined;
    duracion.hidden = quedan !== undefined;
    tiempo.hidden = quedan === undefined;
    botonQuitar.hidden = quedan === undefined;
    if (quedan !== undefined) tiempo.textContent = formatoReloj(quedan);
    accion.hidden = quedan === 0;
    accion.textContent = corre ? 'Pausar' : quedan === undefined ? 'Iniciar' : 'Seguir';
    raiz.toggleAttribute('data-en-marcha', corre);
    raiz.hidden = false;
  };
  const detener = (): void => {
    window.clearInterval(intervalo);
    intervalo = undefined;
  };
  const avanzar = (): void => {
    const antes = quedan ?? 0;
    const ahora = segundosQueFaltan(fin, Date.now());
    if (ahora === antes) return;
    quedan = ahora;
    const texto = avisoReloj(antes, ahora);
    if (texto !== undefined) aviso.textContent = texto;
    // Al acabar, «Pausar» desaparece: si tenía el foco, pasa al botón que queda.
    const conFoco = document.activeElement === accion;
    if (ahora === 0) detener();
    pintar();
    if (ahora === 0 && conFoco) botonQuitar.focus();
  };
  const parar = (): void => {
    if (intervalo === undefined) return;
    avanzar();
    detener();
    pintar();
  };
  const terminar = (): void => {
    parar();
    accion.hidden = true;
    botonQuitar.hidden = true;
    aviso.textContent = '';
    raiz.hidden = quedan === undefined;
  };
  const quitar = (): void => {
    detener();
    quedan = undefined;
    aviso.textContent = '';
    pintar();
  };

  accion.addEventListener('click', () => {
    if (intervalo !== undefined) {
      parar();
      return;
    }
    quedan ??= (DURACIONES.find((m) => String(m) === minutos.value) ?? 60) * 60;
    fin = Date.now() + quedan * 1000;
    aviso.textContent = '';
    intervalo = window.setInterval(avanzar, 250);
    pintar();
  });
  botonQuitar.addEventListener('click', () => {
    quitar();
    accion.focus();
  });
  accion.removeAttribute('aria-disabled');
  return { terminar, quitar };
}

export function montarSimulacro(raiz: HTMLElement): void {
  const clave = claveSimulacro(dato(raiz, 'materia'), Number(dato(raiz, 'parcial')));
  const preguntas = [...raiz.querySelectorAll<HTMLElement>('[data-item]')].map((el): Pregunta => {
    const tipo = dato(el, 'tipo');
    const propio = TIPOS.get(tipo);
    if (propio === undefined) throw new Error(`Simulacro: tipo desconocido «${tipo}».`);
    return {
      ...propio(el),
      el,
      id: dato(el, 'item'),
      unidad: dato(el, 'unidad'),
      resultado: pieza(el, '[data-resultado]'),
      respuesta: pieza(el, '[data-respuesta]'),
    };
  });
  const ids = preguntas.map((p) => p.id);
  const ultimo = pieza(raiz, '[data-intento]');
  const corregir = pieza(raiz, '[data-corregir]');
  const corregirIgual = pieza(raiz, '[data-corregir-igual]');
  const aviso = pieza(raiz, '[data-aviso]');
  const panel = pieza(raiz, '[data-panel]');
  const panelTitulo = pieza(raiz, '[data-panel-titulo]');
  const guardado = pieza(raiz, '[data-panel-guardado]');
  const otraVez = pieza(raiz, '[data-otra-vez]');
  const fichas = preguntas.map(({ id }) => {
    const ficha = pieza(panel, `[data-ficha="${id}"]`);
    return {
      id,
      ficha,
      marca: pieza(ficha, '[data-ficha-marca]'),
      texto: pieza(ficha, '[data-ficha-texto]'),
    };
  });
  const cuentas = [...panel.querySelectorAll<HTMLElement>('[data-cuenta]')].map((el) => ({
    unidad: dato(el, 'cuenta'),
    total: dato(el, 'total'),
    texto: pieza(el, '[data-cuenta-texto]'),
  }));
  const reloj = montarReloj(pieza(raiz, '[data-reloj]'));
  /** Lo que se guardó al corregir, mientras el resultado está a la vista. */
  let guardadoAqui: Intento | undefined;

  const pintarUltimo = (): void => {
    const intento = leerIntento(clave, ids);
    ultimo.textContent = intento === undefined ? '' : resumenIntento(intento, ids);
    // Si ya no es el que se guardó aquí (se borró o se hizo otro), no decir que sigue.
    if (guardadoAqui !== undefined && JSON.stringify(intento) !== JSON.stringify(guardadoAqui)) {
      guardadoAqui = undefined;
      guardado.textContent = '';
    }
  };

  const pintarPanel = (intento: Intento): void => {
    panelTitulo.textContent = `Resultado: ${String(intento.bien.length)} de ${String(ids.length)}`;
    for (const { id, ficha, marca, texto } of fichas) {
      const bien = intento.bien.includes(id);
      ficha.setAttribute('data-estado', bien ? 'bien' : 'mal');
      marca.textContent = bien ? '✓' : '✗';
      texto.textContent = bien ? ', bien' : ', mal';
    }
    for (const { unidad, total, texto } of cuentas) {
      const bien = preguntas.filter((p) => p.unidad === unidad && intento.bien.includes(p.id));
      texto.textContent = `: ${String(bien.length)} de ${total} bien`;
    }
  };

  const corregirTodo = (): void => {
    reloj.terminar();
    const bien: string[] = [];
    const mal: string[] = [];
    for (const p of preguntas) {
      const correccion = p.corregir();
      (correccion.bien ? bien : mal).push(p.id);
      p.resultado.setAttribute('data-estado', correccion.bien ? 'bien' : 'mal');
      p.resultado.textContent = `${correccion.bien ? '✓' : '✗'} ${correccion.texto}`;
      // El porqué, abierto donde hace falta; en los aciertos queda a un toque.
      p.respuesta.toggleAttribute('open', !correccion.bien);
    }
    const intento: Intento = { bien, mal };
    if (guardarIntento(clave, intento)) {
      guardadoAqui = intento;
      guardado.textContent = 'Quedó guardado como tu último intento en este navegador.';
      pintarUltimo();
    } else {
      // Puede quedar guardado uno anterior: no mostrarlo como si fuera este.
      ultimo.textContent = '';
      guardado.textContent =
        'No se pudo guardar en este navegador: el resultado se pierde al salir de la página.';
    }
    pintarPanel(intento);
    raiz.setAttribute('data-corregido', '');
    aviso.textContent = '';
    corregir.hidden = true;
    corregirIgual.hidden = true;
    panel.hidden = false;
    panelTitulo.focus();
  };

  corregir.addEventListener('click', () => {
    const estados = preguntas.map((p) => p.respondida());
    if (estados.every((e) => e === 'nada')) {
      aviso.textContent = 'Todavía no has respondido nada.';
      return;
    }
    const faltan = estados.flatMap((e, i) => (e === 'todo' ? [] : [i + 1]));
    if (faltan.length === 0) {
      corregirTodo();
      return;
    }
    // Corregir a medias pide otro botón: una doble pulsación no se lo salta.
    const verbo = faltan.length === 1 ? 'falta' : 'faltan';
    aviso.textContent = `Te ${verbo} ${enumerar(faltan)}. Si corriges ya, lo que falte cuenta como fallo.`;
    corregirIgual.hidden = false;
  });
  corregirIgual.addEventListener('click', corregirTodo);

  // Si sigue respondiendo, el aviso ya no vale: se vuelve a contar.
  raiz.addEventListener('input', () => {
    aviso.textContent = '';
    corregirIgual.hidden = true;
  });

  otraVez.addEventListener('click', () => {
    for (const p of preguntas) {
      p.limpiar();
      p.resultado.removeAttribute('data-estado');
      p.resultado.textContent = '';
      p.respuesta.toggleAttribute('open', false);
    }
    reloj.quitar();
    raiz.removeAttribute('data-corregido');
    guardadoAqui = undefined;
    panel.hidden = true;
    corregir.hidden = false;
    preguntas[0]?.el.focus();
  });

  // Lo guardado puede cambiar fuera de aquí: el borrado del pie, otra pestaña o volver atrás.
  document.addEventListener(EVENTO_DATOS_BORRADOS, pintarUltimo);
  window.addEventListener('storage', (evento) => {
    if (!esDeLocalStorage(evento.storageArea)) return;
    if (evento.key === null || evento.key === claveCompleta(clave)) pintarUltimo();
  });
  window.addEventListener('pageshow', (evento) => {
    if (evento.persisted) pintarUltimo();
  });
  pintarUltimo();
  corregir.removeAttribute('aria-disabled');
}
