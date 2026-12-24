# Licencias de terceros

El código y el contenido propios de Cuaderno Vivo tienen todos los derechos reservados, con un
permiso de estudio personal, sin redistribuir, para el C++, los scripts de R y los datos CSV de los
ejercicios (ver [LICENSE](../LICENSE)). Este documento lista lo que viene de terceros y su licencia.
Las versiones son exactas y están fijadas en `package-lock.json`.

## Se distribuye con el sitio

Hoy lo único de terceros que llega al sitio construido (`dist/`) son las fuentes tipográficas, en
subconjunto latino y solo con los pesos que se usan. Se sirven desde el propio sitio, sin
servicios externos. El build actual no incluye código JavaScript de terceros.

| Fuente           | Paquete                              | Pesos que se usan                     | Licencia | Titular de los derechos                             |
| ---------------- | ------------------------------------ | ------------------------------------- | -------- | --------------------------------------------------- |
| IBM Plex Sans    | `@fontsource/ibm-plex-sans` 5.3.0    | 400, 400 cursiva, 600                 | OFL-1.1  | Copyright 2019 IBM Corp.                            |
| Instrument Serif | `@fontsource/instrument-serif` 5.3.0 | 400, 400 cursiva (solo en la portada) | OFL-1.1  | Copyright 2022 The Instrument Serif Project Authors |
| JetBrains Mono   | `@fontsource/jetbrains-mono` 5.3.0   | 400                                   | OFL-1.1  | Copyright 2020 The JetBrains Mono Project Authors   |
| Caveat           | `@fontsource/caveat` 5.3.0           | 500 (notas adhesivas)                 | OFL-1.1  | Copyright 2014 The Caveat Project Authors           |

Las cuatro se distribuyen bajo la [SIL Open Font License 1.1](https://openfontlicense.org/open-font-license-official-text/),
que permite usarlas, incluirlas en un sitio web y redistribuirlas, siempre que no se vendan por
separado y conserven su aviso de derechos y su licencia. El texto completo de cada licencia viene
en el archivo `LICENSE` de su paquete.

## Imágenes propias

Las portadas ilustradas de las materias (`src/assets/portadas/`) son obra propia del responsable,
con todos los derechos reservados. No son de terceros ni tienen licencia libre. El build las
convierte a WebP con las herramientas de imagen que trae Astro, y quedan sin metadatos.

La imagen de vista previa al compartir un enlace (`public/portada-compartir.jpg`, 1200 × 630) es una
captura de la propia portada del sitio, sin su barra ni sus filtros.

## Herramientas de desarrollo (no se distribuyen)

Se usan para construir, comprobar y probar el sitio. No forman parte de lo que se publica.

| Paquete                     | Versión | Licencia   | Para qué                                   |
| --------------------------- | ------- | ---------- | ------------------------------------------ |
| `astro`                     | 7.4.13  | MIT        | Generador del sitio estático               |
| `@astrojs/mdx`              | 8.1.6   | MIT        | Contenido en MDX                           |
| `@astrojs/markdown-satteri` | 0.4.10  | MIT        | Procesador de Markdown con plugins propios |
| `@astrojs/check`            | 0.9.12  | MIT        | Comprobación de tipos de las plantillas    |
| `typescript`                | 6.0.3   | Apache-2.0 | Tipado estricto                            |
| `@types/node`               | 26.6.6  | MIT        | Tipos de Node para los scripts             |
| `eslint`                    | 10.15.0 | MIT        | Análisis estático                          |
| `typescript-eslint`         | 8.73.0  | MIT        | Reglas de ESLint para TypeScript           |
| `eslint-plugin-astro`       | 3.2.1   | MIT        | Reglas de ESLint para Astro                |
| `prettier`                  | 3.10.1  | MIT        | Formato del código                         |
| `prettier-plugin-astro`     | 1.1.2   | MIT        | Formato de los archivos `.astro`           |
| `vitest`                    | 5.1.1   | MIT        | Tests                                      |

**Dependencias indirectas.** El árbol completo tiene 497 paquetes. La gran mayoría usa licencias
permisivas (MIT, ISC, Apache-2.0, BSD, BlueOak-1.0.0, CC0-1.0, 0BSD). Las excepciones son
herramientas del build que no llegan a `dist/`: `lightningcss` (MPL-2.0, procesa el CSS) y los
binarios opcionales de `sharp` (Apache-2.0 con libvips bajo LGPL-3.0-or-later, para procesar
imágenes; hoy el sitio no lo usa).

## CI

El workflow de verificación y despliegue usa acciones oficiales de GitHub, fijadas por hash de
commit. No se distribuyen con el sitio: solo lo construyen y lo publican.

| Acción                          | Versión | Licencia | Para qué                                                                    |
| ------------------------------- | ------- | -------- | --------------------------------------------------------------------------- |
| `actions/checkout`              | 7.0.1   | MIT      | Obtener el código                                                           |
| `actions/setup-node`            | 7.1.0   | MIT      | Preparar Node                                                               |
| `actions/upload-pages-artifact` | 5.0.0   | MIT      | Empaquetar el `dist/` verificado (usa `actions/upload-artifact` 7.0.0, MIT) |
| `actions/deploy-pages`          | 5.0.1   | MIT      | Publicar ese paquete en GitHub Pages                                        |

Los ejercicios de C++ se compilan con g++ (en el CI y en local) o con MSVC (en local). Los
compiladores no se distribuyen con el proyecto.

Los ejercicios de Estadística se ejecutan en local con [R](https://www.r-project.org/) 4.6 (GPL-2 o
GPL-3) y el paquete `psych` (GPL-2 o posterior). Tampoco se distribuyen: el sitio solo muestra scripts
y salidas propios. Los datos de esos ejercicios son sintéticos, generados para el proyecto.
