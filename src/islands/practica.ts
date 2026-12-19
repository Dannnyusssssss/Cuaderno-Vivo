// Práctica de la unidad (DOMAIN.md §9): monta sobre el HTML del build y solo
// mejora lo que ya se lee sin JavaScript.
//
// - Huecos (src/components/Huecos.astro): arma el código de cada nivel clonando el
//   de la versión estática (los niveles 2 y 3, al elegirlos); selector de nivel,
//   revisar, mostrar respuestas y borrar; nivel 3, el código de memoria revisado
//   línea por línea.
// - Quiz (src/components/Quiz.astro): «Comprobar» marca ✓ o ✗ con texto y abre
//   la explicación.
// - Traza (src/components/Traza.astro): un campo y «Comprobar» por pregunta, el
//   error típico explicado y el modo «Lápiz / Sin pista».
//
// Lo que escribe el lector se corrige con src/lib/practica.ts (topes y recorrido
// lineal, sin regex) contra respuestas que el build ya dejó normalizadas. Solo
// textContent y atributos: nada de HTML armado con datos. No se guarda nada.

import {
  camposDeNivel,
  esperadasDeVistas,
  separarFormas,
  type CampoHueco,
  type EsperadaConSangria,
  type HuecoLeido,
} from '../lib/huecos-vivos.ts';
import {
  FORMATO_EXPRESION,
  plegarFilas,
  revisarHueco,
  revisarMemoria,
  revisarTraza,
  type FilaRevision,
  type RangoLineas,
  type ResultadoMemoria,
} from '../lib/practica.ts';
import { CLASE_TOKEN, tokenizar } from '../lib/tokenizador-cpp.ts';
import { leerRangoTramo } from '../lib/tramos-codigo.ts';
import { TOPES_PRACTICA } from '../lib/validation.ts';

function anunciar(resultado: HTMLElement | null, texto: string, estado?: 'bien' | 'mal'): void {
  if (resultado === null) return;
  resultado.textContent = texto;
  if (estado === undefined) resultado.removeAttribute('data-estado');
  else resultado.setAttribute('data-estado', estado);
}

const MARCA = { bien: '✓', mal: '✗', vacio: '' } as const;

function montarPanelHuecos(panel: HTMLElement, nivel: number): void {
  const campos = [...panel.querySelectorAll<HTMLInputElement>('input[data-aceptadas]')];
  const resultado = panel.querySelector<HTMLElement>('[data-resultado]');
  const marcar = (campo: HTMLInputElement, estado: 'bien' | 'mal' | 'vacio') => {
    const marca = campo.nextElementSibling;
    if (marca instanceof HTMLElement && marca.hasAttribute('data-marca')) {
      marca.textContent = MARCA[estado];
      if (estado === 'vacio') marca.removeAttribute('data-estado');
      else marca.setAttribute('data-estado', estado);
    }
    if (estado === 'vacio') campo.removeAttribute('aria-invalid');
    else campo.setAttribute('aria-invalid', estado === 'mal' ? 'true' : 'false');
  };

  panel.querySelector('[data-accion="revisar"]')?.addEventListener('click', () => {
    let bien = 0;
    let vacios = 0;
    for (const campo of campos) {
      const estado = revisarHueco(
        campo.value,
        separarFormas(campo.getAttribute('data-aceptadas') ?? ''),
      );
      if (estado === 'bien') bien += 1;
      if (estado === 'vacio') vacios += 1;
      marcar(campo, estado);
    }
    const total = campos.length;
    const base = `${String(bien)} de ${String(total)} correctas`;
    if (bien === total) {
      const siguiente = nivel < 3 ? `: pasa al nivel ${String(nivel + 1)}.` : '.';
      anunciar(resultado, `✓ ${base}. Perfecto${siguiente}`, 'bien');
    } else {
      const faltan = vacios > 0 ? ` (${String(vacios)} sin responder)` : '';
      anunciar(resultado, `✗ ${base}${faltan}. Revisa las marcadas con ✗.`, 'mal');
    }
  });

  // Al editar un campo, su marca y el resumen ya no valen. Enter revisa.
  for (const campo of campos) {
    campo.addEventListener('input', () => {
      marcar(campo, 'vacio');
      anunciar(resultado, '');
    });
    campo.addEventListener('keydown', (evento) => {
      if (evento.key !== 'Enter') return;
      evento.preventDefault();
      panel.querySelector<HTMLButtonElement>('[data-accion="revisar"]')?.click();
    });
  }

  panel.querySelector('[data-accion="mostrar"]')?.addEventListener('click', () => {
    for (const campo of campos) {
      campo.value = campo.getAttribute('data-respuesta') ?? '';
      marcar(campo, 'vacio');
    }
    anunciar(resultado, 'Respuestas a la vista. Bórralas e inténtalo de memoria.');
  });

  panel.querySelector('[data-accion="borrar"]')?.addEventListener('click', () => {
    for (const campo of campos) {
      campo.value = '';
      marcar(campo, 'vacio');
    }
    anunciar(resultado, '');
  });
}

