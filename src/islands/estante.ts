// Isla del estante de la portada. Sin ella el estante se ve y se usa entero; con
// ella suma:
// - filtros por área y semestre (botones de alternancia; nada se guarda ni va a
//   la URL);
// - botones «Anterior» y «Siguiente» cuando la fila no cabe;
// - la ola con resortes al pasar el cursor, solo con puntero fino y sin
//   «reducir movimiento». El bucle solo corre mientras algo se mueve.
//
// Seguridad: el DOM se crea con createElement/textContent; las propiedades CSS
// se escriben con style.setProperty y solo con números formateados aquí; las
// áreas y los semestres salen de los data-* del build y se validan.
import { RESORTES_ESTANTE } from '../config/movimiento.ts';
import { ordinalSemestre } from '../lib/estante.ts';
import { alCambiarMovimiento, movimientoReducido, reducidoPorSitio } from './movimiento.ts';
import {
  alzaVisible,
  avanzar,
  crearResortes,
  fijarCentros,
  fijarPuntero,
  giro,
  type Resortes,
} from '../lib/resortes.ts';

const CONSULTA_OLA =
  '(hover: hover) and (pointer: fine) and (min-width: 40.0625rem) and (prefers-reduced-motion: no-preference)';
const SLUG = /^[a-z0-9-]+$/;

interface Cuaderno {
  readonly elemento: HTMLElement;
  readonly area: string;
  readonly semestre: number;
}

interface Opcion<T> {
  readonly valor: T | null;
  readonly texto: string;
}

/** Lee y valida los datos de un cuaderno; null si algo no cuadra (se queda fuera de los filtros). */
function leerCuaderno(elemento: HTMLElement): Cuaderno | null {
  const area = elemento.dataset['area'] ?? '';
  const semestre = Number(elemento.dataset['semestre']);
  if (!SLUG.test(area) || !Number.isInteger(semestre) || semestre < 1 || semestre > 10) {
    return null;
  }
  return { elemento, area, semestre };
}

function crearBoton(texto: string, clase: string): HTMLButtonElement {
  const boton = document.createElement('button');
  boton.type = 'button';
  boton.className = clase;
  boton.textContent = texto;
  return boton;
}

/** Grupo de botones de alternancia con una sola opción activa. */
function crearGrupo<T>(
  id: string,
  titulo: string,
  opciones: readonly Opcion<T>[],
  alElegir: (valor: T | null) => void,
): {
  readonly elemento: HTMLElement;
  readonly reiniciar: () => void;
  readonly enfocar: () => void;
} {
  const grupo = document.createElement('div');
  grupo.className = 'estante__grupo';
  grupo.setAttribute('role', 'group');
  const rotulo = document.createElement('span');
  rotulo.className = 'estante__grupo-titulo';
  rotulo.id = id;
  rotulo.textContent = titulo;
  grupo.setAttribute('aria-labelledby', id);
  grupo.append(rotulo);

  const botones = opciones.map((opcion, indice) => {
    const boton = crearBoton(opcion.texto, 'estante__opcion');
    boton.setAttribute('aria-pressed', indice === 0 ? 'true' : 'false');
    boton.addEventListener('click', () => {
      for (const otro of botones) otro.setAttribute('aria-pressed', String(otro === boton));
      alElegir(opcion.valor);
    });
    grupo.append(boton);
    return boton;
  });

  const reiniciar = (): void => {
    botones.forEach((boton, indice) => {
      boton.setAttribute('aria-pressed', String(indice === 0));
    });
  };
  const enfocar = (): void => {
    botones[0]?.focus();
  };
  return { elemento: grupo, reiniciar, enfocar };
}

