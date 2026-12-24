// Pares de color que deben cumplir contraste AA (WCAG 2.1). Los valores
// salen de tokens.css (DESIGN.md); un test los mide y la página de estilos los muestra.

import type { ParContraste } from '../lib/tokens-css.ts';
import { NOMBRE_TAPA, TAPAS, type Tapa } from './tapas.ts';

/**
 * Los usos de cada tapa de la paleta (se usen o no): su versión oscura como texto
 * sobre papel y como fondo del botón (en reposo y con el cursor encima) con
 * text-light, y su versión sobre ink como texto sobre ink e ink-soft.
 */
function paresDeTapa(tapa: Tapa): ParContraste[] {
  const nombre = NOMBRE_TAPA[tapa];
  const oscuro = `--tapa-${tapa}-oscuro`;
  const sobreInk = `--tapa-${tapa}-sobre-ink`;
  return [
    {
      uso: `Tapa ${nombre}: texto sobre papel`,
      texto: oscuro,
      fondo: '--color-paper',
      minimo: 4.5,
    },
    { uso: `Tapa ${nombre}: sobre ink`, texto: sobreInk, fondo: '--color-ink', minimo: 4.5 },
    {
      uso: `Tapa ${nombre}: sobre ink-soft`,
      texto: sobreInk,
      fondo: '--color-ink-soft',
      minimo: 4.5,
    },
    {
      uso: `Tapa ${nombre}: botón principal`,
      texto: '--color-text-light',
      fondo: oscuro,
      minimo: 4.5,
    },
    {
      uso: `Tapa ${nombre}: botón al pasar el cursor`,
      texto: '--color-text-light',
      fondo: { mezcla: [oscuro, '--boton-hover-mezcla', '--color-ink'] },
      minimo: 4.5,
    },
    // Tarjeta de un trabajo, iluminada con el color de su materia.
    {
      uso: `Tapa ${nombre}: tarjeta de trabajo iluminada`,
      texto: '--color-text-light',
      fondo: { mezcla: [oscuro, 45, '--color-ink-soft'] },
      minimo: 4.5,
    },
    // Título de las preguntas de repaso sobre un punto de la trama de semitono.
    {
      uso: `Tapa ${nombre}: texto sobre la trama de semitono`,
      texto: '--color-text-light',
      fondo: { mezcla: [sobreInk, 32, '--color-ink'] },
      minimo: 4.5,
    },
  ];
}

/**
 * Superficies y memoria (DESIGN.md §2): el texto sobre la tarjeta y los paneles,
 * y el de Pila, Heap y punteros sobre sus fondos, también con el resaltador de
 * «cambió en este paso». Los mismos tokens valen en los dos modos: en el papel
 * de noche, base.css los cambia por sus versiones de noche.
 */