/** Un elemento con su clase y su texto (siempre textContent: nunca HTML). */
function elemento(etiqueta: string, clase: string, texto = ''): HTMLElement {
  const el = document.createElement(etiqueta);
  if (clase !== '') el.className = clase;
  if (texto !== '') el.textContent = texto;
  return el;
}

/**
 * Código con color: los tokens del tokenizador propio como texto o como
 * <span> con una clase de la lista fija (CLASE_TOKEN). La sangría va como
 * espacios al principio, así la línea partida conserva su sangría colgante.
 */
function codigoConColor(texto: string, sangria: number): HTMLElement {
  // Un bloque (no un span): text-indent, del que depende la sangría colgante, no se aplica en línea.
  const linea = elemento('div', 'linea-partida');
  if (sangria > 0) linea.setAttribute('data-sangria', String(sangria));
  for (const token of tokenizar(' '.repeat(sangria) + texto)) {
    const clase = CLASE_TOKEN[token.tipo];
    linea.append(clase === undefined ? token.texto : elemento('span', clase, token.texto));
  }
  return linea;
}

/** «1 línea» / «2 líneas» y parecidos. */
const cuenta = (n: number, uno: string, varios: string): string =>
  `${String(n)} ${n === 1 ? uno : varios}`;

/** El resumen de la revisión: «✗ 12 de 49 líneas correctas · 3 con error, 2 faltan, 1 de más.» */
function resumenMemoria(r: ResultadoMemoria): string {
  const base = `${String(r.bien)} de ${String(r.total)} líneas correctas`;
  if (r.bien === r.total && r.deMas === 0) return `✓ ${base}. Muy bien: repítelo mañana.`;
  const partes = [
    r.conError > 0 ? `${String(r.conError)} con error` : '',
    r.faltan > 0 ? `${String(r.faltan)} ${r.faltan === 1 ? 'falta' : 'faltan'}` : '',
    r.deMas > 0 ? `${String(r.deMas)} de más` : '',
  ].filter((p) => p !== '');
  return `✗ ${base} · ${partes.join(', ')}. Revisa las marcadas con ✗.`;
}

let siguienteEsperada = 0;

