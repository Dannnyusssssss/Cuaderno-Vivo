# Arquitectura

Cuaderno Vivo es un sitio estático hecho con [Astro](https://astro.build), TypeScript estricto y
MDX. Todo se genera en el build: el sitio publicado son archivos HTML, CSS, imágenes, fuentes y
unos pocos scripts pequeños, sin servidor ni servicios externos. Este documento describe lo que
existe hoy (cimientos, portada, fichas de materia, cuaderno abierto, página de unidad y
navegación); se amplía a medida que llegan las unidades y los simuladores.

## Mapa de carpetas

```text
cpp/                  Ejercicios de C++: un .h, un .cpp, main.cpp, casos y meta.json por ejercicio
docs/                 Documentos públicos del proyecto
public/               Archivos que se copian tal cual al sitio (favicon)
scripts/              Comprobaciones que se corren con npm (C++, publicación, secretos) y generadores de CSS
  lib/                Su lógica, en funciones puras que prueban los tests
src/
  assets/portadas/    Portadas ilustradas de cada materia (1200 × 1800; el build genera WebP)
  components/         Componentes (.astro): Libro, Estante, Navegacion, Pie, Pestana, PaginaUnidad, bloques del MDX…
  config/             Configuración pública del sitio, tapas, movimiento, registro MDX y contraste
  content/            Contenido validado por esquema (hoy, las materias en JSON)
  content.config.ts   Conecta las colecciones de contenido con sus esquemas
  dev/                Página de estilos y unidad de prueba, solo en desarrollo
  integraciones/      Extensiones del build: MDX cerrado y página de estilos
  islands/            El único JavaScript del navegador (mejora progresiva)
  layouts/            Base, Cerrado (fondo oscuro) y Abierto (papel)
  lib/                Lógica pura: esquemas, validación, almacenamiento, tokenizador de C++, UML…
  pages/              Rutas del sitio: portada, ficha, cuaderno abierto y unidades de cada materia
  styles/             Tokens de diseño, estilos base, fuentes locales y hojas generadas
tests/                Tests de Vitest; tests/dist/ revisa el sitio ya construido
.github/workflows/    Verificación en el CI
```

## Capas

```mermaid
flowchart LR
  subgraph Fuentes
    A[src/content<br/>JSON y MDX]
    B[cpp/<br/>ejercicios]
    C[DESIGN.md]
  end
  subgraph Build
    D[esquemas<br/>src/lib]
    E[componentes<br/>y layouts]
    F[tokens.css]
  end
  A --> D --> E
  B --> E
  C -. un test los compara .-> F --> E
  E --> G[dist/<br/>HTML, CSS y fuentes]
  B --> H[check-cpp<br/>compila y prueba]
```

- **Lógica pura en `src/lib/` y `scripts/lib/`.** Esquemas, validación, tokenizador, geometría
  del diagrama de clases y análisis de `dist/` no dependen de Astro ni del navegador. Así los
  tests los prueban directamente y la misma función sirve al build, a los scripts y a la página
  de estilos.
- **Componentes sin lógica de negocio.** Los `.astro` reciben datos ya validados y los pintan con
  clases CSS. No hay estilos en línea: la política de seguridad de contenido los bloquea.
- **Configuración en un solo lugar.** `src/config/site.ts` reúne el nombre del sitio, la ruta
  base, el responsable, la licencia, las materias visibles y las áreas que las agrupan. Todo lo
  que tiene termina en el HTML publicado, así que no guarda nada privado.
- **Materias.** Cada materia es un JSON en `src/content/materias/` con su semestre, su área y el
  nombre de su tapa (`src/config/tapas.ts` lista los válidos). Los componentes emiten esa tapa
  como `data-tapa` (`src/lib/tapas-materias.ts`), `src/styles/materias.css` le da su color y los
  valores viven solo en `src/styles/tokens.css`. El orden del estante y del menú se calcula
  (semestre, área y nombre corto) en `src/lib/materias.ts`.

## Portada, fichas y navegación

- **Libro.** `Libro.astro` dibuja la tapa dura en 3D (portada, lomo con el nombre corto, canto de
  hojas y trasera) solo con CSS. Se usa en el estante, el menú y la ficha; quien lo usa decide el
  giro con dos variables CSS. Si una materia no tiene portada ilustrada, muestra una tipográfica.
- **Estante de la portada.** `Estante.astro` pinta todas las materias como enlaces a su ficha, en
  una fila escalonada que se lee y se usa sin JavaScript. La posición de cada libro sale de
  atributos `data-i` y `data-n` con reglas de `estante-indices.css`, una hoja generada
  (`npm run gen:estante`), porque no hay estilos en línea.
- **Ficha.** `src/pages/materias/[materia]/index.astro` genera una página por materia con sus datos
  reales y el progreso de unidades (`src/lib/progreso.ts`). En las materias abiertas, su botón
  principal lleva al cuaderno abierto.
- **Cuaderno abierto.** `src/pages/materias/[materia]/abrir/index.astro` es el índice de una materia
  abierta: una doble página con el índice de unidades en renglones, una pestaña por unidad
  (`Pestana.astro`) y el «Mapa del sílabo», cuyas paradas abren un panel `popover` nativo. En
  celular, las pestañas pasan a un selector fijo abajo (`<details>`). Todo se lee sin JavaScript.
  El estado de cada unidad (publicada o en preparación) y su ruta salen de `src/lib/indice.ts`.
- **Navegación.** `Navegacion.astro` es la barra superior con el menú «Materias», un `popover`
  nativo del navegador que funciona sin JavaScript. `Pie.astro` es el pie de todas las páginas.
- **Transición entre páginas.** El libro de cada materia lleva el mismo `view-transition-name` en
  el estante, el menú, la ficha y el cuaderno abierto (`transiciones.css`, hoja generada con
  `npm run gen:transiciones` a partir de los slugs validados).
- **Islas.** El JavaScript del navegador vive en `src/islands/` y solo mejora lo que ya funciona:
  filtros, botones y la ola del estante; el giro del libro de la ficha; el ornamento del título;
  las preferencias del pie. Los movimientos usan motores de resorte puros (`src/lib/resortes.ts`,
  `src/lib/giro.ts`) que se prueban sin navegador. Las islas solo escriben números formateados por
  ellas mismas en propiedades CSS y crean el DOM con `createElement` y `textContent`.
- **Reducir movimiento.** Se respeta la preferencia del sistema y además hay una opción del sitio
  (`src/islands/movimiento.ts`) que marca `<html>` y quita animaciones, transiciones y la ola.

## Página de unidad

- **Ruta.** `src/pages/materias/[materia]/[unidad]/index.astro` genera una página por archivo de
  la colección `unidades` (`/materias/<materia>/1-3/`). La pinta `PaginaUnidad.astro`, en el orden
  de la anatomía de una unidad: encabezado, la frase, la idea, la teoría (el MDX), los errores
  típicos, el papel, lo que hay que recordar, las tarjetas y las esquinas hacia la unidad anterior
  y la siguiente. Columna de lectura y, en escritorio, columna del margen.
- **Bloques del MDX.** `Esencial`, `Definicion`, `Formula`, `Figura`, `Margen`, `NotaAdhesiva` y
  `Resaltador`, en el registro cerrado. Validan sus props en el build; una prop desconocida
  detiene el build.
- **Anclas.** Un plugin del procesador (`src/integraciones/anclas-subtema.ts`) da a cada título
  que empieza con el número de un subtema el id de ese número (`1.3.2` → `#1-3-2`).
- **Modos de lectura.** Completo, Esencial y Repaso rápido. Cada sección declara en qué modos se
  ve (`data-modos`) y, en la teoría, Esencial deja los títulos y los bloques marcados `esencial`.
  La isla `src/islands/modos.ts` lee el modo guardado (`cuaderno:v1:modo`, `src/lib/modos.ts`),
  lo pone en `<html>`, muestra el selector y, al cambiar de modo, deja al lector en su sección.
  Todo el contenido está en el HTML: cambiar de modo no descarga nada. Para que aplicar el modo
  guardado no mueva lo que ya se ve, con JavaScript el cuerpo de la unidad espera invisible a la
  isla (con respaldo en CSS a los 1,5 s); sin JavaScript se ve todo en modo Completo.
- **Impresión.** Sin barra, menú, pie ni controles, y sin color de fondo.
- **Vista de desarrollo.** Con `npm run dev`, `/unidad-de-prueba` pinta la unidad de los tests con
  esta misma página; no existe en el build.

## Flujo del build

1. **Contenido.** Las colecciones (`materias`, `unidades`, `trabajos`) se validan con los esquemas
   de `src/lib/esquemas-contenido.ts`. Si algo es inválido, el build se detiene e indica el archivo
   y el campo. El MDX solo puede usar Markdown y los componentes registrados en
   `src/config/mdx.ts`. Un plugin del procesador de Markdown (`src/integraciones/mdx-cerrado.ts`)
   rechaza imports, exports, expresiones, HTML crudo y componentes sin registrar.
2. **Código C++.** El componente `Codigo` lee el archivo real de `cpp/` en el build y lo resalta
   con un tokenizador propio (`src/lib/tokenizador-cpp.ts`), que asigna clases en vez de estilos.
   Lo que se muestra es exactamente lo que se compila y se prueba.
3. **Diagramas de clases.** `Uml` genera un SVG desde la parte `uml` del `meta.json` de cada
   ejercicio (`src/lib/diagrama-clases.ts`), con título y descripción para lectores de pantalla.
4. **Estilos.** `src/styles/tokens.css` traduce `DESIGN.md` a variables CSS. Las fuentes son
   paquetes locales, en subconjunto latino y solo con los pesos que se usan.
5. **Salida.** Astro genera páginas HTML con la política de seguridad de contenido en un `<meta>`,
   con los hashes de sus propios scripts y estilos.

## Ejercicios de C++

Cada ejercicio vive en `cpp/<materia>/<unidad>/<ejercicio>/`. Su `meta.json` lista los archivos,
los casos de prueba y el diagrama de clases. `npm run check:cpp` (`scripts/check-cpp.ts`):

- compila solo los archivos que declara el `meta.json`, con todas las advertencias activadas y
  tratadas como errores (g++ o MSVC);
- ejecuta cada caso con su `N.entrada.txt` y compara la salida con `N.salida.txt`, con un tiempo
  máximo por ejecución;
- usa una carpeta temporal fuera del repositorio y llama al compilador sin shell, con argumentos
  fijos y desde una lista cerrada de compiladores;
- en el CI agrega los sanitizers de g++ (direcciones y comportamiento indefinido), que detectan
  fugas de memoria y accesos inválidos.

Un test lee las declaraciones del `.h` y las compara con el diagrama de clases, así el diagrama
no puede quedar desactualizado.

## Seguridad

El sitio no tiene servidor, cuentas ni formularios. Lo que se protege es al visitante y la
integridad de lo que se publica:

- **Solo recursos propios** y una política de seguridad de contenido estricta en cada página, sin
  excepciones `unsafe-*`. Tests sobre `dist/` comprueban que la política está antes de cualquier
  script y que ninguna página carga nada externo.
- **Sin construir HTML con texto en el navegador.** ESLint prohíbe las API que interpretan texto
  como HTML o como código. El HTML con datos se genera en el build, con escapado
  (`src/lib/escape.ts`).
- **Un único borde de validación** (`src/lib/validation.ts`) para toda entrada externa, con listas
  blancas y topes. Está listo para los simuladores, que todavía no existen.
- **Un único acceso al almacenamiento del navegador** (`src/lib/storage.ts`), con claves
  versionadas que se validan al leer. Hoy hay dos: la preferencia «Reducir movimiento»
  (`src/lib/preferencias.ts`) y el modo de lectura (`src/lib/modos.ts`)
  ([PRIVACY-INVENTORY.md](PRIVACY-INVENTORY.md)). El botón que las borra no se muestra si la
  página está dentro de un marco.
- **Controles de publicación:** `check:secrets` busca secretos en el repositorio y en `dist/`, y
  `check:publish` impide publicar datos pendientes de completar o cargas externas.
- **CI de solo lectura:** acciones fijadas por hash de commit, sin secretos y con las dependencias
  instaladas desde el lockfile y sin scripts de instalación.

## Cómo se prueba

| Orden                   | Qué cubre                                                                      |
| ----------------------- | ------------------------------------------------------------------------------ |
| `npm run verify`        | ESLint y Prettier, `astro check`, tests de Vitest y `check:cpp`.               |
| `npm run build:publish` | Build, `check:publish` y los tests de `tests/dist/` sobre el sitio construido. |
| `npm run check:secrets` | Secretos en archivos versionados y en `dist/`.                                 |

Los tests cubren los esquemas de contenido (con una unidad de ejemplo válida y otras inválidas),
las entradas hostiles del borde de validación, el almacenamiento ante valores manipulados, los
tokens frente a `DESIGN.md`, el contraste de cada par de colores, los componentes, los motores de
resorte y de giro, las hojas generadas, las reglas de seguridad de las islas, el tokenizador, el
diagrama de clases, las reglas de estilo del C++ y el propio workflow del CI. Sobre `dist/` se
comprueban además la política de seguridad, la ausencia de estilos en línea, el menú y las
preferencias ocultas sin JavaScript, que todo enlace interno lleve a un archivo existente y, en
cada unidad, las anclas de los subtemas, los ids únicos y el selector de modo nacido oculto. El CI corre todo lo anterior en cada push y pull request.

## Cómo se extiende

- **Un ejercicio de C++:** crear su carpeta en `cpp/` con los archivos, los casos y el `meta.json`.
  `check:cpp` y los tests lo encuentran solos.
- **Un componente para el MDX:** crearlo en `src/components/`, registrarlo en `src/config/mdx.ts`
  y en `src/components/mdx.ts`. Si no está en las dos listas, el build o los tipos fallan.
- **Una clave en el navegador:** definirla con su versión y su validador (como
  `src/lib/preferencias.ts`), leerla y escribirla solo con `src/lib/storage.ts`, y anotarla en el
  inventario de privacidad.
- **Una materia:** su JSON en `src/content/materias/`, su slug en `src/config/site.ts`, su portada
  en `src/assets/portadas/` (opcional) y `npm run gen:transiciones`. Un test avisa si la hoja
  generada queda desactualizada.

## Límites conocidos

- Los simuladores y el contenido de las unidades llegan después; hoy hay portada, fichas,
  cuaderno abierto y la página de unidad, todavía sin unidades publicadas.
- La transición entre páginas depende del navegador. Donde no se soporta, o si se cancela, la
  navegación es normal.
- El tokenizador y el lector de `.h` cubren el C++ del curso (C++11, clases y plantillas simples).
  No pretenden analizar C++ arbitrario.
- El alojamiento previsto (GitHub Pages) no permite cabeceras HTTP propias, así que la política de
  seguridad va en un `<meta>`, que no cubre todas las directivas.
