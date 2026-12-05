// Índice de subtemas de la página de unidad (DESIGN.md §4.4): marca el subtema
// actual (aria-current="location" y ●), los vistos en esta visita (✓ y
// «(visto)» para lectores de pantalla) y el avance «Vas por 0.4 · 3 de 7 vistos
// en esta visita» con su barra. Un subtema cuenta como visto tras unos segundos
// seguidos siendo el actual (saltar por encima no lo cuenta). No guarda nada.
// Solo escribe texto y atributos; la barra, con una propiedad CSS.

import {
  LINEA_ACTUAL,
  SEGUNDOS_PARA_VISTO,
  fraccion,
  subtemaActual,
  textoCuenta,
  textoDonde,
} from '../lib/avance-indice.ts';

interface Subtema {
  readonly enlace: HTMLAnchorElement;
  readonly item: HTMLLIElement;
  readonly titulo: HTMLElement;
  readonly numero: string;
}

const nav = document.querySelector<HTMLElement>('.unidad__subtemas');
if (nav !== null && nav.dataset['indiceMontado'] === undefined) {
  nav.dataset['indiceMontado'] = '';
  montar(nav);
}

/** Id del destino de un ancla; un % mal escrito no rompe el índice (se busca tal cual). */
function idDelAncla(hash: string): string {
  try {
    return decodeURIComponent(hash.slice(1));
  } catch {
    return hash.slice(1);
  }
}

function montar(nav: HTMLElement): void {
  const subtemas: Subtema[] = [];
  for (const enlace of nav.querySelectorAll<HTMLAnchorElement>('ol a[href^="#"]')) {
    const item = enlace.closest('li');
    const titulo = document.getElementById(idDelAncla(enlace.hash));
    const numero = enlace.querySelector('.unidad__dato')?.textContent.trim() ?? '';
    if (item !== null && titulo !== null && numero !== '') {
      subtemas.push({ enlace, item, titulo, numero });
    }
  }
  const donde = nav.querySelector<HTMLElement>('[data-progreso-donde]');
  const cuenta = nav.querySelector<HTMLElement>('[data-progreso-cuenta]');
  const barra = nav.querySelector<HTMLElement>('[data-progreso-barra]');
  if (subtemas.length === 0 || donde === null || cuenta === null || barra === null) return;

  const numeros = subtemas.map((s) => s.numero);
  const vistos = new Set<number>();
  let actual = -2; // distinto de todo valor real: el primer cálculo pinta
  let temporizador: number | undefined;
  let pendiente = false;

  const pintar = (): void => {
    subtemas.forEach((s, i) => {
      if (i === actual) s.enlace.setAttribute('aria-current', 'location');
      else s.enlace.removeAttribute('aria-current');
      if (vistos.has(i) && !s.item.hasAttribute('data-visto')) {
        s.item.setAttribute('data-visto', '');
        const nota = document.createElement('span');
        nota.className = 'visualmente-oculto';
        nota.textContent = ' (visto)';
        s.enlace.append(nota);
      }
    });
    donde.textContent = textoDonde(numeros, actual);
    cuenta.textContent = textoCuenta(vistos.size, subtemas.length);
    barra.style.setProperty('--progreso', String(fraccion(vistos.size, subtemas.length)));
  };

  const calcular = (): void => {
    pendiente = false;
    // Un título oculto por el modo de lectura no tiene cajas: no cuenta.
    const tops = subtemas.map((s) =>
      s.titulo.getClientRects().length === 0 ? null : s.titulo.getBoundingClientRect().top,
    );
    const nuevo = subtemaActual(tops, window.innerHeight * LINEA_ACTUAL);
    if (nuevo === actual) return;
    actual = nuevo;
    window.clearTimeout(temporizador);
    // Con la pestaña oculta nadie lee: no corre el tiempo para «visto».
    if (nuevo >= 0 && !vistos.has(nuevo) && document.visibilityState === 'visible') {
      temporizador = window.setTimeout(() => {
        if (actual === nuevo) {
          vistos.add(nuevo);
          pintar();
        }
      }, SEGUNDOS_PARA_VISTO * 1000);
    }
    pintar();
  };

  const programar = (): void => {
    if (pendiente) return;
    pendiente = true;
    window.requestAnimationFrame(calcular);
  };

  window.addEventListener('scroll', programar, { passive: true });
  window.addEventListener('resize', programar, { passive: true });
  // Al ocultar la pestaña se para el tiempo; al volver, el subtema actual empieza de cero.
  document.addEventListener('visibilitychange', () => {
    window.clearTimeout(temporizador);
    actual = -2;
    programar();
  });
  // Al cambiar de modo de lectura, los títulos aparecen u ocultan: se recalcula.
  new MutationObserver(programar).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-modo'],
  });
  programar();
}
