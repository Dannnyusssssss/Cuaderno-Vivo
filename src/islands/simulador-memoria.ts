// Isla del simulador de memoria. Se descarga cuando el simulador entra en
// pantalla (ver SimuladorMemoria.astro) y da vida a la cara viva que ya pintó el
// build: variantes, «tus datos», paso a paso con controles y atajos, mensaje en
// aria-live, línea activa del código y dibujo con flechas. Qué cara se ve lo
// decide el CSS con data-montado (que pone esta isla). Modo «Lápiz / Sin
// pista»: tapa el mensaje de cada paso hasta «Ver pista» y lo vuelve a tapar al
// avanzar (no se guarda). Vista enfocada: si el paso cae en un tramo de relleno,
// se marca su línea resumen; «Código completo» muestra el tramo (no se guarda).
// La caja del código sigue la línea activa desplazándose por dentro, nunca la
// página. Pausas de predicción (PRIMM): al avanzar de a un paso hacia la
// primera línea de una pausa, se pregunta antes de mostrar el paso; se puede
// responder o saltar, y «Preguntarme antes de avanzar» las apaga (no se guarda).
//
// Nunca arranca solo. Con «reducir movimiento» el cambio de paso es instantáneo
// (no hay animación). Lo escrito en «tus datos» se valida con
// src/lib/validation.ts, no se guarda y no va a la URL; un valor inválido no
// llega al motor y el simulador conserva el último estado válido.

import {
  ESCENARIOS_MEMORIA,
  esIdEscenarioMemoria,
  type PausaPrediccion,
  type Variante,
} from '../engines/escenarios/index.ts';
import { ErrorEscenario, generarPasos, type Paso } from '../engines/memoria.ts';
import { textosDeAvisos } from '../lib/dibujo-memoria.ts';
import { validarListaEnteros } from '../lib/validation.ts';
import { dibujarFlechas, dibujarPaso } from './dibujo-memoria.ts';
import { movimientoReducido } from './movimiento.ts';
import { desplazamientoParaLinea } from '../lib/seguir-linea.ts';
import { pausaAntesDe } from '../lib/pausas.ts';

/** Milisegundos por paso de cada velocidad (de muy lenta a muy rápida). */
const ESPERAS = [2400, 1600, 1100, 700, 400] as const;
/** Lo que dice el mensaje con el modo «Lápiz / Sin pista» hasta pulsar «Ver pista». */
const TEXTO_TAPADO =
  'Pista tapada: anota en tu papel qué cambia en este paso y pulsa «Ver pista» para comprobarlo.';

/**
 * Monta el simulador sobre su HTML del build. Si algo impide montarlo (escenario
 * fuera del registro, falta un control, la primera variante no se puede
 * generar), lanza un Error antes de tocar nada: cargarIsla lo avisa y el bloque
 * vuelve a su cara estática (data-sin-isla). Nunca queda un esqueleto inerte.
 */
