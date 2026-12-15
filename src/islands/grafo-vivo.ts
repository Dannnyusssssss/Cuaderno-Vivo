// Isla de los bloques de grafos de la 2.5 (src/components/GrafoVivo.astro):
// paso a paso, reproducir, ejemplos y el editor «Tu grafo». Cada cambio del
// editor pasa por src/lib/editor-grafo.ts (borde de validación de C1) y «Usar
// este grafo», además, por la comprobación del motor; nada se guarda. La escena
// de cada paso la arma src/lib/vista-grafo.ts como datos y se pinta con
// crearHtml (createElement, setAttribute y textContent: nunca HTML con texto).
// La línea del .cpp (desde D0) se copia del <template> que dejó el build.

import {
  agregarArista,
  agregarVertice,
  cambiarDirigido,
  contador,
  editorDesdeEjemplo,
  elegirEjemplo,
  fichaArista,
  nombreAristaEditor,
  quitarArista,
  quitarVertice,
  usarGrafo,
  type Cambio,
  type EstadoEditor,
  type GrafoElegido,
} from '../lib/editor-grafo.ts';
import { nombresConLinea } from '../lib/lineas-grafos.ts';
import type { Resultado } from '../lib/validation.ts';
import {
  CON_ORIGEN,
  EJEMPLOS_GRAFO,
  TIPOS_GRAFO,
  correrEjemplo,
  correrGrafo,
  posicionesDe,
  type CorridaGrafo,
  type Posiciones,
  type TipoGrafo,
} from '../lib/vista-grafo.ts';
import { textoCuenta } from '../lib/vista-ordenacion.ts';
import { elemento, fallar, leerPlantillas, pintarCodigo } from './comun-ordenacion.ts';
import { prepararControles } from './controles-recursion.ts';
import { crearHtml } from './html.ts';

/** El id del bloque que dejó el build (lo usan los ids de la escena). */
const ID_SEGURO = /^[a-z0-9-]{1,120}$/;

type Fila = 'dirigido' | 'vertice' | 'arista';