function paresDeSuperficies(modo: string): ParContraste[] {
  const par = (uso: string, texto: string, fondo: ParContraste['fondo']): ParContraste => ({
    uso: `${modo}${uso}`,
    texto,
    fondo,
    minimo: 4.5,
  });
  return [
    par('texto sobre la tarjeta', '--color-text-dark', '--color-surface'),
    par('secundario sobre la tarjeta', '--color-muted-paper', '--color-surface'),
    par('texto sobre el panel', '--color-text-dark', '--color-panel'),
    par('secundario sobre el panel', '--color-muted-paper', '--color-panel'),
    // El error de «tus datos» del árbol de llamadas y de Hanói (Hito 4 A).
    par('error sobre la tarjeta', '--color-error', '--color-surface'),
    par('título de la Pila', '--color-stack-accent', '--color-stack'),
    par('texto en la Pila', '--color-text-dark', '--color-stack'),
    par('secundario en la Pila', '--color-muted-paper', '--color-stack'),
    par('error en la Pila', '--color-error', '--color-stack'),
    par('puntero en la Pila', '--color-pointer', '--color-stack'),
    par('título del Heap', '--color-heap-accent', '--color-heap'),
    par('secundario en el Heap', '--color-muted-paper', '--color-heap'),
    par('error en el Heap', '--color-error', '--color-heap'),
    par('puntero en un bloque o marco', '--color-pointer', '--color-surface'),
    par('secundario en un bloque o marco', '--color-muted-paper', '--color-surface'),
    par('cambió, en la Pila', '--color-text-dark', {
      color: '--color-highlight',
      sobre: '--color-stack',
    }),
    par('cambió, en el Heap', '--color-text-dark', {
      color: '--color-highlight',
      sobre: '--color-heap',
    }),
    par('cambió, en un marco', '--color-text-dark', {
      color: '--color-highlight',
      sobre: '--color-surface',
    }),
    // Ordenación y búsqueda (Hito 6, DESIGN.md §5). El valor atenuado de una barra
    // (fuera del tramo, de otro grupo, el hueco) y las celdas ya repartidas van en
    // muted-paper sobre la escena: ya lo mide «secundario sobre el panel». La celda
    // que se lee lleva resaltador; la encontrada, un contorno de 3 px de acierto
    // (gráfico: 3:1).
    par('celda que se lee, con resaltador sobre la escena', '--color-text-dark', {
      color: '--color-highlight',
      sobre: '--color-panel',
    }),
    {
      ...par(
        'contorno de la celda encontrada, sobre la escena',
        '--color-success',
        '--color-panel',
      ),
      minimo: 3,
    },
    // En la tabla hash, el nodo o la clave encontrada va dentro de la caja de su casilla.
    {
      ...par(
        'contorno del nodo encontrado de la tabla hash, sobre su casilla',
        '--color-success',
        '--color-surface',
      ),
      minimo: 3,
    },
  ];
}

/**
 * Relleno «ya en su sitio» de las barras de ordenación (Hito 6, DESIGN.md §5): la
 * materia (--materia-texto) sobre la escena (panel). Es un gráfico, no texto:
 * WCAG 1.4.11 pide 3:1. En claro es la versión oscura de la tapa; en el papel de
 * noche, la versión sobre ink. El mismo par mide los filetes de 2 y 3 px en
 * materia-texto de las barras, celdas, tramos y casillas frente a la escena; sobre
 * la tarjeta ya los mide «texto sobre la tarjeta» de cada tapa.
 *
 * Aceptado como en la Parada F0 y sin par aquí: en noche, el filete de materia
 * frente al relleno de resaltador de la misma barra da 1,87–2,68:1. La barra se
 * marca con relleno, grosor del filete y texto, y su filete frente a la escena que
 * la rodea pasa de 4,1:1.
 */
function paresRellenoFijo(modo: string, version: 'oscuro' | 'sobre-ink'): ParContraste[] {
  return TAPAS.map((tapa): ParContraste => ({
    uso: `${modo}Ordenación: tapa ${NOMBRE_TAPA[tapa]}, relleno «ya en su sitio» sobre la escena`,
    texto: `--tapa-${tapa}-${version}`,
    fondo: '--color-panel',
    minimo: 3,
  }));
}

/**
 * Cintas de mezcla (Hito 6 C2, DESIGN.md §5): dos trazos propios frente a la
 * escena (panel), gráficos que piden 3:1 (WCAG 1.4.11). El filete discontinuo
 * del tramo que se está escribiendo, en materia-texto (en claro, la versión
 * oscura de la tapa; en noche, la versión sobre ink), en las 12 tapas; y el
 * filete punteado de las celdas por llenar, en muted-paper (paper-line da 1,29:1
 * en claro y 1,24:1 en noche: no llega; DESIGN.md ya lo dice). La caja de
 * un tramo (text-dark) ya la mide «texto sobre el panel».
 */
function paresCintas(modo: string, version: 'oscuro' | 'sobre-ink'): ParContraste[] {
  return [
    ...TAPAS.map((tapa): ParContraste => ({
      uso: `${modo}Mezcla: tapa ${NOMBRE_TAPA[tapa]}, filete discontinuo del tramo abierto sobre la escena`,
      texto: `--tapa-${tapa}-${version}`,
      fondo: '--color-panel',
      minimo: 3,
    })),
    {
      uso: `${modo}Mezcla: filete punteado de la celda por llenar sobre la escena`,
      texto: '--color-muted-paper',
      fondo: '--color-panel',
      minimo: 3,
    },
  ];
}

