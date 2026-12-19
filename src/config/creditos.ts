// Lo que viene de terceros, para la página de Créditos. Un test lo compara con
// package.json, con la licencia de cada paquete y con docs/LICENSES.md.

export interface FuenteTipografica {
  readonly nombre: string;
  readonly paquete: string;
  readonly uso: string;
  readonly derechos: string;
  readonly licencia: string;
}

export interface Herramienta {
  readonly paquete: string;
  readonly licencia: string;
}

/** Enlace al texto oficial de la licencia de las fuentes. */
export const URL_OFL = 'https://openfontlicense.org/open-font-license-official-text/';

/** Se sirven con el sitio. */
export const FUENTES: readonly FuenteTipografica[] = [
  {
    nombre: 'IBM Plex Sans',
    paquete: '@fontsource/ibm-plex-sans',
    uso: 'el texto',
    derechos: 'Copyright 2019 IBM Corp.',
    licencia: 'OFL-1.1',
  },
  {
    nombre: 'Instrument Serif',
    paquete: '@fontsource/instrument-serif',
    uso: 'los títulos',
    derechos: 'Copyright 2022 The Instrument Serif Project Authors',
    licencia: 'OFL-1.1',
  },
  {
    nombre: 'JetBrains Mono',
    paquete: '@fontsource/jetbrains-mono',
    uso: 'el código',
    derechos: 'Copyright 2020 The JetBrains Mono Project Authors',
    licencia: 'OFL-1.1',
  },
  {
    nombre: 'Caveat',
    paquete: '@fontsource/caveat',
    uso: 'las notas adhesivas',
    derechos: 'Copyright 2014 The Caveat Project Authors',
    licencia: 'OFL-1.1',
  },
];

/** Solo para construir y probar el sitio; no se publican con él. */
export const HERRAMIENTAS: readonly Herramienta[] = [
  { paquete: 'astro', licencia: 'MIT' },
  { paquete: '@astrojs/mdx', licencia: 'MIT' },
  { paquete: '@astrojs/markdown-satteri', licencia: 'MIT' },
  { paquete: '@astrojs/check', licencia: 'MIT' },
  { paquete: 'typescript', licencia: 'Apache-2.0' },
  { paquete: '@types/node', licencia: 'MIT' },
  { paquete: 'eslint', licencia: 'MIT' },
  { paquete: 'typescript-eslint', licencia: 'MIT' },
  { paquete: 'eslint-plugin-astro', licencia: 'MIT' },
  { paquete: 'prettier', licencia: 'MIT' },
  { paquete: 'prettier-plugin-astro', licencia: 'MIT' },
  { paquete: 'vitest', licencia: 'MIT' },
];