export function montarGrafoVivo(raiz: HTMLElement): void {
  const valor = raiz.dataset['tipoGrafo'];
  const id = raiz.dataset['grafoId'] ?? '';
  if (!(TIPOS_GRAFO as readonly (string | undefined)[]).includes(valor) || !ID_SEGURO.test(id)) {
    fallar(raiz, 'Grafo');
    return;
  }
  const tipo = valor as TipoGrafo;
  const idBase = `${id}-vivo`;
  const vivo = raiz.querySelector<HTMLElement>('[data-orden-cara="vivo"]');

  const cuenta = vivo?.querySelector<HTMLElement>('[data-rec-cuenta]') ?? null;
  const mensaje = vivo?.querySelector<HTMLElement>('[data-rec-mensaje]') ?? null;
  const variables = vivo?.querySelector<HTMLElement>('[data-orden-variables]') ?? null;
  const contenedor = vivo?.querySelector<HTMLElement>('[data-grafo-escena]') ?? null;
  const form = vivo?.querySelector<HTMLFormElement>('form[data-rec-datos]') ?? null;
  const dirigido = vivo?.querySelector<HTMLButtonElement>('button[data-grafo-dirigido]') ?? null;
  const cuentaEditor = vivo?.querySelector<HTMLElement>('[data-grafo-contador]') ?? null;
  const listaVertices = vivo?.querySelector<HTMLElement>('[data-grafo-vertices]') ?? null;
  const formVertice = vivo?.querySelector<HTMLFormElement>('form[data-grafo-form-vertice]') ?? null;
  const etiqueta = vivo?.querySelector<HTMLInputElement>('input[data-grafo-etiqueta]') ?? null;
  const formArista = vivo?.querySelector<HTMLFormElement>('form[data-grafo-form-arista]') ?? null;
  const desde = vivo?.querySelector<HTMLSelectElement>('select[data-grafo-desde]') ?? null;
  const hacia = vivo?.querySelector<HTMLSelectElement>('select[data-grafo-hacia]') ?? null;
  const campoPeso = vivo?.querySelector<HTMLElement>('[data-grafo-campo-peso]') ?? null;
  const peso = vivo?.querySelector<HTMLInputElement>('input[data-grafo-peso]') ?? null;
  const listaAristas = vivo?.querySelector<HTMLElement>('[data-grafo-aristas]') ?? null;
  const aviso = vivo?.querySelector<HTMLElement>('[data-grafo-aviso]') ?? null;
  const origen = vivo?.querySelector<HTMLSelectElement>('select[data-grafo-origen]') ?? null;
  // El error de «Usar este grafo» (lo escribe prepararControles; aquí solo se borra).
  const errorUsar = vivo?.querySelector<HTMLElement>('[data-rec-error]') ?? null;
  const errores: Record<Fila, HTMLElement | null> = {
    dirigido: vivo?.querySelector<HTMLElement>('[data-grafo-error="dirigido"]') ?? null,
    vertice: vivo?.querySelector<HTMLElement>('[data-grafo-error="vertice"]') ?? null,
    arista: vivo?.querySelector<HTMLElement>('[data-grafo-error="arista"]') ?? null,
  };
  const nombres = nombresConLinea(tipo);
  const codigo = vivo?.querySelector<HTMLElement>('[data-orden-codigo]') ?? null;
  const lineas = leerPlantillas(
    vivo?.querySelector<HTMLTemplateElement>('template[data-orden-lineas]') ?? null,
    nombres,
  );
  const ejemplos = EJEMPLOS_GRAFO[tipo];
  const inicial = ejemplos[0];
  if (
    vivo === null ||
    cuenta === null ||
    mensaje === null ||
    variables === null ||
    contenedor === null ||
    form === null ||
    dirigido === null ||
    cuentaEditor === null ||
    listaVertices === null ||
    formVertice === null ||
    etiqueta === null ||
    formArista === null ||
    desde === null ||
    hacia === null ||
    campoPeso === null ||
    peso === null ||
    listaAristas === null ||
    aviso === null ||
    errorUsar === null ||
    (CON_ORIGEN[tipo] && origen === null) ||
    errores.dirigido === null ||
    errores.vertice === null ||
    errores.arista === null ||
    (nombres.length > 0 && (codigo === null || lineas === undefined)) ||
    inicial === undefined
  ) {
    fallar(raiz, 'Grafo');
    return;
  }
  const filas = { dirigido: errores.dirigido, vertice: errores.vertice, arista: errores.arista };
  const conLinea = { codigo: nombres.length > 0 ? codigo : null, plantillas: lineas ?? new Map() };

  let corrida: CorridaGrafo = correrEjemplo(tipo, inicial);
  let estado: EstadoEditor = editorDesdeEjemplo(inicial);
  let posiciones: Posiciones | null = posicionesDe(inicial.nombre);
  // El aviso de un ejemplo recién cargado sigue a la vista tras usarlo; el de un cambio, no.
  let avisoEjemplo: string | null = null;

  // --- La escena -----------------------------------------------------------
  const pintarEscena = (k: number) => {
    // Si el foco estaba en la escena (la tabla a mano se desplaza con el teclado), vuelve allí.
    const activo = document.activeElement;
    const enfocado = activo instanceof HTMLElement && contenedor.contains(activo) ? activo.id : '';
    contenedor.replaceChildren(crearHtml(corrida.escena(k, idBase)));
    if (enfocado !== '') document.getElementById(enfocado)?.focus();
  };

  // --- El editor -----------------------------------------------------------
  const opciones = (select: HTMLSelectElement, elegido: string | undefined) => {
    const quedan = estado.vertices;
    const valor = elegido !== undefined && quedan.includes(elegido) ? elegido : quedan[0];
    select.replaceChildren(
      ...quedan.map((v) => {
        const o = document.createElement('option');
        o.value = v;
        o.textContent = v;
        o.selected = v === valor;
        return o;
      }),
    );
  };
  const ficha = (texto: string, rotulo: string, quitar: () => void) => {
    const li = elemento('li', 'grafos__ficha');
    const boton = elemento('button', 'grafos__quitar', '✕');
    boton.type = 'button';
    boton.setAttribute('aria-label', rotulo);
    boton.addEventListener('click', quitar);
    li.append(elemento('span', '', texto), boton);
    return li;
  };
  /** Tras quitar una ficha, el foco va a la que ocupa su lugar (o al campo de su grupo). */
  const enfocarFicha = (lista: HTMLElement, k: number, campo: HTMLElement) => {
    const botones = lista.querySelectorAll<HTMLButtonElement>('.grafos__quitar');
    (botones[Math.min(k, botones.length - 1)] ?? campo).focus();
  };

  const pintarEditor = () => {
    dirigido.setAttribute('aria-pressed', estado.dirigido ? 'true' : 'false');
    cuentaEditor.textContent = contador(estado);
    listaVertices.replaceChildren(
      ...estado.vertices.map((v, k) =>
        ficha(v, `Quitar el vértice ${v}`, () => {
          if (aplicar(quitarVertice(estado, v), 'vertice'))
            enfocarFicha(listaVertices, k, etiqueta);
        }),
      ),
    );
    listaAristas.replaceChildren(
      ...estado.aristas.map((a, k) =>
        ficha(
          fichaArista(a, estado.dirigido),
          `Quitar la arista ${nombreAristaEditor(a, estado.dirigido)}`,
          () => {
            if (aplicar(quitarArista(estado, { desde: a.desde, hacia: a.hacia }), 'arista')) {
              enfocarFicha(listaAristas, k, desde);
            }
          },
        ),
      ),
    );
    const antes = { desde: desde.value, hacia: hacia.value, origen: origen?.value };
    opciones(desde, antes.desde);
    opciones(hacia, antes.hacia === antes.desde ? estado.vertices[1] : antes.hacia);
    if (origen !== null) opciones(origen, antes.origen);
    // Sin pesos, el campo «Peso» no se muestra (decisión (a) de C1).
    campoPeso.hidden = !estado.ponderado;
  };

  // Al cambiar el grafo, ningún error anterior sigue en pie (tampoco el de «Usar este grafo»).
  const limpiarErrores = () => {
    for (const p of [...Object.values(filas), errorUsar]) p.textContent = '';
    for (const c of [etiqueta, desde, hacia, peso, origen]) c?.removeAttribute('aria-invalid');
  };

  /** Aplica un cambio del editor: el estado nuevo y su aviso, o el error bajo su fila. */
  const aplicar = (
    r: Resultado<Cambio>,
    fila: Fila,
    campo?: HTMLInputElement | HTMLSelectElement,
  ): boolean => {
    limpiarErrores();
    if (!r.ok) {
      filas[fila].textContent = `✗ ${r.error}`;
      campo?.setAttribute('aria-invalid', 'true');
      aviso.textContent = '';
      return false;
    }
    const cambio = r.valor.estado !== estado;
    estado = r.valor.estado;
    aviso.textContent = cambio
      ? `${r.valor.aviso} Pulsa «Usar este grafo» para verlo paso a paso.`
      : r.valor.aviso;
    pintarEditor();
    return true;
  };

  // --- Controles paso a paso ------------------------------------------------
  const controles = prepararControles<GrafoElegido>(raiz, vivo, {
    total: () => corrida.total,
    pintar: (k) => {
      let paso;
      try {
        paso = corrida.paso(k);
      } catch (e) {
        console.error(`Grafo: no hay paso ${String(k)}.`, e);
        return;
      }
      cuenta.textContent = textoCuenta(k, corrida.total);
      mensaje.textContent = paso.mensaje;
      pintarCodigo(conLinea, paso.linea);
      pintarEscena(k);
      variables.textContent = paso.variables;
    },
    datos: {
      leer: () => '',
      // La representación y el bipartito no usan origen: va el primer vértice, que siempre existe.
      validar: () => usarGrafo(estado, origen?.value ?? estado.vertices[0]),
      usar: (datos) => {
        // Si el motor lanzara, la corrida no cambia (prepararControles lo dice).
        corrida = correrGrafo(tipo, datos.grafo, datos.origen, posiciones);
        limpiarErrores();
        // Los ejemplos se dibujan sin choques (el build lo exige); un grafo propio
        // muy cargado puede dejar un número pegado a otro: se dice, no se esconde.
        const pegados =
          corrida.trazado.choques > 0
            ? 'Con tantas aristas, algún número del dibujo queda junto a otro: la lista de aristas de arriba los da todos.'
            : '';
        aviso.textContent = [avisoEjemplo ?? '', pegados].filter((t) => t !== '').join(' ');
        avisoEjemplo = null;
      },
      // Sin origen no hay campo que marcar: el primer vértice siempre vale y el
      // editor solo arma grafos que el motor acepta, así que el error (si llegara)
      // solo se anuncia en su párrafo aria-live.
      ...(origen === null ? {} : { campoConError: () => origen }),
    },
  });
  if (controles === undefined) {
    raiz.dataset['sinIsla'] = '';
    return;
  }

  dirigido.addEventListener('click', () => {
    aplicar(cambiarDirigido(estado, !estado.dirigido), 'dirigido');
  });
  formVertice.addEventListener('submit', (evento) => {
    evento.preventDefault();
    if (aplicar(agregarVertice(estado, etiqueta.value), 'vertice', etiqueta)) etiqueta.value = '';
  });
  formArista.addEventListener('submit', (evento) => {
    evento.preventDefault();
    const entrada = { desde: desde.value, hacia: hacia.value, peso: peso.value };
    const r = agregarArista(estado, entrada);
    // ¿El error es del peso? Con un peso válido, la misma arista pasaría.
    const delPeso =
      !r.ok && estado.ponderado && agregarArista(estado, { ...entrada, peso: '1' }).ok;
    if (aplicar(r, 'arista', delPeso ? peso : hacia)) peso.value = '';
  });
  // Ejemplos: cargan el grafo en el editor (con sus posiciones y su origen) y lo usan.
  const pastillas = vivo.querySelectorAll<HTMLButtonElement>('[data-orden-ejemplo]');
  for (const b of pastillas) {
    b.addEventListener('click', () => {
      const k = Number(b.dataset['ordenEjemplo']);
      const ejemplo = Number.isSafeInteger(k) ? ejemplos[k] : undefined;
      if (ejemplo === undefined) return;
      limpiarErrores();
      const r = elegirEjemplo(ejemplo.nombre, ejemplos);
      if (!r.ok) {
        filas.vertice.textContent = `✗ ${r.error}`;
        return;
      }
      estado = r.valor.estado;
      posiciones = posicionesDe(ejemplo.nombre);
      pintarEditor();
      if (origen !== null) origen.value = ejemplo.origen;
      avisoEjemplo = r.valor.aviso;
      form.requestSubmit();
    });
  }
  pintarEditor();
  raiz.dataset['montado'] = '';
}