/**
 * Árboles y grafos (Hito 7 A0, filas propuestas para DESIGN.md §5; pendientes de
 * aprobación). Dos pares nuevos; el resto reutiliza los ya medidos (nodo y caja
 * como «texto sobre la tarjeta», ramas, aristas y copias guía del B+ en
 * muted-paper sobre la escena, resaltador sobre la escena, contorno de acierto,
 * relleno de la materia frente a la escena como «ya en su sitio», insignias y
 * notas en el color de la etiqueta en cabecera-vivo.test).
 *  - El nodo con problema (desequilibrado en el AVL, desbordado en el árbol B):
 *    filete discontinuo de 3 px en el color de error frente a la escena (gráfico, 3:1).
 *  - El vértice terminado de BFS, DFS y Dijkstra: relleno de la materia con el
 *    nombre en surface (en claro, la versión oscura; en noche, la versión sobre
 *    ink con surface = ink-soft), en las 12 tapas.
 */
function paresArbolesYGrafos(modo: string, version: 'oscuro' | 'sobre-ink'): ParContraste[] {
  return [
    {
      uso: `${modo}Árboles: filete de error del nodo desequilibrado o desbordado sobre la escena`,
      texto: '--color-error',
      fondo: '--color-panel',
      minimo: 3,
    },
    ...TAPAS.map((tapa): ParContraste => ({
      uso: `${modo}Grafos: tapa ${NOMBRE_TAPA[tapa]}, nombre del vértice terminado sobre su relleno`,
      texto: '--color-surface',
      fondo: `--tapa-${tapa}-${version}`,
      minimo: 4.5,
    })),
  ];
}

/**
 * Árbol de llamadas del cambio de monedas (Hito 11, DESIGN.md §5): la llamada
 * podada se dibuja con un filete de puntos y una rama discontinua en muted-paper
 * sobre la escena (gráficos, 3:1). El resto ya está medido: «u=» y los valores,
 * en text-dark y muted-paper sobre la tarjeta y el panel; «tabla», «poda» y «✓», en
 * el color de la etiqueta (cabecera-vivo.test); la llamada del paso, con resaltador
 * sobre la escena; las pastillas, como el botón principal de cada tapa.
 */
function paresCambio(modo: string): ParContraste[] {
  return [
    {
      uso: `${modo}Cambio de monedas: filete de puntos y rama de la llamada podada sobre la escena`,
      texto: '--color-muted-paper',
      fondo: '--color-panel',
      minimo: 3,
    },
  ];
}

