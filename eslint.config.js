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

/** @type {import('eslint').Linter.RulesRecord} */
const reglasSeguridad = {
  'no-eval': 'error',
  'no-new-func': 'error',
  'no-script-url': 'error',
  'no-restricted-globals': [
    'error',
    { name: 'DOMParser', message: mensajeDom },
    { name: 'eval', message: mensajeEval },
  ],
  'no-restricted-properties': [
    'error',
    { object: 'document', property: 'write', message: mensajeDom },
    { object: 'document', property: 'writeln', message: mensajeDom },
    { property: 'DOMParser', message: mensajeDom },
    // window.eval, self.eval: no-eval solo los ve si conoce los globales del navegador.
    { property: 'eval', message: mensajeEval },
  ],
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
      'no-restricted-syntax': ['error', ...selectoresProhibidos, ...selectoresRedAmplia],
    },
  },
);
