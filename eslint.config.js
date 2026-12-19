// @ts-check
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';
import astro from 'eslint-plugin-astro';

// APIs del DOM que interpretan texto como HTML (innerHTML y compañía) o que
// escriben estilos en bloque (cssText; prohibido por política: los estilos
// variables van con style.setProperty de propiedades propias). En su lugar:
// createElement, textContent, setAttribute (nunca style, srcdoc ni on*) y clases.
const propiedadesProhibidas = [
  'innerHTML',
  'outerHTML',
  'insertAdjacentHTML',
  'srcdoc',
  'setHTMLUnsafe',
  'parseHTMLUnsafe',
  'createContextualFragment',
  'cssText',
].join('|');

const mensajeDom =
  'Prohibido: interpreta texto como HTML o escribe estilos en línea. Usa createElement, textContent, setAttribute o clases.';

const mensajeEval = 'Prohibido ejecutar texto como código.';
const atributosProhibidos = '^(style|srcdoc|on[a-z]+)$';

/** @type {{ selector: string, message: string }[]} */
const selectoresProhibidos = [
  {
    selector: `MemberExpression[property.name=/^(${propiedadesProhibidas})$/]`,
    message: mensajeDom,
  },
  {
    selector: `MemberExpression[computed=true][property.value=/^(${propiedadesProhibidas})$/]`,
    message: mensajeDom,
  },
  {
    // Object.assign(nodo, { innerHTML: texto }) y similares.
    selector: `Property[key.name=/^(${propiedadesProhibidas})$/]`,
    message: mensajeDom,
  },
  {
    selector: `Property[key.value=/^(${propiedadesProhibidas})$/]`,
    message: mensajeDom,
  },
  {
    selector: `CallExpression[callee.property.name=/^setAttribute(NS)?$/] > :matches(Literal[value=/${atributosProhibidos}/i], TemplateLiteral[quasis.0.value.raw=/${atributosProhibidos}/i])`,
    message:
      'Prohibido: style, srcdoc y los atributos on* no se escriben con setAttribute. Usa clases, style.setProperty o addEventListener.',
  },
  {
    // nodo.style = 'color: red' equivale a cssText.
    selector: "AssignmentExpression > MemberExpression.left[property.name='style']",
    message: mensajeDom,
  },
  {
    // <script is:inline> (con o sin src): Astro no lo procesa ni le calcula hash.
    selector:
      "JSXAttribute[name.type='JSXNamespacedName'][name.namespace.name='is'][name.name.name='inline']",
    message:
      'Prohibido is:inline: los scripts los procesa Astro para que la CSP los cubra por hash.',
  },
];

// Red amplia solo para el código del sitio: cualquier texto con un nombre
// prohibido (claves en variables, Reflect.set, template literals).
/** @type {{ selector: string, message: string }[]} */
const selectoresRedAmplia = [
  { selector: `Literal[value=/^(${propiedadesProhibidas})$/]`, message: mensajeDom },
  { selector: `TemplateElement[value.cooked=/^(${propiedadesProhibidas})$/]`, message: mensajeDom },
];

const globalesProhibidos = [
  { name: 'DOMParser', message: mensajeDom },
  { name: 'eval', message: mensajeEval },
];
const propiedadesProhibidasObjeto = [
  { object: 'document', property: 'write', message: mensajeDom },
  { object: 'document', property: 'writeln', message: mensajeDom },
  { property: 'DOMParser', message: mensajeDom },
  // window.eval, self.eval: no-eval solo los ve si conoce los globales del navegador.
  { property: 'eval', message: mensajeEval },
];

// Solo en el código del sitio (src/). Lo guardado pasa por src/lib/storage.ts
// (prefijo, validación al leer y botón de borrado). El sitio no envía nada ni
// abre conexiones (WebRTC tampoco lo frena la CSP), ni saca al lector a otra
// dirección por programa: los enlaces son <a> que el lector pulsa.
const mensajeAlmacen =
  'Prohibido: todo lo que se guarda pasa por src/lib/storage.ts (prefijo, validación y borrado).';
const mensajeRed =
  'Prohibido: el sitio no envía datos, no abre conexiones ni navega por programa a otra dirección.';
const almacenes = ['localStorage', 'sessionStorage', 'indexedDB'];
const conexiones = [
  'fetch',
  'XMLHttpRequest',
  'WebSocket',
  'EventSource',
  'RTCPeerConnection',
  'webkitRTCPeerConnection',
];
const nombresSalida = [...almacenes, ...conexiones, 'sendBeacon'].join('|');