/** Una fila de la revisión: número, ✓ o ✗, el texto para el lector de pantalla y el código. */
function filaRevision(
  fila: FilaRevision,
  esperadas: readonly EsperadaConSangria[],
  sangriaPrevia: number,
) {
  const li = elemento('li', 'huecos__fila');
  li.setAttribute('data-estado', fila.estado);
  const esperada = esperadas[fila.esperada];
  const sangria = esperada?.sangria ?? sangriaPrevia;
  const num = elemento('span', 'huecos__num', fila.estado === 'sobra' ? '+' : String(fila.numero));
  num.setAttribute('aria-hidden', 'true');
  const icono = elemento(
    'span',
    'huecos__icono',
    fila.estado === 'bien' ? '✓' : fila.estado === 'neutra' ? '' : '✗',
  );
  icono.setAttribute('aria-hidden', 'true');
  const cuerpo = elemento('div', 'huecos__cuerpo');
  const lector = {
    bien: `Línea ${String(fila.numero)}, correcta: `,
    mal: `Línea ${String(fila.numero)}, con error. Escribiste: `,
    falta: `Línea ${String(fila.numero)}, falta. `,
    sobra: 'Línea de más: ',
    neutra: `Línea ${String(fila.numero)}: `,
  }[fila.estado];
  cuerpo.append(elemento('span', 'visualmente-oculto', lector));
  if (fila.estado === 'falta') {
    cuerpo.append(elemento('span', 'huecos__faltante', 'línea faltante'));
  } else {
    cuerpo.append(codigoConColor(fila.escrita ?? esperada?.texto ?? '', sangria));
  }
  // En «mal» y «falta», la línea esperada se abre a pedido: la solución no aparece de golpe.
  if ((fila.estado === 'mal' || fila.estado === 'falta') && esperada !== undefined) {
    siguienteEsperada += 1;
    const id = `huecos-esperada-${String(siguienteEsperada)}`;
    const ver = elemento('button', 'huecos__ver', 'Ver la esperada');
    ver.setAttribute('type', 'button');
    ver.setAttribute('aria-expanded', 'false');
    ver.setAttribute('aria-controls', id);
    // Para el lector de pantalla, cada botón dice de qué línea es (empieza con el texto visible).
    const nombreVer = (texto: string): void => {
      ver.textContent = texto;
      ver.setAttribute('aria-label', `${texto} (línea ${String(fila.numero)})`);
    };
    nombreVer('Ver la esperada');
    const caja = elemento('div', 'huecos__esperada');
    caja.id = id;
    caja.hidden = true;
    caja.append(elemento('span', 'huecos__esperada-etiqueta', 'Esperada: '));
    caja.append(codigoConColor(esperada.texto, 0));
    ver.addEventListener('click', () => {
      caja.hidden = !caja.hidden;
      ver.setAttribute('aria-expanded', String(!caja.hidden));
      nombreVer(caja.hidden ? 'Ver la esperada' : 'Ocultar la esperada');
    });
    cuerpo.append(ver, caja);
  }
  li.append(num, icono, cuerpo);
  return { li, sangria };
}

