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
  ];
}

export const PARES_CONTRASTE: readonly ParContraste[] = [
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
];
