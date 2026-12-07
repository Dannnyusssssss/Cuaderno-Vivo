// Isla de la pila de expresiones (src/components/PilaExpresiones.astro): pestañas
// (Convertir, Evaluar postfija, Paréntesis), «Convertir a: postfija | prefija»,
// paso a paso, reproducir, ejemplos y «Tu expresión». Lo escrito pasa por el
// borde de src/lib/validation.ts y el motor src/engines/expresiones.ts; nunca se
// guarda, no va a la URL y se pinta solo con textContent.

import { AYUDA_EXPRESION, ok } from '../lib/validation.ts';
import {
  COLUMNA,
  EJEMPLOS,
  MODO_DE_TAREA,
  PESTANAS,
  ROTULO_TABLA,
  cuentaDePaso,
  estadoDeFila,
  mensajeDePaso,
  recorrerExpresion,
  recorridoDeEjemplo,
  resultadoDePaso,
  tareaDe,
  textoDeCelda,
  type Pestana,
  type Recorrido,
} from '../engines/expresiones.ts';
import { prepararControles } from './controles-recursion.ts';

function el<K extends keyof HTMLElementTagNameMap>(
  etiqueta: K,
  clase?: string,
  texto?: string,
): HTMLElementTagNameMap[K] {
  const nodo = document.createElement(etiqueta);
  if (clase !== undefined) nodo.className = clase;
  if (texto !== undefined) nodo.textContent = texto;
  return nodo;
}

const esPestana = (x: string | undefined): x is Pestana =>
  x !== undefined && (PESTANAS as readonly string[]).includes(x);