function montarPanelMemoria(
  panel: HTMLElement,
  esperadas: readonly EsperadaConSangria[],
  codigo: Element,
): void {
  const area = panel.querySelector<HTMLTextAreaElement>('textarea[data-memoria]');
  const resultado = panel.querySelector<HTMLElement>('[data-resultado]');
  const revision = panel.querySelector<HTMLElement>('[data-revision]');
  const lista = panel.querySelector<HTMLElement>('[data-filas]');
  const plegar = panel.querySelector<HTMLInputElement>('input[data-plegar]');
  const selector = panel.querySelector<HTMLSelectElement>('select[data-que]');
  const nombre = panel.querySelector<HTMLElement>('[data-que-nombre]');
  const solucion = panel.querySelector<HTMLElement>('[data-solucion]');
  if (area === null || lista === null || revision === null) return;
  let ultimo: ResultadoMemoria | undefined;

  /**
   * El rango elegido en el selector: «Archivo completo» (o sin selector) es el
   * archivo entero (undefined); un valor que no se entiende es null (no se revisa).
   */
  const rangoElegido = (): RangoLineas | undefined | null => {
    const valor = selector?.value ?? '';
    return valor === '' ? undefined : leerRangoTramo(valor);
  };

  const limpiar = (): void => {
    ultimo = undefined;
    lista.replaceChildren();
    revision.hidden = true;
    anunciar(resultado, '');
  };

  /** Dibuja la revisión: entera o con los tramos sin errores plegados. */
  const dibujar = (): void => {
    if (ultimo === undefined) return;
    const filas = ultimo.filas;
    const sangrias: number[] = [];
    const items = filas.map((f, i) => {
      const { li, sangria } = filaRevision(f, esperadas, sangrias[i - 1] ?? 0);
      sangrias.push(sangria);
      return li;
    });
    const elementos =
      plegar?.checked === false
        ? filas.map((_, indice) => ({ tipo: 'fila' as const, indice }))
        : plegarFilas(filas);
    lista.replaceChildren();
    for (const e of elementos) {
      if (e.tipo === 'fila') {
        const li = items[e.indice];
        if (li !== undefined) lista.append(li);
        continue;
      }
      const ocultas = items.slice(e.desde, e.hasta + 1);
      // «sin errores» y no «correctas»: el tramo incluye llaves y comentarios, que no cuentan.
      const cantidad = cuenta(ocultas.length, 'línea sin errores', 'líneas sin errores');
      const pliegue = elemento('li', 'huecos__pliegue');
      const boton = elemento('button', 'huecos__pliegue-boton', `⋯ ${cantidad} — mostrar`);
      boton.setAttribute('type', 'button');
      boton.setAttribute('aria-expanded', 'false');
      boton.addEventListener('click', () => {
        const abrir = boton.getAttribute('aria-expanded') !== 'true';
        boton.setAttribute('aria-expanded', String(abrir));
        boton.textContent = abrir ? `⋯ Ocultar ${cantidad}` : `⋯ ${cantidad} — mostrar`;
        if (abrir) pliegue.after(...ocultas);
        else for (const li of ocultas) li.remove();
      });
      pliegue.append(boton);
      lista.append(pliegue);
    }
    revision.hidden = false;
  };

  panel.querySelector('[data-accion="revisar-memoria"]')?.addEventListener('click', () => {
    const rango = rangoElegido();
    if (rango === null) {
      // No pasa con el HTML del build; si pasara, mejor decirlo que revisar otra cosa.
      limpiar();
      anunciar(resultado, '✗ No se entiende la parte elegida: vuelve a elegirla.', 'mal');
      return;
    }
    const r = revisarMemoria(area.value, esperadas, rango);
    if (r.error !== undefined) {
      limpiar();
      anunciar(resultado, `✗ ${r.error}`, 'mal');
      return;
    }
    ultimo = r;
    dibujar();
    anunciar(resultado, resumenMemoria(r), r.bien === r.total && r.deMas === 0 ? 'bien' : 'mal');
  });

  plegar?.addEventListener('change', dibujar);

  // Al editar el texto, la corrección anterior (o el aviso de error) ya no vale.
  area.addEventListener('input', () => {
    if (ultimo !== undefined || (resultado?.textContent ?? '') !== '') limpiar();
  });

  // Cambiar «Colapsar» vuelve a dibujar la revisión: los pliegues y las esperadas
  // abiertas se cierran (el foco sigue en la casilla).

  // Otra función: la revisión anterior era de otra cosa y se quita; lo escrito se queda.
  selector?.addEventListener('change', () => {
    limpiar();
    if (nombre !== null && selector.selectedIndex >= 0) {
      const opcion = selector.options[selector.selectedIndex];
      const archivo = nombre.getAttribute('data-archivo') ?? '';
      const funcion = opcion?.getAttribute('data-nombre');
      nombre.textContent =
        funcion === null || funcion === undefined ? archivo : `${archivo}: ${funcion}`;
    }
  });

  panel.querySelector('[data-accion="solucion"]')?.addEventListener('click', (e) => {
    if (solucion === null) return;
    // La solución es el mismo código de las respuestas: se clona la primera vez.
    if (solucion.firstChild === null) solucion.append(codigo.cloneNode(true));
    solucion.hidden = !solucion.hidden;
    const boton = e.currentTarget;
    if (boton instanceof HTMLElement) {
      boton.textContent = solucion.hidden ? 'Ver la solución' : 'Ocultar la solución';
    }
  });
}