const globalesSitio = [
  ...conexiones.map((name) => ({ name, message: mensajeRed })),
  { name: 'Image', message: mensajeRed },
  { name: 'open', message: mensajeRed },
];
const propiedadesSitio = [
  ...conexiones.map((property) => ({ property, message: mensajeRed })),
  { property: 'sendBeacon', message: mensajeRed },
  { object: 'location', property: 'assign', message: mensajeRed },
  { object: 'location', property: 'replace', message: mensajeRed },
  ...['window', 'self', 'globalThis', 'document'].map((object) => ({
    object,
    property: 'open',
    message: mensajeRed,
  })),
];
const globalesAlmacen = almacenes.map((name) => ({ name, message: mensajeAlmacen }));
const propiedadesAlmacen = almacenes.map((property) => ({ property, message: mensajeAlmacen }));

/** @type {{ selector: string, message: string }[]} */
const selectoresSalida = [
  // location.href = …, location = …, window.location = …
  {
    selector: "AssignmentExpression > MemberExpression.left[property.name='href']",
    message: mensajeRed,
  },
  { selector: "AssignmentExpression[left.name='location']", message: mensajeRed },
  {
    selector: "AssignmentExpression > MemberExpression.left[property.name='location']",
    message: mensajeRed,
  },
  // window['fetch'], Reflect.get(window, 'localStorage'), `sendBeacon`.
  { selector: `Literal[value=/^(${nombresSalida})$/]`, message: mensajeRed },
  { selector: `TemplateElement[value.cooked=/^(${nombresSalida})$/]`, message: mensajeRed },
];

/** @type {import('eslint').Linter.RulesRecord} */
const reglasSeguridad = {
  'no-eval': 'error',
  'no-new-func': 'error',
  'no-script-url': 'error',
  'no-restricted-globals': ['error', ...globalesProhibidos],
  'no-restricted-properties': ['error', ...propiedadesProhibidasObjeto],
  'no-restricted-syntax': ['error', ...selectoresProhibidos],
  'no-restricted-imports': [
    'error',
    {
      paths: [
        {
          name: 'astro:transitions',
          importNames: ['ClientRouter', 'ViewTransitions'],
          message: 'Incompatible con la CSP: se usan las transiciones nativas entre documentos.',
        },
      ],
    },
  ],
};

export default defineConfig(
  globalIgnores(['dist/', '.astro/', 'coverage/', 'node_modules/']),
  // Ningún comentario apaga una regla (eslint-disable, /* global */, /* eslint */):
  // si una regla estorba, se cambia aquí, a la vista de quien revise el cambio.
  { linterOptions: { noInlineConfig: true } },
  tseslint.configs.strictTypeChecked,
  tseslint.configs.stylisticTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
        extraFileExtensions: ['.astro'],
      },
    },
  },
  astro.configs['flat/recommended'],
  {
    files: ['**/*.astro'],
    languageOptions: {
      // El parser de Astro no admite projectService: usa el tsconfig más cercano.
      parserOptions: { parser: tseslint.parser, projectService: false, project: true },
    },
    rules: {
      'astro/no-set-html-directive': 'error',
      // Marca todo <script> sin src, también los que Astro procesa y cubre por
      // hash. is:inline se prohíbe con un selector propio (selectoresProhibidos).
      'astro/no-unsafe-inline-scripts': 'off',
      // El parser de Astro no da tipo a los elementos de la plantilla dentro de
      // expresiones ({lista.map(() => <li />)}): los ve como «error» y esta regla
      // da un falso positivo en cada map. Las reglas de seguridad no cambian.
      '@typescript-eslint/no-unsafe-return': 'off',
    },
  },
  {
    // El código de cada <script> de un .astro llega como archivo virtual
    // (Componente.astro/1_1.ts) que no existe en disco: sin información de
    // tipos, o el parser falla en silencio y las reglas no se aplican.
    files: ['**/*.astro/*.ts', '**/*.astro/*.js'],
    ...tseslint.configs.disableTypeChecked,
    rules: {
      ...tseslint.configs.disableTypeChecked.rules,
      'no-implied-eval': 'error',
    },
  },
  { rules: reglasSeguridad },
  {
    files: ['src/**'],
    rules: {
      'no-restricted-globals': [
        'error',
        ...globalesProhibidos,
        ...globalesSitio,
        ...globalesAlmacen,
      ],
      'no-restricted-properties': [
        'error',
        ...propiedadesProhibidasObjeto,
        ...propiedadesSitio,
        ...propiedadesAlmacen,
      ],
      'no-restricted-syntax': [
        'error',
        ...selectoresProhibidos,
        ...selectoresRedAmplia,
        ...selectoresSalida,
      ],
    },
  },
  {
    // El único archivo que toca localStorage.
    files: ['src/lib/storage.ts'],
    rules: {
      'no-restricted-globals': ['error', ...globalesProhibidos, ...globalesSitio],
      'no-restricted-properties': ['error', ...propiedadesProhibidasObjeto, ...propiedadesSitio],
    },
  },
);