export function montarPilaExpresiones(raiz: HTMLElement): void {
  const vivo = raiz.querySelector<HTMLElement>('[data-pexp-cara="vivo"]');
  const q = (selector: string): HTMLElement | null =>
    vivo?.querySelector<HTMLElement>(selector) ?? null;
  const cuenta = q('[data-rec-cuenta]');
  const mensaje = q('[data-rec-mensaje]');
  const filasTabla = q('[data-pexp-filas]');
  const rotulo = q('[data-pexp-rotulo]');
  const columna = q('[data-pexp-columna]');
  const celdas = q('[data-pexp-celdas]');
  const resultado = q('[data-pexp-resultado]');
  const destino = q('[data-pexp-destino]');
  const ayuda = q('[data-pexp-ayuda]');
  const entrada = vivo?.querySelector<HTMLInputElement>('[data-rec-entrada]') ?? null;
  const errorDatos = q('[data-rec-error]');
  const botonesPestana = [...(vivo?.querySelectorAll<HTMLElement>('[data-pexp-pestana]') ?? [])];
  const botonesDestino = [...(vivo?.querySelectorAll<HTMLElement>('[data-pexp-prefija]') ?? [])];
  const gruposEjemplos = [...(vivo?.querySelectorAll<HTMLElement>('[data-pexp-ejemplos]') ?? [])];
  const inicial = raiz.dataset['pestana'];
  if (
    vivo === null ||
    cuenta === null ||
    mensaje === null ||
    filasTabla === null ||
    rotulo === null ||
    columna === null ||
    celdas === null ||
    resultado === null ||
    destino === null ||
    ayuda === null ||
    entrada === null ||
    errorDatos === null ||
    botonesPestana.length !== PESTANAS.length ||
    botonesDestino.length !== 2 ||
    gruposEjemplos.length !== PESTANAS.length ||
    !esPestana(inicial)
  ) {
    console.error('Pila de expresiones: falta una pieza del build; queda la versión estática.');
    raiz.dataset['sinIsla'] = '';
    return;
  }

  let pestana: Pestana = inicial;
  let prefija = false;
  const tarea = () => tareaDe(pestana, prefija);
  let texto = EJEMPLOS[pestana][0]?.expresion ?? '';
  let recorrido: Recorrido = recorridoDeEjemplo(texto, tarea());

  const pintarFilas = (paso: number) => {
    filasTabla.replaceChildren(
      ...recorrido.filas.map((f, i) => {
        const tr = el('tr');
        const estado = estadoDeFila(recorrido, i, paso);
        tr.dataset['estado'] = estado;
        if (estado === 'actual' || (estado === 'error' && i === paso - 1))
          tr.setAttribute('aria-current', 'step');
        // Las que faltan, con su texto oculto: la tabla no cambia de alto al avanzar.
        const celda = (t: string) => {
          const td = el('td');
          if (estado === 'falta') td.append(el('span', 'pexp__falta', textoDeCelda(t)));
          else td.textContent = textoDeCelda(t);
          return td;
        };
        tr.append(
          el('td', undefined, String(i + 1)),
          celda(f.simbolo),
          celda(f.pila.join(' ')),
          celda(f.columna),
        );
        return tr;
      }),
    );
  };

  const pintarPila = (paso: number) => {
    const pila = recorrido.filas[paso - 1]?.pila ?? [];
    // De la cima (arriba) al fondo.
    celdas.replaceChildren(
      ...[...pila].reverse().map((s, i) => {
        const li = el('li', 'pexp__celda');
        li.append(el('span', 'pexp__simbolo', s));
        if (i === 0) {
          li.dataset['cima'] = '';
          li.append(el('span', 'pexp__cima', '← cima'));
        }
        return li;
      }),
    );
  };

  const pintarResultado = (paso: number) => {
    const r = resultadoDePaso(recorrido, paso);
    resultado.dataset['estado'] = r.estado;
    const valor = el('span', undefined, r.texto);
    resultado.replaceChildren(...(r.etiqueta === '' ? [valor] : [`${r.etiqueta} `, valor]));
  };

  const controles = prepararControles(raiz, vivo, {
    total: () => recorrido.filas.length,
    pintar: (paso) => {
      cuenta.textContent = cuentaDePaso(recorrido, paso);
      mensaje.textContent = mensajeDePaso(recorrido, paso);
      pintarFilas(paso);
      pintarPila(paso);
      pintarResultado(paso);
    },
    datos: {
      validar: (escrito) => {
        const r = recorrerExpresion(escrito, tarea());
        return r.ok ? ok({ recorrido: r.valor, texto: escrito.trim() }) : r;
      },
      usar: (nuevo) => {
        recorrido = nuevo.recorrido;
        texto = nuevo.texto;
      },
      // Lo escrito se queda como está (sin espacios sobrantes a los lados).
      mostrar: (nuevo) => nuevo.texto,
    },
  });
  if (controles === undefined) {
    raiz.dataset['sinIsla'] = '';
    return;
  }

  /** Cambia de tarea o de expresión (ya válida) y vuelve al paso 0. */
  const usarTexto = (nuevo: string) => {
    controles.parar();
    const r = recorrerExpresion(nuevo, tarea());
    if (!r.ok) {
      // Solo pasa si se cambia de tarea con una expresión escrita que la otra no admite.
      errorDatos.textContent = `✗ ${r.error}`;
      entrada.setAttribute('aria-invalid', 'true');
      return;
    }
    texto = nuevo;
    recorrido = r.valor;
    entrada.value = nuevo;
    errorDatos.textContent = '';
    entrada.removeAttribute('aria-invalid');
    controles.irA(0);
  };

  const pintarCabecera = () => {
    for (const b of botonesPestana)
      b.setAttribute('aria-pressed', String(b.dataset['pexpPestana'] === pestana));
    for (const b of botonesDestino)
      b.setAttribute('aria-pressed', String((b.dataset['pexpPrefija'] === 'true') === prefija));
    destino.hidden = pestana !== 'convertir';
    for (const g of gruposEjemplos) g.hidden = g.dataset['pexpEjemplos'] !== pestana;
    ayuda.textContent = AYUDA_EXPRESION[MODO_DE_TAREA[tarea()]];
    rotulo.textContent = ROTULO_TABLA[tarea()];
    columna.textContent = COLUMNA[tarea()];
  };

  for (const b of botonesPestana) {
    b.addEventListener('click', () => {
      const p = b.dataset['pexpPestana'];
      if (!esPestana(p) || p === pestana) return;
      pestana = p;
      prefija = false;
      pintarCabecera();
      usarTexto(EJEMPLOS[p][0]?.expresion ?? '');
    });
  }
  for (const b of botonesDestino) {
    b.addEventListener('click', () => {
      const nueva = b.dataset['pexpPrefija'] === 'true';
      if (nueva === prefija) return;
      prefija = nueva;
      pintarCabecera();
      // La misma infija: válida para las dos.
      usarTexto(texto);
    });
  }
  for (const g of gruposEjemplos) {
    for (const b of g.querySelectorAll<HTMLElement>('[data-pexp-ejemplo]')) {
      b.addEventListener('click', () => {
        const p = g.dataset['pexpEjemplos'];
        const k = Number(b.dataset['pexpEjemplo']);
        const e = esPestana(p) && Number.isSafeInteger(k) ? EJEMPLOS[p][k] : undefined;
        if (e !== undefined) usarTexto(e.expresion);
      });
    }
  }

  pintarCabecera();
  raiz.dataset['montado'] = '';
}