/** Monta el quiz: «Comprobar» marca la opción elegida y abre la explicación. */
export function montarQuiz(raiz: HTMLElement): void {
  if (raiz.hasAttribute('data-montado')) return;
  const preguntas = [...raiz.querySelectorAll<HTMLElement>('[data-pregunta]')];
  const botonDe = (p: HTMLElement): HTMLElement | null =>
    p.querySelector<HTMLElement>('[data-quiz-vivo] [data-accion="comprobar"]');
  // El build ya pinta «Comprobar» (inactivo hasta montar). Si a una pregunta le
  // faltara, el quiz entero vuelve a su versión sin JS antes de conectar nada,
  // en vez de dejar un botón muerto a la vista.
  if (preguntas.length === 0 || preguntas.some((p) => botonDe(p) === null)) {
    console.error('Quiz: falta «Comprobar» en una pregunta; queda la versión sin JS.');
    raiz.dataset['sinIsla'] = '';
    return;
  }
  raiz.setAttribute('data-montado', '');
  for (const pregunta of preguntas) {
    const resultado = pregunta.querySelector<HTMLElement>('[data-resultado]');
    const respuesta = pregunta.querySelector<HTMLDetailsElement>('[data-quiz-respuesta]');
    const correcta = pregunta.getAttribute('data-correcta');
    const opciones = [...pregunta.querySelectorAll<HTMLElement>('[data-opcion]')];
    const comprobar = botonDe(pregunta);
    if (comprobar === null) continue;
    // Solo se conecta: ya está a la vista.
    comprobar.removeAttribute('aria-disabled');
    // Al cambiar de opción, la marca anterior ya no vale.
    pregunta.addEventListener('change', () => {
      for (const o of opciones) o.removeAttribute('data-estado');
      anunciar(resultado, '');
    });
    comprobar.addEventListener('click', () => {
      const elegida = pregunta.querySelector<HTMLInputElement>('input[type="radio"]:checked');
      for (const o of opciones) o.removeAttribute('data-estado');
      if (elegida === null) {
        anunciar(resultado, 'Elige una opción primero.');
        return;
      }
      const acierta = elegida.value === correcta;
      elegida.closest('[data-opcion]')?.setAttribute('data-estado', acierta ? 'bien' : 'mal');
      const textoCorrecta =
        opciones.find((o) => o.getAttribute('data-opcion') === correcta)?.textContent.trim() ?? '';
      if (acierta) anunciar(resultado, '✓ Correcto.', 'bien');
      else anunciar(resultado, `✗ No. La correcta es «${textoCorrecta}».`, 'mal');
      if (respuesta !== null) respuesta.open = true;
    });
  }
}

/**
 * Monta una traza: un campo y «Comprobar» por pregunta, y el modo «Lápiz / Sin
 * pista» (activo al empezar): con él, la pista solo se destapa al comprobar; sin
 * él, cada pregunta ofrece «Ver pista» antes de responder. No se guarda.
 */