export const PARES_CONTRASTE: readonly ParContraste[] = [
  ...paresDeSuperficies(''),
  ...paresRellenoFijo('', 'oscuro'),
  ...paresCintas('', 'oscuro'),
  ...paresArbolesYGrafos('', 'oscuro'),
  ...paresCambio(''),
  ...TAPAS.map((tapa): ParContraste => ({
    uso: `Tapa ${NOMBRE_TAPA[tapa]}: texto sobre la tarjeta`,
    texto: `--tapa-${tapa}-oscuro`,
    fondo: '--color-surface',
    minimo: 4.5,
  })),
  // DESIGN.md
  {
    uso: 'Texto sobre papel',
    texto: '--color-text-dark',
    fondo: '--color-paper',
    minimo: 4.5,
  },
  {
    uso: 'Texto sobre ink',
    texto: '--color-text-light',
    fondo: '--color-ink',
    minimo: 4.5,
  },
  {
    uso: 'Texto sobre ink-soft',
    texto: '--color-text-light',
    fondo: '--color-ink-soft',
    minimo: 4.5,
  },
  {
    uso: 'Secundario sobre ink',
    texto: '--color-muted',
    fondo: '--color-ink',
    minimo: 4.5,
  },
  {
    uso: 'Secundario sobre ink-soft',
    texto: '--color-muted',
    fondo: '--color-ink-soft',
    minimo: 4.5,
  },
  {
    uso: 'Secundario sobre papel',
    texto: '--color-muted-paper',
    fondo: '--color-paper',
    minimo: 4.5,
  },
  ...TAPAS.flatMap(paresDeTapa),
  {
    uso: 'Botón principal de la portada',
    texto: '--color-ink',
    fondo: '--color-text-light',
    minimo: 4.5,
  },
  {
    uso: 'Texto con resaltador sobre papel',
    texto: '--color-text-dark',
    fondo: { color: '--color-highlight', sobre: '--color-paper' },
    minimo: 4.5,
  },

  // Colores de apoyo, foco y estados del botón
  {
    uso: 'Botón de la portada al pasar el cursor',
    texto: '--color-ink',
    fondo: { mezcla: ['--color-text-light', '--boton-hover-mezcla', '--color-ink'] },
    minimo: 4.5,
  },
  {
    uso: 'Foco sobre papel',
    texto: '--color-focus-paper',
    fondo: '--color-paper',
    minimo: 3,
  },
  {
    uso: 'Foco sobre ink',
    texto: '--color-focus-ink',
    fondo: '--color-ink',
    minimo: 3,
  },
  {
    uso: 'Foco sobre ink-soft',
    texto: '--color-focus-ink',
    fondo: '--color-ink-soft',
    minimo: 3,
  },
  {
    uso: 'Acierto sobre papel',
    texto: '--color-success',
    fondo: '--color-paper',
    minimo: 4.5,
  },
  {
    uso: 'Error sobre papel',
    texto: '--color-error',
    fondo: '--color-paper',
    minimo: 4.5,
  },
  {
    uso: 'Acierto sobre ink',
    texto: '--color-success-ink',
    fondo: '--color-ink',
    minimo: 4.5,
  },
  {
    uso: 'Acierto sobre ink-soft',
    texto: '--color-success-ink',
    fondo: '--color-ink-soft',
    minimo: 4.5,
  },
  {
    uso: 'Error sobre ink',
    texto: '--color-error-ink',
    fondo: '--color-ink',
    minimo: 4.5,
  },
  {
    uso: 'Error sobre ink-soft',
    texto: '--color-error-ink',
    fondo: '--color-ink-soft',
    minimo: 4.5,
  },
  {
    uso: 'Texto de la nota adhesiva',
    texto: '--color-text-dark',
    fondo: '--color-note',
    minimo: 4.5,
  },
  // Deshabilitado sobre papel: 3:1, excepción de WCAG 1.4.3 para controles
  // inactivos (anotada en DESIGN.md §7).
  {
    uso: 'Botón deshabilitado sobre papel (excepción de WCAG)',
    texto: '--color-muted-paper',
    fondo: '--color-paper-line',
    minimo: 3,
  },
  {
    uso: 'Botón deshabilitado sobre ink',
    texto: '--color-muted',
    fondo: '--color-ink-soft',
    minimo: 4.5,
  },
  ...(
    [
      ['base', '--color-code-base'],
      ['palabra clave', '--color-code-keyword'],
      ['tipo', '--color-code-type'],
      ['texto y carácter', '--color-code-string'],
      ['número', '--color-code-number'],
      ['preprocesador', '--color-code-preprocessor'],
      ['comentario', '--color-code-comment'],
    ] as const
  ).flatMap(([nombre, token]) =>
    (['--color-ink', '--color-ink-soft'] as const).map((fondo): ParContraste => ({
      uso: `Código: ${nombre} sobre ${fondo === '--color-ink' ? 'ink' : 'ink-soft'}`,
      texto: token,
      fondo,
      minimo: 4.5,
    })),
  ),
  // Revisión del nivel 3 de los huecos (Huecos.astro): filas con fondo suave, el 10 %
  // del color de acierto o de error sobre ink. Código, números de línea, iconos y
  // «línea faltante» llegan a AA sobre las dos mezclas.
  ...(
    [
      ['código base', '--color-code-base'],
      ['palabra clave', '--color-code-keyword'],
      ['tipo', '--color-code-type'],
      ['texto y carácter', '--color-code-string'],
      ['número', '--color-code-number'],
      ['preprocesador', '--color-code-preprocessor'],
      ['comentario', '--color-code-comment'],
      ['número de línea y «línea faltante»', '--color-muted'],
      ['✓', '--color-success-ink'],
      ['✗', '--color-error-ink'],
    ] as const
  ).flatMap(([nombre, token]) =>
    (['--color-success-ink', '--color-error-ink'] as const).map((color): ParContraste => ({
      uso: `Revisión de huecos: ${nombre} sobre la fila ${color === '--color-success-ink' ? 'correcta' : 'con error'}`,
      texto: token,
      fondo: { mezcla: [color, 10, '--color-ink'] },
      minimo: 4.5,
    })),
  ),
];