function iniciar(raiz: HTMLElement, prefijo: string): void {
  const fila = raiz.querySelector<HTMLElement>('[data-estante-fila]');
  const controles = raiz.querySelector<HTMLElement>('[data-estante-controles]');
  if (fila === null || controles === null) {
    console.error('Estante: falta la fila o los controles; se queda sin filtros ni ola.');
    return;
  }

  // Si un cuaderno trae datos que no cuadran, la isla no se activa: el estante
  // sigue entero y usable como sin JS (filtrar a medias dejaría uno encima de otro).
  const cuadernos: Cuaderno[] = [];
  for (const elemento of fila.querySelectorAll<HTMLElement>(':scope > .estante__item')) {
    const cuaderno = leerCuaderno(elemento);
    if (cuaderno === null) {
      console.error('Estante: un cuaderno tiene área o semestre no válidos; sin filtros ni ola.');
      return;
    }
    cuadernos.push(cuaderno);
  }
  if (cuadernos.length === 0) return;

  let visibles: Cuaderno[] = cuadernos;
  let filtroArea: string | null = null;
  let filtroSemestre: number | null = null;

  // --- Ola ----------------------------------------------------------------
  const consultaOla = window.matchMedia(CONSULTA_OLA);
  let resortes: Resortes | null = null;
  let cuadroPedido = 0;
  let instanteAnterior: number | null = null;
  let punteroPendiente = false;
  let punteroX: number | null = null;

  const limpiarPropiedades = (): void => {
    for (const { elemento } of cuadernos) {
      elemento.style.removeProperty('--alza');
      elemento.style.removeProperty('--giro');
    }
  };

  const pintar = (r: Resortes): void => {
    visibles.forEach(({ elemento }, i) => {
      elemento.style.setProperty('--alza', alzaVisible(r, i).toFixed(2));
      elemento.style.setProperty('--giro', giro(r, i).toFixed(2));
    });
  };

  const detener = (): void => {
    if (cuadroPedido !== 0) cancelAnimationFrame(cuadroPedido);
    cuadroPedido = 0;
    instanteAnterior = null;
    raiz.removeAttribute('data-ola-activa');
  };

  const cuadro = (instante: number): void => {
    cuadroPedido = 0;
    const r = resortes;
    if (r === null) return;
    if (punteroPendiente) {
      fijarPuntero(r, punteroX);
      punteroPendiente = false;
    }
    const segundos = instanteAnterior === null ? 0 : (instante - instanteAnterior) / 1000;
    instanteAnterior = instante;
    const sigue = avanzar(r, segundos);
    pintar(r);
    if (sigue) {
      cuadroPedido = requestAnimationFrame(cuadro);
    } else {
      instanteAnterior = null;
      raiz.removeAttribute('data-ola-activa');
      if (punteroX === null) limpiarPropiedades();
    }
  };

  const despertar = (): void => {
    if (resortes === null || cuadroPedido !== 0 || document.hidden) return;
    raiz.setAttribute('data-ola-activa', '');
    cuadroPedido = requestAnimationFrame(cuadro);
  };

  /** Centros en coordenadas del contenido de la fila (no cambian al desplazarla). */
  const medirCentros = (): void => {
    if (resortes === null) return;
    fijarCentros(
      resortes,
      visibles.map(({ elemento }) => elemento.offsetLeft + elemento.offsetWidth / 2),
    );
    despertar();
  };

  const prepararOla = (): void => {
    detener();
    limpiarPropiedades();
    resortes =
      consultaOla.matches && !reducidoPorSitio() && visibles.length > 0
        ? crearResortes(visibles.length, RESORTES_ESTANTE)
        : null;
    punteroX = null;
    punteroPendiente = false;
    medirCentros();
  };

  // Última x del cursor en la ventana: al desplazar la fila con el ratón quieto,
  // la posición dentro de la fila cambia y la ola debe seguirla.
  let clienteX: number | null = null;
  const situarPuntero = (): void => {
    if (resortes === null || clienteX === null) return;
    punteroX = clienteX - fila.getBoundingClientRect().left + fila.scrollLeft;
    punteroPendiente = true;
    despertar();
  };

  fila.addEventListener('pointermove', (evento) => {
    if (resortes === null || evento.pointerType !== 'mouse') return;
    clienteX = evento.clientX;
    situarPuntero();
  });
  fila.addEventListener('pointerleave', () => {
    clienteX = null;
    if (resortes === null) return;
    punteroX = null;
    punteroPendiente = true;
    despertar();
  });
  fila.addEventListener('scroll', situarPuntero, { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      detener();
    } else if (resortes !== null && !resortes.enReposo) {
      despertar();
    }
  });
  consultaOla.addEventListener('change', prepararOla);
  alCambiarMovimiento(prepararOla);

  // --- Anterior / Siguiente ----------------------------------------------
  const desplazamiento = document.createElement('div');
  desplazamiento.className = 'estante__desplazamiento';
  const anterior = crearBoton('Anterior', 'estante__flecha');
  const siguiente = crearBoton('Siguiente', 'estante__flecha');
  desplazamiento.append(anterior, siguiente);

  // aria-disabled en vez de disabled: un botón deshabilitado con el foco lo
  // perdería al llegar al extremo de la fila.
  const habilitar = (boton: HTMLButtonElement, si: boolean): void => {
    boton.setAttribute('aria-disabled', String(!si));
  };
  const actualizarDesplazamiento = (): void => {
    const sobra = fila.scrollWidth - fila.clientWidth;
    const conFoco = desplazamiento.contains(document.activeElement);
    desplazamiento.hidden = sobra <= 1;
    if (desplazamiento.hidden && conFoco) {
      visibles[0]?.elemento.querySelector<HTMLElement>('.estante__enlace')?.focus();
    }
    habilitar(anterior, fila.scrollLeft > 1);
    habilitar(siguiente, fila.scrollLeft < sobra - 1);
  };
  const mover = (sentido: 1 | -1): void => {
    const boton = sentido === 1 ? siguiente : anterior;
    if (boton.getAttribute('aria-disabled') === 'true') return;
    fila.scrollBy({
      left: sentido * fila.clientWidth * 0.8,
      behavior: movimientoReducido() ? 'auto' : 'smooth',
    });
  };
  anterior.addEventListener('click', () => {
    mover(-1);
  });
  siguiente.addEventListener('click', () => {
    mover(1);
  });
  fila.addEventListener('scroll', actualizarDesplazamiento, { passive: true });

  // --- Filtros -------------------------------------------------------------
  const estado = document.createElement('p');
  // Solo para lectores de pantalla: el número no se muestra junto a los filtros.
  estado.className = 'estante__estado visualmente-oculto';
  estado.setAttribute('role', 'status');

  const vacio = document.createElement('div');
  vacio.className = 'estante__vacio';
  vacio.hidden = true;
  const textoVacio = document.createElement('p');
  textoVacio.textContent = 'No hay cuadernos con estos filtros.';
  const quitar = crearBoton('Quitar los filtros', 'estante__opcion');
  vacio.append(textoVacio, quitar);

  const aplicarFiltros = (): void => {
    visibles = cuadernos.filter(
      (c) =>
        (filtroArea === null || c.area === filtroArea) &&
        (filtroSemestre === null || c.semestre === filtroSemestre),
    );
    for (const { elemento } of cuadernos) elemento.hidden = true;
    visibles.forEach(({ elemento }, i) => {
      elemento.hidden = false;
      elemento.dataset['i'] = String(i);
    });
    if (visibles.length > 0) fila.dataset['n'] = String(visibles.length);
    fila.hidden = visibles.length === 0;
    vacio.hidden = visibles.length > 0;
    // El filtro activo va en el mensaje: si dos filtros dan la misma cuenta, el
    // texto cambia igual y el lector de pantalla lo anuncia.
    const activos = [
      filtroArea === null ? null : (areas.find((a) => a.valor === filtroArea)?.texto ?? null),
      filtroSemestre === null ? null : ordinalSemestre(filtroSemestre),
    ].filter((t): t is string => t !== null);
    const cuenta =
      visibles.length === 1
        ? 'se muestra 1 cuaderno.'
        : `se muestran ${String(visibles.length)} cuadernos.`;
    estado.textContent =
      activos.length === 0 ? `Todos los cuadernos: ${cuenta}` : `${activos.join(', ')}: ${cuenta}`;
    prepararOla();
    actualizarDesplazamiento();
  };

  const areas: Opcion<string>[] = [{ valor: null, texto: 'Todas' }];
  for (const { area, elemento } of cuadernos) {
    if (areas.some((a) => a.valor === area)) continue;
    areas.push({ valor: area, texto: elemento.dataset['areaNombre'] ?? area });
  }
  const semestres: Opcion<number>[] = [{ valor: null, texto: 'Todos' }];
  for (const semestre of [...new Set(cuadernos.map((c) => c.semestre))].sort((a, b) => a - b)) {
    semestres.push({ valor: semestre, texto: ordinalSemestre(semestre) });
  }

  const grupoArea = crearGrupo(`${prefijo}-area`, 'Área', areas, (valor) => {
    filtroArea = valor;
    aplicarFiltros();
  });
  const grupoSemestre = crearGrupo(`${prefijo}-semestre`, 'Semestre', semestres, (valor) => {
    filtroSemestre = valor;
    aplicarFiltros();
  });

  const filtros = document.createElement('div');
  filtros.className = 'estante__filtros';
  // Con una sola opción real no hay nada que filtrar: el grupo no aparece.
  const conArea = areas.length > 2;
  const conSemestre = semestres.length > 2;
  if (conArea) filtros.append(grupoArea.elemento);
  if (conSemestre) filtros.append(grupoSemestre.elemento);

  quitar.addEventListener('click', () => {
    filtroArea = null;
    filtroSemestre = null;
    grupoArea.reiniciar();
    grupoSemestre.reiniciar();
    // El botón se oculta al aplicar: el foco pasa al primer filtro visible.
    if (conArea) grupoArea.enfocar();
    else if (conSemestre) grupoSemestre.enfocar();
    aplicarFiltros();
  });
  controles.append(filtros, estado);
  fila.after(vacio, desplazamiento);

  new ResizeObserver(() => {
    medirCentros();
    actualizarDesplazamiento();
  }).observe(fila);

  aplicarFiltros();
}

document.querySelectorAll<HTMLElement>('[data-estante]').forEach((raiz, indice) => {
  iniciar(raiz, `estante-${String(indice)}`);
});