export function montarTraza(raiz: HTMLElement): void {
  if (raiz.hasAttribute('data-montado')) return;
  raiz.setAttribute('data-montado', '');
  const lapiz = raiz.querySelector<HTMLButtonElement>('[data-lapiz]');
  const preguntas = [...raiz.querySelectorAll<HTMLElement>('[data-pregunta]')];
  const botonesPista: HTMLElement[] = [];

  for (const pregunta of preguntas) {
    const campo = pregunta.querySelector<HTMLInputElement>('input');
    const resultado = pregunta.querySelector<HTMLElement>('[data-resultado]');
    const pista = pregunta.querySelector<HTMLElement>('[data-pista]');
    const respuesta = pregunta.querySelector<HTMLElement>('[data-traza-respuesta]');
    const verPista = pregunta.querySelector<HTMLElement>('[data-accion="pista"]');
    const esperada = pregunta.getAttribute('data-esperada') ?? '';
    const cadena = pregunta.getAttribute('data-cadena') === 'si';
    const expresion = pregunta.getAttribute('data-expresion') === 'si';
    const errores: Record<string, string> = {};
    for (const li of pregunta.querySelectorAll<HTMLElement>('[data-errores] li')) {
      errores[li.getAttribute('data-fichas') ?? ''] = li.textContent;
    }
    if (campo === null) continue;
    if (verPista !== null) botonesPista.push(verPista);
    // La pista se escribe al destaparla: así la región viva la anuncia.
    const destaparPista = () => {
      if (pista?.textContent !== '') return;
      pista.textContent = `Pista: ${pista.getAttribute('data-texto') ?? ''}`;
    };
    // Con JS, la respuesta completa se ofrece después del primer intento.
    if (respuesta !== null) respuesta.hidden = true;

    pregunta.querySelector('[data-accion="comprobar"]')?.addEventListener('click', () => {
      const r = revisarTraza(campo.value, esperada, cadena, errores, expresion);
      if (r.estado === 'vacio') {
        campo.removeAttribute('aria-invalid');
        anunciar(resultado, 'Escribe tu respuesta primero (en papel y aquí).');
        return;
      }
      campo.setAttribute('aria-invalid', r.estado === 'mal' ? 'true' : 'false');
      if (r.ilegible === true) {
        // Un problema de formato no es un intento: no destapa la pista ni la respuesta.
        anunciar(resultado, `✗ ${FORMATO_EXPRESION}`, 'mal');
        return;
      }
      if (r.estado === 'bien') anunciar(resultado, '✓ Correcto.', 'bien');
      else if (r.significa !== undefined) {
        // El error típico va en el mismo anuncio: qué pasó y cómo se corrige.
        anunciar(resultado, `✗ No es eso. Error típico: ${r.significa}`, 'mal');
      } else anunciar(resultado, '✗ No es eso. Revisa tu dibujo con la pista.', 'mal');
      destaparPista();
      if (respuesta !== null) respuesta.hidden = false;
    });

    verPista?.addEventListener('click', destaparPista);

    // Al editar, la corrección anterior ya no vale. Enter comprueba.
    campo.addEventListener('input', () => {
      campo.removeAttribute('aria-invalid');
      anunciar(resultado, '');
    });
    campo.addEventListener('keydown', (evento) => {
      if (evento.key !== 'Enter') return;
      evento.preventDefault();
      pregunta.querySelector<HTMLButtonElement>('[data-accion="comprobar"]')?.click();
    });
  }

  const aplicarLapiz = (activo: boolean) => {
    lapiz?.setAttribute('aria-pressed', String(activo));
    for (const b of botonesPista) b.hidden = activo;
  };
  lapiz?.addEventListener('click', () => {
    aplicarLapiz(lapiz.getAttribute('aria-pressed') !== 'true');
  });
  aplicarLapiz(true);

  for (const vivo of raiz.querySelectorAll<HTMLElement>('[data-traza-vivo]')) vivo.hidden = false;
}

/** Lo que el HTML estático guarda de un bloque de huecos. */
interface HuecosLeidos {
  /** Las líneas del código, con cada hueco en un `[data-hueco]`. */
  readonly lineas: readonly Element[];
  readonly huecos: readonly HuecoLeido[];
  readonly esperadas: readonly EsperadaConSangria[];
  /** El código completo de «Ver las respuestas». */
  readonly codigo: Element;
}

/**
 * Lee la versión estática. Lanza si algo no cuadra: el cargador lo avisa en la
 * consola y el bloque se queda con esa versión, sin montar nada a medias.
 */
function leerEstatico(estatico: HTMLElement): HuecosLeidos {
  const lineas = [...(estatico.querySelector('[data-huecos-codigo]')?.children ?? [])];
  const huecos = lineas.flatMap((linea, i) =>
    [...linea.querySelectorAll('[data-hueco]')].map((el): HuecoLeido => {
      const nivel = el.getAttribute('data-hueco');
      const aceptadas = el.getAttribute('data-aceptadas') ?? '';
      const respuesta = el.getAttribute('data-respuesta') ?? '';
      if ((nivel !== '1' && nivel !== '2') || aceptadas === '' || respuesta === '') {
        throw new Error(`Huecos: datos incompletos en la línea ${String(i + 1)}.`);
      }
      return { nivel: nivel === '1' ? 1 : 2, linea: i + 1, aceptadas, respuesta };
    }),
  );
  const codigo = estatico.querySelector('[data-huecos-respuestas] .codigo');
  const vista = (nombre: string): string | undefined =>
    codigo?.querySelector(`[data-vista="${nombre}"]`)?.textContent;
  const punteros = vista('punteros') ?? vista('unica');
  if (codigo === null || punteros === undefined || huecos.length === 0) {
    throw new Error('Huecos: falta el código con huecos o sus respuestas.');
  }
  const esperadas = esperadasDeVistas(punteros, vista('corchetes') ?? punteros);
  if (esperadas.length !== lineas.length) {
    throw new Error('Huecos: las respuestas no tienen las mismas líneas que el código.');
  }
  return { lineas, huecos, esperadas, codigo };
}

