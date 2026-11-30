# Arquitectura

Cuaderno Vivo es un sitio estático hecho con [Astro](https://astro.build), TypeScript estricto y
MDX. Todo se genera en el build: el sitio publicado son archivos HTML, CSS y fuentes, sin
servidor ni servicios externos. Este documento describe lo que existe hoy (los cimientos); se
amplía a medida que llegan la portada, las unidades y los simuladores.

## Mapa de carpetas

```text
cpp/                  Ejercicios de C++: un .h, un .cpp, main.cpp, casos y meta.json por ejercicio
docs/                 Documentos públicos del proyecto
public/               Archivos que se copian tal cual al sitio (favicon)
scripts/              Comprobaciones que se corren con npm: C++, publicación y secretos
  lib/                Su lógica, en funciones puras que prueban los tests
src/
  components/         Componentes base (.astro): Cuaderno, Tarjeta, Boton, Codigo, Uml…
  config/             Configuración pública del sitio, tapas, registro de componentes MDX y contraste
  content/            Contenido validado por esquema (hoy, las materias en JSON)
  content.config.ts   Conecta las colecciones de contenido con sus esquemas
  dev/                Página de estilos, solo en desarrollo
  integraciones/      Extensiones del build: MDX cerrado y página de estilos
  islands/            El único JavaScript del navegador (mejora progresiva)
  layouts/            Base, Cerrado (fondo oscuro) y Abierto (papel)
  lib/                Lógica pura: esquemas, validación, almacenamiento, tokenizador de C++, UML…
  pages/              Rutas del sitio
  styles/             Tokens de diseño, estilos base y fuentes locales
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
  versionadas que se validan al leer. Hoy no se usa ninguna clave
  ([PRIVACY-INVENTORY.md](PRIVACY-INVENTORY.md)).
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
tokens frente a `DESIGN.md`, el contraste de cada par de colores, los componentes, el tokenizador,
el diagrama de clases, las reglas de estilo del C++ y el propio workflow del CI. El CI corre todo
lo anterior en cada push y pull request.

## Cómo se extiende

- **Un ejercicio de C++:** crear su carpeta en `cpp/` con los archivos, los casos y el `meta.json`.
  `check:cpp` y los tests lo encuentran solos.
- **Un componente para el MDX:** crearlo en `src/components/`, registrarlo en `src/config/mdx.ts`
  y en `src/components/mdx.ts`. Si no está en las dos listas, el build o los tipos fallan.
- **Una clave en el navegador:** definirla en `src/lib/storage.ts` con su versión y su validador, y
  anotarla en el inventario de privacidad.

## Límites conocidos

- Hoy solo hay una página mínima; la portada, las unidades y los simuladores llegan después.
- El tokenizador y el lector de `.h` cubren el C++ del curso (C++11, clases y plantillas simples).
  No pretenden analizar C++ arbitrario.
- El alojamiento previsto (GitHub Pages) no permite cabeceras HTTP propias, así que la política de
  seguridad va en un `<meta>`, que no cubre todas las directivas.