export function montarSimulador(raiz: HTMLElement): void {
  if (raiz.dataset['montado'] !== undefined || raiz.dataset['sinIsla'] !== undefined) return;
  const id = raiz.dataset['simulador'];
  if (!esIdEscenarioMemoria(id)) {
    throw new Error(`Simulador: escenario fuera del registro («${String(id)}»).`);
  }
  const variantes: readonly Variante[] = ESCENARIOS_MEMORIA[id].variantes;

  const controles = raiz.querySelector<HTMLElement>('[data-sim-controles]');
  const mensaje = raiz.querySelector<HTMLElement>('[data-sim-mensaje]');
  const anuncio = raiz.querySelector<HTMLElement>('[data-sim-anuncio]');
  const listaAvisos = raiz.querySelector<HTMLElement>('[data-sim-avisos]');
  const contador = raiz.querySelector<HTMLElement>('[data-sim-contador]');
  const rango = raiz.querySelector<HTMLInputElement>('[data-sim-rango]');
  const velocidad = raiz.querySelector<HTMLSelectElement>('[data-sim-velocidad]');
  const botonReproducir = raiz.querySelector<HTMLButtonElement>('[data-sim-accion="reproducir"]');
  const selectorVariantes = raiz.querySelector<HTMLElement>('[data-sim-variantes]');
  const botonLapiz = raiz.querySelector<HTMLButtonElement>('[data-sim-lapiz]');
  const botonVerPista = raiz.querySelector<HTMLButtonElement>('[data-sim-ver-pista]');
  // Pausas de predicción: solo existen si alguna variante las tiene.
  const cajaPausa = raiz.querySelector<HTMLElement>('[data-sim-pausa]');
  const etiquetaPausa = raiz.querySelector<HTMLElement>('[data-sim-pausa-etiqueta]');
  const preguntaPausa = raiz.querySelector<HTMLElement>('[data-sim-pausa-pregunta]');
  const resultadoPausa = raiz.querySelector<HTMLElement>('[data-sim-pausa-resultado]');
  const seguirPausa = raiz.querySelector<HTMLButtonElement>('[data-sim-pausa-seguir]');
  const saltarPausa = raiz.querySelector<HTMLButtonElement>('[data-sim-pausa-saltar]');
  const opcionesPausa = [...raiz.querySelectorAll<HTMLButtonElement>('[data-sim-pausa-opcion]')];
  const interruptorPreguntar = raiz.querySelector<HTMLInputElement>('[data-sim-preguntar]');
  const conPausas = variantes.some((v) => v.pausas !== undefined);
  if (
    conPausas &&
    (cajaPausa === null ||
      etiquetaPausa === null ||
      preguntaPausa === null ||
      resultadoPausa === null ||
      seguirPausa === null ||
      saltarPausa === null ||
      opcionesPausa.length !== 3 ||
      interruptorPreguntar === null)
  ) {
    throw new Error(`Simulador «${id}»: faltan los controles de las pausas.`);
  }
  if (
    controles === null ||
    mensaje === null ||
    anuncio === null ||
    listaAvisos === null ||
    contador === null ||
    rango === null ||
    velocidad === null ||
    botonReproducir === null ||
    selectorVariantes === null
  ) {
    throw new Error(`Simulador «${id}»: falta un control del build.`);
  }

  let variante: Variante | undefined;
  let panel: HTMLElement | null = null;
  let lienzo: HTMLElement | null = null;
  let pasos: Paso[] = [];
  /** Línea de cada paso (para saber cuál es el primero de una línea). */
  let lineasDePasos: number[] = [];
  let actual = 0;
  let temporizador: number | undefined;
  /** Modo «Lápiz / Sin pista»: el mensaje de cada paso se tapa hasta «Ver pista». No se guarda. */
  let lapiz = false;
  /** «Código completo»: muestra los tramos de relleno. No se guarda. */
  let completo = false;
  /** «Preguntarme antes de avanzar»: activo al empezar. No se guarda. */
  let preguntar = true;
  /** Líneas cuyas pausas ya salieron en esta pasada (se reinician con Inicio o datos nuevos). */
  const pausasVistas = new Set<number>();
  /** La pausa a la vista y el paso que espera detrás; null si no hay pausa. */
  let pausaActiva: { pausa: PausaPrediccion; destino: number; respondida: boolean } | null = null;
  /** Últimos datos válidos de cada variante (si el texto nuevo no sirve, se conservan). */
  const datosValidos = new Map<string, readonly number[]>();

  const accion = (nombre: string): HTMLButtonElement | null =>
    raiz.querySelector<HTMLButtonElement>(`[data-sim-accion="${nombre}"]`);

  // El botón cambia de nombre («Reproducir» / «Pausar»): sin aria-pressed, que
  // anunciaría lo contrario de lo que pasa.
  function pausar(): void {
    if (temporizador !== undefined) window.clearTimeout(temporizador);
    temporizador = undefined;
    if (botonReproducir !== null) botonReproducir.textContent = 'Reproducir';
    // Pausado: cada paso se anuncia (mensaje y avisos).
    anuncio?.setAttribute('aria-live', 'polite');
  }

  function programar(): void {
    const nivel = Number(velocidad?.value);
    const espera = ESPERAS[Number.isInteger(nivel) ? nivel : 2] ?? ESPERAS[2];
    temporizador = window.setTimeout(() => {
      // Reproducir se detiene en cada pausa de predicción.
      if (!avanzar(actual + 1) || actual >= pasos.length - 1) pausar();
      else programar();
    }, espera);
  }

  function reproducir(): void {
    if (pasos.length === 0) return;
    if (pausaActiva !== null) {
      // Reproducir con una pausa a la vista la salta y sigue (si queda algo).
      seguirTrasPausa();
      if (actual >= pasos.length - 1) return;
    } else if (actual >= pasos.length - 1) {
      pausasVistas.clear();
      ir(0);
    }
    if (botonReproducir !== null) botonReproducir.textContent = 'Pausar';
    // Reproduciendo: no se inunda al lector de pantalla con cada paso.
    anuncio?.setAttribute('aria-live', 'off');
    programar();
  }

  function ir(indice: number): void {
    if (pasos.length === 0 || lienzo === null || panel === null) return;
    ocultarPausa();
    actual = Math.max(0, Math.min(pasos.length - 1, indice));
    const paso = pasos[actual];
    if (paso === undefined) return;
    // Primero todas las escrituras del DOM y después las lecturas (la caja que
    // sigue la línea y las flechas): así el navegador calcula el layout una vez.
    let tramo: string | undefined;
    for (const linea of panel.querySelectorAll<HTMLElement>('[data-linea]')) {
      const activa = linea.dataset['linea'] === String(paso.linea);
      marcarActiva(linea, activa);
      if (activa) tramo = linea.dataset['relleno'];
    }
    // Vista enfocada: el resumen del tramo donde cae el paso hace de línea activa.
    for (const resumen of panel.querySelectorAll<HTMLElement>('[data-sim-resumen]')) {
      marcarActiva(resumen, tramo !== undefined && resumen.dataset['simResumen'] === tramo);
    }
    if (mensaje !== null) {
      // Con «Lápiz», cada paso nuevo llega tapado (también al avanzar).
      mensaje.textContent = lapiz ? TEXTO_TAPADO : paso.mensaje;
      if (lapiz) mensaje.dataset['tapado'] = '';
      else delete mensaje.dataset['tapado'];
    }
    if (botonVerPista !== null) botonVerPista.hidden = !lapiz;
    if (listaAvisos !== null) {
      listaAvisos.replaceChildren(
        ...textosDeAvisos(paso).map((t) => {
          const li = document.createElement('li');
          li.className = 'etiqueta etiqueta--error';
          li.textContent = `✗ ${t}`;
          return li;
        }),
      );
    }
    if (contador !== null)
      contador.textContent = `Paso ${String(actual + 1)} de ${String(pasos.length)}`;
    if (rango !== null) {
      rango.max = String(pasos.length - 1);
      rango.value = String(actual);
      rango.setAttribute('aria-valuetext', `Paso ${String(actual + 1)} de ${String(pasos.length)}`);
    }
    const alInicio = actual === 0;
    const alFinal = actual === pasos.length - 1;
    const inicio = accion('inicio');
    const anterior = accion('anterior');
    const siguiente = accion('siguiente');
    // aria-disabled (no disabled): el botón conserva el foco y los atajos siguen funcionando.
    inicio?.setAttribute('aria-disabled', String(alInicio));
    anterior?.setAttribute('aria-disabled', String(alInicio));
    siguiente?.setAttribute('aria-disabled', String(alFinal));
    dibujarPaso(lienzo, paso);
    seguirLinea();
    dibujarFlechas(lienzo);
  }

  /**
   * Avanza al paso `destino`, salvo que antes toque una pausa de predicción:
   * entonces la muestra y devuelve false (el paso espera detrás de la pausa).
   */
  function avanzar(destino: number): boolean {
    const pausa = preguntar
      ? pausaAntesDe(lineasDePasos, actual, destino, variante?.pausas, pausasVistas)
      : undefined;
    if (pausa === undefined) {
      ir(destino);
      return true;
    }
    mostrarPausa(pausa, destino);
    return false;
  }

  /** «Siguiente» y →: con una pausa a la vista, la saltan; si no, avanzan un paso. */
  function siguiente(): void {
    pausar();
    if (pausaActiva !== null) seguirTrasPausa();
    else avanzar(actual + 1);
  }

  /** La pausa ocupa el sitio del mensaje; el dibujo sigue en el paso anterior. */
  function mostrarPausa(pausa: PausaPrediccion, destino: number): void {
    if (cajaPausa === null || etiquetaPausa === null || preguntaPausa === null) return;
    pausar();
    pausaActiva = { pausa, destino, respondida: false };
    etiquetaPausa.textContent = `Antes de avanzar · Paso ${String(destino + 1)} de ${String(pasos.length)}`;
    preguntaPausa.textContent = pausa.pregunta;
    opcionesPausa.forEach((boton, i) => {
      boton.textContent = pausa.opciones[i]?.texto ?? '';
      boton.removeAttribute('aria-disabled');
      delete boton.dataset['estado'];
    });
    if (resultadoPausa !== null) {
      resultadoPausa.textContent = '';
      resultadoPausa.hidden = true;
      delete resultadoPausa.dataset['estado'];
    }
    if (seguirPausa !== null) seguirPausa.hidden = true;
    if (saltarPausa !== null) saltarPausa.hidden = false;
    if (mensaje !== null) mensaje.hidden = true;
    if (listaAvisos !== null) listaAvisos.hidden = true;
    if (botonVerPista !== null) botonVerPista.hidden = true;
    cajaPausa.hidden = false;
  }

  function ocultarPausa(): void {
    if (pausaActiva === null) return;
    pausaActiva = null;
    // Si el foco estaba en la tarjeta («Ver el paso», «Saltar»), no se pierde en
    // el body: pasa a «Siguiente» y los atajos siguen funcionando.
    const focoEnTarjeta = cajaPausa?.contains(document.activeElement) === true;
    if (cajaPausa !== null) cajaPausa.hidden = true;
    if (focoEnTarjeta) accion('siguiente')?.focus({ preventScroll: true });
    if (mensaje !== null) mensaje.hidden = false;
    if (listaAvisos !== null) listaAvisos.hidden = false;
  }

  /** Marca la respuesta: ✓ o ✗ con texto en la opción, y el porqué; nada solo con color. */
  function responder(elegida: number): void {
    if (pausaActiva === null || pausaActiva.respondida || resultadoPausa === null) return;
    const { pausa } = pausaActiva;
    pausaActiva.respondida = true;
    opcionesPausa.forEach((boton, i) => {
      const texto = pausa.opciones[i]?.texto ?? '';
      boton.setAttribute('aria-disabled', 'true');
      if (i === pausa.correcta) {
        boton.dataset['estado'] = 'correcta';
        boton.textContent = `✓ ${texto}`;
      } else if (i === elegida) {
        boton.dataset['estado'] = 'incorrecta';
        boton.textContent = `✗ ${texto}`;
      }
    });
    const correcta = pausa.opciones[pausa.correcta];
    const opcionElegida = pausa.opciones[elegida];
    if (opcionElegida === undefined)
      throw new Error(`Simulador: opción ${String(elegida)} inexistente.`);
    const porque = opcionElegida.porque;
    const acierto = elegida === pausa.correcta;
    resultadoPausa.dataset['estado'] = acierto ? 'acierto' : 'error';
    resultadoPausa.textContent = acierto
      ? `✓ Sí. ${porque}`
      : `✗ No. ${porque} La correcta: ${correcta.texto}.`;
    resultadoPausa.hidden = false;
    if (saltarPausa !== null) saltarPausa.hidden = true;
    if (seguirPausa !== null) {
      seguirPausa.hidden = false;
      // El foco pasa a «Ver el paso»: la opción elegida ya no hace nada.
      seguirPausa.focus({ preventScroll: true });
    }
  }

  /** «Ver el paso», «Saltar», Siguiente o → con la pausa a la vista: muestra el paso. */
  function seguirTrasPausa(): void {
    if (pausaActiva === null) return;
    const { pausa, destino } = pausaActiva;
    pausasVistas.add(pausa.linea);
    ir(destino);
  }

  function usarPasos(nuevos: Paso[]): void {
    pasos = nuevos;
    lineasDePasos = nuevos.map((p) => p.linea);
    pausasVistas.clear();
  }

  function marcarActiva(linea: HTMLElement, activa: boolean): void {
    if (activa) {
      linea.dataset['activa'] = '';
      linea.setAttribute('aria-current', 'step');
    } else if (linea.dataset['activa'] !== undefined) {
      delete linea.dataset['activa'];
      linea.removeAttribute('aria-current');
    }
  }

  /**
   * Desplaza la caja del código (solo la caja: nunca la página) para que la
   * línea activa visible quede a la vista, a un tercio del borde superior. Sin
   * animación con «reducir movimiento».
   */
  function seguirLinea(): void {
    const caja = panel?.querySelector<HTMLElement>('[data-sim-caja]');
    if (caja === null || caja === undefined) return;
    const objetivo = [
      ...caja.querySelectorAll<HTMLElement>(
        '[data-linea][data-activa], [data-sim-resumen][data-activa]',
      ),
    ].find((l) => l.offsetParent !== null);
    if (objetivo === undefined) return;
    const top = desplazamientoParaLinea({
      arriba: objetivo.offsetTop,
      alto: objetivo.offsetHeight,
      desplazada: caja.scrollTop,
      altoCaja: caja.clientHeight,
    });
    if (top === null) return;
    caja.scrollTo({ top, behavior: movimientoReducido() ? 'instant' : 'smooth' });
  }

  /**
   * Genera los pasos de una variante. Si el escenario no se puede generar
   * (ErrorEscenario), devuelve el motivo y no toca nada; otro error sube.
   */
  function generar(nueva: Variante, datos: readonly number[]): Paso[] | string {
    try {
      return generarPasos(nueva.construir(datos));
    } catch (e) {
      if (e instanceof ErrorEscenario) return 'No se pudo preparar el paso a paso con esos datos.';
      throw e;
    }
  }

  function mostrarError(texto: string): void {
    const error = panel?.querySelector<HTMLElement>('[data-sim-error]');
    if (error !== null && error !== undefined) error.textContent = texto;
    else if (mensaje !== null) mensaje.textContent = texto;
  }

  /** Elige una variante; devuelve false (sin tocar nada) si no existe o no se puede generar. */
  function elegirVariante(idVariante: string): boolean {
    const nueva = variantes.find((v) => v.id === idVariante);
    if (nueva === undefined) return false;
    const datos =
      nueva.datos === undefined ? [] : (datosValidos.get(nueva.id) ?? nueva.datos.porDefecto);
    const generados = generar(nueva, datos);
    // Si la variante no se puede generar, todo queda como estaba.
    if (typeof generados === 'string') {
      mostrarError(generados);
      return false;
    }
    for (const p of raiz.querySelectorAll<HTMLElement>('[data-sim-panel]')) {
      const elegido = p.dataset['simPanel'] === nueva.id;
      p.hidden = !elegido;
      if (elegido) {
        panel = p;
        lienzo = p.querySelector<HTMLElement>('[data-sim-vivo]');
      }
    }
    for (const b of raiz.querySelectorAll<HTMLButtonElement>('[data-sim-variante]')) {
      b.setAttribute('aria-pressed', String(b.dataset['simVariante'] === nueva.id));
    }
    // La caja muestra los datos con los que se generó, sin avisos pendientes.
    const entrada = panel?.querySelector<HTMLInputElement>('.sim__entrada');
    if (entrada !== null && entrada !== undefined && nueva.datos !== undefined) {
      entrada.value = datos.join(', ');
      entrada.removeAttribute('aria-invalid');
      mostrarError('');
    }
    pausar();
    variante = nueva;
    usarPasos(generados);
    ir(0);
    return true;
  }

  /** Valida «tus datos» del panel; devuelve null y muestra el aviso si no sirven. */
  function leerDatos(
    entrada: HTMLInputElement | null | undefined,
    limites: Variante['datos'],
  ): number[] | null {
    if (entrada === null || entrada === undefined || limites === undefined) return null;
    const resultado = validarListaEnteros(entrada.value, {
      min: limites.min,
      max: limites.max,
      maxCantidad: limites.cantidad,
      minCantidad: limites.cantidad,
    });
    const error = entrada.form?.querySelector<HTMLElement>('[data-sim-error]');
    if (!resultado.ok) {
      if (error !== null && error !== undefined) error.textContent = resultado.error;
      entrada.setAttribute('aria-invalid', 'true');
      return null;
    }
    if (error !== null && error !== undefined) error.textContent = '';
    entrada.removeAttribute('aria-invalid');
    return resultado.valor;
  }

  // --- «Tus datos» ---
  for (const form of raiz.querySelectorAll<HTMLFormElement>('[data-sim-datos]')) {
    form.addEventListener('submit', (evento) => {
      evento.preventDefault();
      const entrada = form.querySelector<HTMLInputElement>('.sim__entrada');
      if (variante === undefined) return;
      const datos = leerDatos(entrada, variante.datos);
      if (datos === null) return;
      const generados = generar(variante, datos);
      if (typeof generados === 'string') {
        mostrarError(generados);
        return;
      }
      datosValidos.set(variante.id, datos);
      pausar();
      usarPasos(generados);
      ir(0);
    });
  }

  // --- Controles ---
  for (const boton of raiz.querySelectorAll<HTMLButtonElement>('[data-sim-completo]')) {
    boton.addEventListener('click', () => {
      completo = !completo;
      raiz.toggleAttribute('data-completo', completo);
      for (const b of raiz.querySelectorAll('[data-sim-completo]')) {
        b.setAttribute('aria-pressed', String(completo));
      }
      seguirLinea();
    });
  }

  botonLapiz?.addEventListener('click', () => {
    lapiz = !lapiz;
    botonLapiz.setAttribute('aria-pressed', String(lapiz));
    // Con una pausa a la vista, se conserva: el lápiz vale para el paso que espera.
    if (pausaActiva === null) ir(actual);
  });

  botonVerPista?.addEventListener('click', () => {
    const paso = pasos[actual];
    if (!lapiz || paso === undefined) return;
    mensaje.textContent = paso.mensaje;
    delete mensaje.dataset['tapado'];
  });

  accion('inicio')?.addEventListener('click', () => {
    pausar();
    // Volver al inicio es otra pasada: las pausas vuelven a preguntar.
    pausasVistas.clear();
    ir(0);
  });
  accion('anterior')?.addEventListener('click', () => {
    pausar();
    ir(actual - 1);
  });
  accion('siguiente')?.addEventListener('click', siguiente);
  opcionesPausa.forEach((boton, i) => {
    boton.addEventListener('click', () => {
      responder(i);
    });
  });
  seguirPausa?.addEventListener('click', seguirTrasPausa);
  saltarPausa?.addEventListener('click', seguirTrasPausa);
  interruptorPreguntar?.addEventListener('change', () => {
    preguntar = interruptorPreguntar.checked;
    // Apagarlas con una pausa a la vista muestra el paso que esperaba.
    if (!preguntar) seguirTrasPausa();
  });
  botonReproducir.addEventListener('click', () => {
    if (temporizador === undefined) reproducir();
    else pausar();
  });
  rango.addEventListener('input', () => {
    pausar();
    const valor = Number(rango.value);
    if (Number.isInteger(valor)) ir(valor);
  });
  velocidad.addEventListener('change', () => {
    if (temporizador !== undefined) {
      window.clearTimeout(temporizador);
      programar();
    }
  });
  for (const b of raiz.querySelectorAll<HTMLButtonElement>('[data-sim-variante]')) {
    b.addEventListener('click', () => {
      elegirVariante(b.dataset['simVariante'] ?? '');
    });
  }

  // Atajos solo con el foco dentro del simulador (y nunca mientras se escribe).
  raiz.addEventListener('keydown', (evento) => {
    const objetivo = evento.target;
    if (
      objetivo instanceof HTMLInputElement ||
      objetivo instanceof HTMLSelectElement ||
      objetivo instanceof HTMLTextAreaElement ||
      evento.altKey ||
      evento.ctrlKey ||
      evento.metaKey
    ) {
      return;
    }
    if (evento.key === 'ArrowLeft') {
      evento.preventDefault();
      pausar();
      ir(actual - 1);
    } else if (evento.key === 'ArrowRight') {
      evento.preventDefault();
      siguiente();
    } else if (evento.key === ' ' && !(objetivo instanceof HTMLButtonElement)) {
      evento.preventDefault();
      if (temporizador === undefined) reproducir();
      else pausar();
    }
  });

  // Pausa al ocultar la pestaña; las flechas se recalculan al cambiar el tamaño.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pausar();
  });
  if ('ResizeObserver' in window) {
    new ResizeObserver(() => {
      if (lienzo !== null) dibujarFlechas(lienzo);
    }).observe(raiz);
  }

  // «Preguntarme antes de avanzar» empieza activo aunque el navegador haya
  // restaurado la casilla desmarcada al recargar: la casilla y el estado coinciden.
  if (interruptorPreguntar !== null) interruptorPreguntar.checked = true;
  if (!elegirVariante(variantes[0]?.id ?? '')) {
    throw new Error(`Simulador «${id}»: no se pudo preparar la primera variante.`);
  }
  // Los controles nacen inactivos (aria-disabled y fuera del orden de Tab): ya
  // funcionan. ir() vuelve a marcar los que no sirven en el primer paso.
  for (const control of raiz.querySelectorAll('[data-sim-inactivo]')) {
    control.removeAttribute('aria-disabled');
    control.removeAttribute('tabindex');
  }
  ir(0);
  // Al final, en la misma tarea: el CSS cambia a la cara viva ya con la variante
  // elegida (sin pintar nada a medias). También evita montar dos veces.
  raiz.dataset['montado'] = '';
}
