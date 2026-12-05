// Isla del simulador de memoria. Se descarga cuando el simulador entra en
// pantalla (ver SimuladorMemoria.astro) y da vida a la cara viva que ya pintó el
// build: variantes, «tus datos», paso a paso con controles y atajos, mensaje en
// aria-live, línea activa del código y dibujo con flechas. Qué cara se ve lo
// decide el CSS con data-montado (que pone esta isla). Modo «Lápiz / Sin
// pista»: tapa el mensaje de cada paso hasta «Ver pista» y lo vuelve a tapar al
// avanzar (no se guarda). Vista enfocada: si el paso cae en un tramo de relleno,
// se marca su línea resumen; «Código completo» muestra el tramo (no se guarda).
// La caja del código sigue la línea activa desplazándose por dentro, nunca la
// página.
//
// Nunca arranca solo. Con «reducir movimiento» el cambio de paso es instantáneo
// (no hay animación). Lo escrito en «tus datos» se valida con
// src/lib/validation.ts, no se guarda y no va a la URL; un valor inválido no
// llega al motor y el simulador conserva el último estado válido.

import {
  ESCENARIOS_MEMORIA,
  esIdEscenarioMemoria,
  type Variante,
} from '../engines/escenarios/index.ts';
import { ErrorEscenario, generarPasos, type Paso } from '../engines/memoria.ts';
import { textosDeAvisos } from '../lib/dibujo-memoria.ts';
import { validarListaEnteros } from '../lib/validation.ts';
import { dibujarFlechas, dibujarPaso } from './dibujo-memoria.ts';
import { movimientoReducido } from './movimiento.ts';
import { desplazamientoParaLinea } from '../lib/seguir-linea.ts';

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
  let actual = 0;
  let temporizador: number | undefined;
  /** Modo «Lápiz / Sin pista»: el mensaje de cada paso se tapa hasta «Ver pista». No se guarda. */
  let lapiz = false;
  /** «Código completo»: muestra los tramos de relleno. No se guarda. */
  let completo = false;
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
      ir(actual + 1);
      if (actual >= pasos.length - 1) pausar();
      else programar();
    }, espera);
  }

  function reproducir(): void {
    if (pasos.length === 0) return;
    if (actual >= pasos.length - 1) ir(0);
    if (botonReproducir !== null) botonReproducir.textContent = 'Pausar';
    // Reproduciendo: no se inunda al lector de pantalla con cada paso.
    anuncio?.setAttribute('aria-live', 'off');
    programar();
  }

  function ir(indice: number): void {
    if (pasos.length === 0 || lienzo === null || panel === null) return;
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
    pasos = generados;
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
      pasos = generados;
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
    ir(actual);
  });

  botonVerPista?.addEventListener('click', () => {
    const paso = pasos[actual];
    if (!lapiz || paso === undefined) return;
    mensaje.textContent = paso.mensaje;
    delete mensaje.dataset['tapado'];
  });

  accion('inicio')?.addEventListener('click', () => {
    pausar();
    ir(0);
  });
  accion('anterior')?.addEventListener('click', () => {
    pausar();
    ir(actual - 1);
  });
  accion('siguiente')?.addEventListener('click', () => {
    pausar();
    ir(actual + 1);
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
      pausar();
      ir(actual + 1);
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