/** El campo de un hueco, con su etiqueta para el lector de pantalla y el sitio de su marca. */
function campoDeHueco(c: CampoHueco): HTMLElement[] {
  const etiqueta = elemento('label', 'visualmente-oculto', c.etiqueta);
  etiqueta.setAttribute('for', c.id);
  const campo = elemento('input', 'huecos__campo');
  const atributos = {
    id: c.id,
    type: 'text',
    size: String(c.tamano),
    maxlength: String(TOPES_PRACTICA.hueco.caracteres),
    autocomplete: 'off',
    autocapitalize: 'off',
    spellcheck: 'false',
    'data-aceptadas': c.aceptadas,
    'data-respuesta': c.respuesta,
  };
  for (const [nombre, valor] of Object.entries(atributos)) campo.setAttribute(nombre, valor);
  const marca = elemento('span', 'huecos__marca');
  marca.setAttribute('aria-hidden', 'true');
  marca.setAttribute('data-marca', '');
  return [etiqueta, campo, marca];
}

/**
 * Las líneas de un nivel: las estáticas clonadas, con un campo en cada hueco del
 * nivel; los que todavía no lo son quedan como código.
 */
function lineasDeNivel(leido: HuecosLeidos, nivel: 1 | 2, prefijo: string): HTMLElement[] {
  const campos = camposDeNivel(leido.huecos, nivel, prefijo);
  let k = 0;
  return leido.lineas.map((estatica) => {
    const linea = elemento('div', 'huecos__linea linea-partida');
    const sangria = estatica.getAttribute('data-sangria');
    if (sangria !== null) linea.setAttribute('data-sangria', sangria);
    linea.append(...estatica.cloneNode(true).childNodes);
    for (const hueco of linea.querySelectorAll('[data-hueco]')) {
      const campo = campos[k];
      k += 1;
      hueco.replaceWith(...(campo === undefined ? hueco.childNodes : campoDeHueco(campo)));
    }
    linea.normalize();
    return linea;
  });
}

/** Monta un bloque de huecos (lo llama el cargador del componente al verlo). */
export function montarHuecos(raiz: HTMLElement): void {
  if (raiz.hasAttribute('data-montado')) return;
  const vivo = raiz.querySelector<HTMLElement>('[data-huecos-vivo]');
  const estatico = raiz.querySelector<HTMLElement>('[data-huecos-estatico]');
  if (vivo === null || estatico === null) return;
  const leido = leerEstatico(estatico);
  const prefijo = raiz.getAttribute('data-huecos') ?? '';
  const paneles = [...raiz.querySelectorAll<HTMLElement>('[data-huecos-panel]')];
  const botones = [...raiz.querySelectorAll<HTMLButtonElement>('[data-nivel]')];
  const armados = new Set<string>();

  const armar = (nivel: string): void => {
    const panel = paneles.find((p) => p.getAttribute('data-huecos-panel') === nivel);
    if (panel === undefined || armados.has(nivel)) return;
    if (nivel === '3') montarPanelMemoria(panel, leido.esperadas, leido.codigo);
    else {
      const n = nivel === '1' ? 1 : 2;
      panel.querySelector('[data-huecos-lineas]')?.append(...lineasDeNivel(leido, n, prefijo));
      montarPanelHuecos(panel, n);
    }
    armados.add(nivel);
  };
  for (const boton of botones) {
    boton.addEventListener('click', () => {
      const nivel = boton.getAttribute('data-nivel') ?? '1';
      // Su código se arma la primera vez que se elige; si fallara, queda el nivel de antes.
      armar(nivel);
      for (const b of botones) b.setAttribute('aria-pressed', String(b === boton));
      for (const panel of paneles) panel.hidden = panel.getAttribute('data-huecos-panel') !== nivel;
    });
  }

  // El nivel 1 ya viene elegido en el HTML. La estática se oculta al final, con todo listo.
  armar('1');
  raiz.setAttribute('data-montado', '');
  vivo.hidden = false;
  estatico.hidden = true;
}
