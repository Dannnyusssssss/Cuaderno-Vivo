# Cuaderno Vivo

Mis materias de la universidad como cuadernos interactivos: apuntes, simuladores que muestran
paso a paso lo que pasa en memoria y ejercicios de C++ y de R que se ejecutan y comprueban de
verdad. El primer cuaderno es **Estructura de Datos**, desde cero hasta nivel de examen; el segundo,
**Estadística**, tiene publicado el primer parcial.

Es un sitio estático: no tiene servidor, cuentas, formularios ni analítica, y solo carga recursos
propios. Está publicado en GitHub Pages: <https://dannnyusssssss.github.io/Cuaderno-Vivo/>.

> **Estado:** en construcción. Hoy están la portada, las fichas de materia, el cuaderno abierto, la
> página de unidad con sus modos de lectura, el simulador de memoria, el árbol de llamadas
> (Fibonacci y cambio de monedas), las Torres de Hanói, la pila de expresiones (conversión a
> postfija y prefija, evaluación y paréntesis), los bloques de ordenación paso a paso (barras,
> cubetas y cintas de mezcla), la tira de búsqueda secuencial y binaria, la tabla hash
> (encadenamiento y sondeo lineal), los árboles (ABB, AVL, B y B+), los grafos (matriz y lista de
> adyacencia, BFS, DFS, Dijkstra y bipartito, con un editor para armar el tuyo), el bloque de código
> completo (pestañas por archivo, notación `*(a + i)` o `a[i]`, copiar y descargar), el diagrama de
> clases y la práctica (problemas de Parsons, huecos en tres niveles, quiz, trazas a mano corregidas
> al instante y «Encuentra el bug»), el repaso (preguntas, tarjetas en tres cajas, hojas para
> imprimir y simulacros por parcial), el avance en el mapa del sílabo, la galería de trabajos,
> todavía vacía, y las páginas de privacidad, términos y créditos, además de la tubería que compila
> y prueba el C++. De Estructura de Datos están publicadas la Unidad 0 (antes de empezar:
> compilación, memoria, punteros, clases y diagramas de clases) y las unidades 1.1 Tipos de datos
> abstractos, 1.2 Recursividad, 1.3 Listas, 1.4 Pilas, 1.5 Colas, 2.1 Ordenación interna, 2.2
> Ordenación externa, 2.3 Búsqueda, 2.4 Árboles, 2.5 Grafos, 3.1 Metodologías de solución
> algorítmica y 3.2 Técnicas de análisis de algoritmos, con sus 52 programas en C++. Cada uno de los
> tres parciales tiene su hoja para imprimir y su simulacro. De Estadística están publicadas la 1.1
> Análisis exploratorio de datos y la 1.2 Teoría de probabilidad, con 36 ejercicios en R, fórmulas en
> MathML, gráficos en SVG, una calculadora descriptiva, un explorador de distribuciones, el repaso y
> la hoja del primer parcial.

## Requisitos

- **Node.js 26.13.1** (la versión exacta está en `.nvmrc`) y npm.
- **Para los ejercicios de C++** (opcional si no se tocan): g++ (en Windows, MinGW-w64) o MSVC
  (`cl`, desde «Developer PowerShell for VS»).
- **Para los ejercicios de R** (opcional si no se tocan): R 4.6 con el paquete `psych`. En Windows,
  `check:r` encuentra la instalación por defecto; en otro lugar, usa el `Rscript` del PATH o el de la
  variable `RSCRIPT`.

## Cómo correrlo

```sh
npm ci          # instala las versiones exactas del lockfile, sin scripts de instalación
npm run dev     # servidor de desarrollo en http://localhost:4321/Cuaderno-Vivo/
```

Con `npm run dev` también existe una página de estilos en `/Cuaderno-Vivo/estilos`, con los
colores, las tipografías y los componentes base. Esa página no se incluye en el build.

| Orden                   | Qué hace                                                                              |
| ----------------------- | ------------------------------------------------------------------------------------- |
| `npm run build`         | Genera el sitio estático en `dist/`.                                                  |
| `npm run preview`       | Sirve `dist/` en local para revisarlo.                                                |
| `npm run verify`        | Lint y formato, comprobación de tipos, tests y compilación y casos del C++.           |
| `npm run build:publish` | Build y controles de publicación: sin datos pendientes ni cargas externas en `dist/`. |
| `npm run check:cpp`     | Compila cada ejercicio de `cpp/` sin warnings y corre sus casos de prueba.            |
| `npm run check:r`       | Corre cada ejercicio de `r/`, compara su salida y contrasta los cálculos con R.       |
| `npm run check:secrets` | Busca secretos en los archivos del repositorio y en `dist/`.                          |

Cada push y cada pull request pasan por la misma verificación en el CI
(`.github/workflows/verify.yml`), que además compila el C++ con los sanitizers de g++ para
detectar fugas de memoria y comportamiento indefinido. `check:r` no corre en el CI: se corre en local
antes de publicar cambios en Estadística. En un push a `main` que pasa todo, un
segundo job publica en GitHub Pages ese mismo `dist/` ya verificado; nada se publica desde otras
ramas ni desde pull requests.

## Qué guarda

El sitio no usa cookies ni recolecta datos. Solo guarda en tu navegador, si las usas, tres
preferencias y tu repaso: «Reducir movimiento» (clave `cuaderno:v1:movimiento`), el modo de lectura de las
unidades (clave `cuaderno:v1:modo`), la notación del código, `*(a + i)` o `a[i]` (clave
`cuaderno:v1:notacion`), en qué caja está cada tarjeta de repaso (clave
`cuaderno:v1:tarjetas:<materia>`), qué unidades marcaste como estudiadas (clave
`cuaderno:v1:progreso:<materia>`) y qué preguntas acertaste en tu último intento de cada simulacro
(clave `cuaderno:v1:simulacro:<materia>:<parcial>`), nunca lo que escribiste. Se borran con el botón
«Borrar datos guardados en este navegador» del pie de página. El detalle está en
[docs/PRIVACY-INVENTORY.md](docs/PRIVACY-INVENTORY.md).

## Más información

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): cómo está hecho el proyecto.
- [DESIGN.md](DESIGN.md): sistema de diseño (colores, tipografías, componentes y movimiento).
- [docs/LICENSES.md](docs/LICENSES.md): dependencias y fuentes de terceros, con su licencia.

## Licencia

Todos los derechos reservados. Titular: Danny Sivinta. El código C++, los scripts de R y los datos CSV
de los ejercicios se pueden descargar y modificar para estudio personal, sin redistribuirlos. Ver
[LICENSE](LICENSE). Los componentes de terceros conservan sus propias licencias
([docs/LICENSES.md](docs/LICENSES.md)).
