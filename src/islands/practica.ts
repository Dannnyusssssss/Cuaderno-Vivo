// Práctica de la unidad (DOMAIN.md §9): monta sobre el HTML del build y solo
// mejora lo que ya se lee sin JavaScript.
//
// - Huecos (src/components/Huecos.astro): selector de nivel, revisar, mostrar
//   respuestas y borrar; nivel 3, el código de memoria revisado línea por línea.
// - Quiz (src/components/Quiz.astro): «Comprobar» marca ✓ o ✗ con texto y abre
//   la explicación.
// - Traza (src/components/Traza.astro): un campo y «Comprobar» por pregunta, el
//   error típico explicado y el modo «Lápiz / Sin pista».
//
// Lo que escribe el lector se corrige con src/lib/practica.ts (topes y recorrido
// lineal, sin regex) contra respuestas que el build ya dejó normalizadas. Solo
// textContent y atributos: nada de HTML armado con datos. No se guarda nada.

import { revisarHueco, revisarMemoria, revisarTraza, type LineaEsperada } from '../lib/practica.ts';

/** Formas aceptadas guardadas por el build en un atributo (separadas por un espacio). */
function aceptadasDe(el: Element): string[] {
  return (el.getAttribute('data-aceptadas') ?? '').split(' ').filter((f) => f !== '');
}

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
      const estado = revisarHueco(campo.value, aceptadasDe(campo));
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

function montarPanelMemoria(panel: HTMLElement): void {
  const area = panel.querySelector<HTMLTextAreaElement>('textarea[data-memoria]');
  const resultado = panel.querySelector<HTMLElement>('[data-resultado]');
  const lista = panel.querySelector<HTMLElement>('[data-lineas]');
  const solucion = panel.querySelector<HTMLElement>('[data-solucion]');
  const esperadas: LineaEsperada[] = [
    ...panel.querySelectorAll<HTMLElement>('[data-esperadas] li'),
  ].map((li) => ({ texto: li.textContent, aceptadas: aceptadasDe(li) }));
  if (area === null || lista === null) return;

  panel.querySelector('[data-accion="revisar-memoria"]')?.addEventListener('click', () => {
    const r = revisarMemoria(area.value, esperadas);
    lista.replaceChildren();
    if (r.error !== undefined) {
      anunciar(resultado, `✗ ${r.error}`, 'mal');
      return;
    }
    for (const linea of r.lineas) {
      const li = document.createElement('li');
      li.setAttribute('data-estado', linea.estado);
      const marca = linea.estado === 'bien' ? '✓ ' : linea.estado === 'mal' ? '✗ ' : '  ';
      li.textContent = `${marca}${linea.texto}`;
      lista.append(li);
    }
    const base = `${String(r.bien)} de ${String(r.total)} líneas`;
    if (r.bien === r.total) anunciar(resultado, `✓ ${base}. Muy bien: repítelo mañana.`, 'bien');
    else anunciar(resultado, `✗ ${base}. Revisa las marcadas con ✗ y vuelve a intentarlo.`, 'mal');
  });

  // Al editar el texto, la corrección anterior ya no vale.
  area.addEventListener('input', () => {
    if (lista.childElementCount === 0) return;
    lista.replaceChildren();
    anunciar(resultado, '');
  });

  panel.querySelector('[data-accion="solucion"]')?.addEventListener('click', (e) => {
    if (solucion === null) return;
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
      const r = revisarTraza(campo.value, esperada, cadena, errores);
      if (r.estado === 'vacio') {
        campo.removeAttribute('aria-invalid');
        anunciar(resultado, 'Escribe tu respuesta primero (en papel y aquí).');
        return;
      }
      campo.setAttribute('aria-invalid', r.estado === 'mal' ? 'true' : 'false');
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

/** Monta un bloque de huecos (lo llama el cargador del componente al verlo). */
export function montarHuecos(raiz: HTMLElement): void {
  if (raiz.hasAttribute('data-montado')) return;
  const vivo = raiz.querySelector<HTMLElement>('[data-huecos-vivo]');
  const estatico = raiz.querySelector<HTMLElement>('[data-huecos-estatico]');
  if (vivo === null) return;
  raiz.setAttribute('data-montado', '');

  const paneles = [...raiz.querySelectorAll<HTMLElement>('[data-huecos-panel]')];
  for (const panel of paneles) {
    const nivel = Number(panel.getAttribute('data-huecos-panel'));
    if (nivel === 3) montarPanelMemoria(panel);
    else montarPanelHuecos(panel, nivel);
  }
  const botones = [...raiz.querySelectorAll<HTMLButtonElement>('[data-nivel]')];
  for (const boton of botones) {
    boton.addEventListener('click', () => {
      const nivel = boton.getAttribute('data-nivel');
      for (const b of botones) b.setAttribute('aria-pressed', String(b === boton));
      for (const panel of paneles) panel.hidden = panel.getAttribute('data-huecos-panel') !== nivel;
    });
  }

  vivo.hidden = false;
  if (estatico !== null) estatico.hidden = true;
}
