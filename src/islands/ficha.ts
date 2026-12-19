// Isla de la ficha: el libro se puede girar arrastrándolo (con inercia al
// soltar), pulsándolo (un paso, para quien no puede arrastrar) o con los botones
// «Girar a la izquierda» y «Girar a la derecha», que se ven con el foco del teclado. Al
// cargar da un giro breve hasta su pose de reposo y se queda quieto: nada se
// mueve solo más de unos segundos. Con «reducir movimiento» no hay entrada ni
// inercia: los botones cambian el ángulo al instante. Sin JS, el libro queda en
// su pose de CSS y los botones no aparecen.
//
// Seguridad: solo style.setProperty con un número formateado aquí; DOM con
// createElement y textContent.
import { GIRO_FICHA } from '../config/movimiento.ts';
import { alCambiarMovimiento, movimientoReducido } from './movimiento.ts';
import {
  anguloVisible,
  arrastrar,
  avanzarGiro,
  crearGiro,
  fijarObjetivo,
  soltar,
} from '../lib/giro.ts';

const REPOSO = 24;
const ENTRADA = -20;
const PASO_BOTON = 45;
const GRADOS_POR_PIXEL = 0.5;
const PAUSA_SIN_INERCIA_MS = 100;
/** Hasta aquí, soltar cuenta como pulsar el libro y no como arrastrarlo. */
const PIXELES_DE_PULSACION = 4;

function crearBoton(texto: string): HTMLButtonElement {
  const boton = document.createElement('button');
  boton.type = 'button';
  boton.className = 'ficha__girar';
  boton.textContent = texto;
  return boton;
}

function iniciar(raiz: HTMLElement): void {
  const escena = raiz.querySelector<HTMLElement>('[data-ficha-escena]');
  const controles = raiz.querySelector<HTMLElement>('[data-ficha-controles]');
  const libro = escena?.querySelector<HTMLElement>('.libro') ?? null;
  if (escena === null || controles === null || libro === null) {
    console.error('Ficha: falta el libro o sus controles; queda en su pose fija.');
    return;
  }

  // Empieza en reposo, que es también la pose del CSS.
  const giro = crearGiro(REPOSO, GIRO_FICHA);
  let cuadro = 0;
  let anterior: number | null = null;

  const pintar = (): void => {
    libro.style.setProperty('--libro-giro-y', `${anguloVisible(giro).toFixed(2)}deg`);
  };

  const paso = (instante: number): void => {
    cuadro = 0;
    const segundos = anterior === null ? 0 : (instante - anterior) / 1000;
    anterior = instante;
    const sigue = avanzarGiro(giro, segundos);
    pintar();
    if (sigue) cuadro = requestAnimationFrame(paso);
    else anterior = null;
  };
  const animar = (): void => {
    if (cuadro === 0 && !document.hidden) cuadro = requestAnimationFrame(paso);
  };
  const detener = (): void => {
    if (cuadro !== 0) cancelAnimationFrame(cuadro);
    cuadro = 0;
    anterior = null;
  };

  // Botones.
  const izquierda = crearBoton('Girar a la izquierda');
  const derecha = crearBoton('Girar a la derecha');
  const girar = (delta: number): void => {
    const destino = giro.objetivo + delta;
    if (movimientoReducido()) {
      detener();
      arrastrar(giro, destino);
      pintar();
    } else {
      fijarObjetivo(giro, destino);
      animar();
    }
  };
  izquierda.addEventListener('click', () => {
    girar(-PASO_BOTON);
  });
  derecha.addEventListener('click', () => {
    girar(PASO_BOTON);
  });
  controles.append(izquierda, derecha);

  // Arrastre (ratón, lápiz o dedo); el desplazamiento vertical sigue funcionando.
  let arrastre: {
    id: number;
    x: number;
    angulo: number;
    ultimoX: number;
    ultimoT: number;
    velocidad: number;
    /** Lo más lejos que llegó el puntero, en píxeles. */
    recorrido: number;
  } | null = null;
  escena.addEventListener('pointerdown', (evento) => {
    // Un solo puntero a la vez (un segundo dedo no roba el arrastre).
    if (evento.button !== 0 || !evento.isPrimary || arrastre !== null) return;
    // Lo que se estuviera moviendo queda donde se ve: ángulo, objetivo y
    // velocidad coherentes aunque se suelte sin mover.
    detener();
    arrastrar(giro, anguloVisible(giro));
    pintar();
    try {
      escena.setPointerCapture(evento.pointerId);
    } catch {
      // Sin captura, el arrastre funciona igual mientras el puntero siga encima.
    }
    arrastre = {
      id: evento.pointerId,
      x: evento.clientX,
      angulo: anguloVisible(giro),
      ultimoX: evento.clientX,
      ultimoT: evento.timeStamp,
      velocidad: 0,
      recorrido: 0,
    };
  });
  escena.addEventListener('pointermove', (evento) => {
    if (arrastre?.id !== evento.pointerId) return;
    const dt = (evento.timeStamp - arrastre.ultimoT) / 1000;
    if (dt > 0) {
      const instantanea = ((evento.clientX - arrastre.ultimoX) * GRADOS_POR_PIXEL) / dt;
      arrastre.velocidad = arrastre.velocidad * 0.6 + instantanea * 0.4;
    }
    arrastre.recorrido = Math.max(arrastre.recorrido, Math.abs(evento.clientX - arrastre.x));
    arrastre.ultimoX = evento.clientX;
    arrastre.ultimoT = evento.timeStamp;
    arrastrar(giro, arrastre.angulo + (evento.clientX - arrastre.x) * GRADOS_POR_PIXEL);
    pintar();
  });
  const terminar = (evento: PointerEvent): void => {
    if (arrastre?.id !== evento.pointerId) return;
    // Si el puntero estuvo quieto antes de soltar, no hay inercia (la velocidad
    // guardada sería de antes de la pausa).
    const quieto = evento.timeStamp - arrastre.ultimoT > PAUSA_SIN_INERCIA_MS;
    const velocidad = movimientoReducido() || quieto ? 0 : arrastre.velocidad;
    const pulsado = evento.type === 'pointerup' && arrastre.recorrido <= PIXELES_DE_PULSACION;
    arrastre = null;
    if (pulsado) {
      girar(PASO_BOTON);
      return;
    }
    if (velocidad !== 0) {
      soltar(giro, velocidad);
      animar();
    }
  };
  escena.addEventListener('pointerup', terminar);
  escena.addEventListener('pointercancel', terminar);
  escena.addEventListener('lostpointercapture', terminar);

  // Si se activa «reducir movimiento» en pleno giro, se queda en su destino.
  alCambiarMovimiento(() => {
    if (!movimientoReducido()) return;
    detener();
    arrastrar(giro, giro.objetivo);
    pintar();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) detener();
    else if (!giro.enReposo) animar();
  });

  // Giro de entrada. Se decide en el primer cuadro, cuando la página ya se
  // reveló: si se llegó con la transición compartida, el libro ya viene
  // animado desde el estante o el menú y se queda en reposo (animarlo mientras
  // dura la transición, además, la cancela).
  requestAnimationFrame(() => {
    const conTransicion =
      (document as Document & { readonly activeViewTransition?: ViewTransition | null })
        .activeViewTransition != null;
    if (movimientoReducido() || conTransicion || arrastre !== null) return;
    arrastrar(giro, ENTRADA);
    pintar();
    fijarObjetivo(giro, REPOSO);
    animar();
  });
}

for (const raiz of document.querySelectorAll<HTMLElement>('[data-ficha-libro]')) {
  iniciar(raiz);
}