/**
 * Papel de noche (DESIGN.md §2): pares que se miden con los tokens del modo
 * oscuro (los de tokens.css con los cambios del bloque de base.css). El texto de
 * la materia sobre papel (--materia-texto) es ahí su versión sobre ink; los
 * fondos con text-light no cambian y ya los cubre PARES_CONTRASTE. La nota y el
 * libro conservan sus colores claros (también cubiertos arriba).
 *
 * Aceptado en la Parada F0 y sin par aquí: el borde de la parte elegida del
 * diagrama (materia-texto) frente a su relleno de resaltador da 2,07–2,96:1; la
 * parte se marca con relleno y borde, y el borde frente al papel que la rodea
 * pasa de 4,6:1 (el par «texto y bordes sobre papel» de cada tapa).
 */
export const PARES_CONTRASTE_NOCHE: readonly ParContraste[] = [
  ...paresDeSuperficies('Noche: '),
  ...paresRellenoFijo('Noche: ', 'sobre-ink'),
  ...paresCintas('Noche: ', 'sobre-ink'),
  ...paresArbolesYGrafos('Noche: ', 'sobre-ink'),
  ...paresCambio('Noche: '),
  {
    uso: 'Noche: texto sobre papel',
    texto: '--color-text-dark',
    fondo: '--color-paper',
    minimo: 4.5,
  },
  {
    uso: 'Noche: secundario y texto atenuado sobre papel',
    texto: '--color-muted-paper',
    fondo: '--color-paper',
    minimo: 4.5,
  },
  ...TAPAS.map((tapa): ParContraste => ({
    uso: `Noche: tapa ${NOMBRE_TAPA[tapa]}, texto y bordes sobre papel`,
    texto: `--tapa-${tapa}-sobre-ink`,
    fondo: '--color-paper',
    minimo: 4.5,
  })),
  // Título de «Claves de este subtema» y enlaces o código en línea dentro de una
  // tarjeta (Hito 3.5 B): la materia sobre surface, que en noche es ink-soft.
  ...TAPAS.map((tapa): ParContraste => ({
    uso: `Noche: tapa ${NOMBRE_TAPA[tapa]}, texto sobre la tarjeta`,
    texto: `--tapa-${tapa}-sobre-ink`,
    fondo: '--color-surface',
    minimo: 4.5,
  })),
  {
    uso: 'Noche: texto con resaltador (clave activa, parte elegida del diagrama)',
    texto: '--color-text-dark',
    fondo: { color: '--color-highlight', sobre: '--color-paper' },
    minimo: 4.5,
  },
  {
    uso: 'Noche: texto sobre paper-line (cursor encima en el diagrama)',
    texto: '--color-text-dark',
    fondo: '--color-paper-line',
    minimo: 4.5,
  },
  {
    uso: 'Noche: acierto sobre papel',
    texto: '--color-success',
    fondo: '--color-paper',
    minimo: 4.5,
  },
  { uso: 'Noche: error sobre papel', texto: '--color-error', fondo: '--color-paper', minimo: 4.5 },
  {
    uso: 'Noche: foco sobre papel',
    texto: '--color-focus-paper',
    fondo: '--color-paper',
    minimo: 3,
  },
  {
    uso: 'Noche: foco sobre el resaltador',
    texto: '--color-focus-paper',
    fondo: { color: '--color-highlight', sobre: '--color-paper' },
    minimo: 3,
  },
  // Deshabilitado: excepción de WCAG 1.4.3 (DESIGN.md §7); en noche, 3,5:1 como en claro.
  {
    uso: 'Noche: botón deshabilitado (excepción de WCAG)',
    texto: '--color-muted-paper',
    fondo: '--color-paper-line',
    minimo: 3.5,
  },
];
