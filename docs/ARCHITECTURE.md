# Arquitectura

Cuaderno Vivo es un sitio estático hecho con [Astro](https://astro.build), TypeScript estricto y
MDX. Todo se genera en el build: el sitio publicado son archivos HTML, CSS, imágenes, fuentes y
unos pocos scripts pequeños, sin servidor ni servicios externos. Este documento describe lo que
existe hoy (cimientos, portada, fichas de materia, cuaderno abierto, página de unidad, repaso, trabajos,
páginas legales, navegación, simulador de memoria, bloque de código y práctica); se amplía a medida que llegan las unidades.

## Mapa de carpetas

```text
cpp/                  Ejercicios de C++: un .h y un .cpp por clase (o por grupo de funciones), main.cpp, casos y meta.json por ejercicio (y, si se
                      practica con huecos o con «Encuentra el bug», <archivo>.huecos y <archivo>.bug o .bug2, que no se compilan ni se publican)
r/                    Ejercicios de R de Estadística: script.R, su salida exacta, meta.json y los CSV que lee; cada unidad con datos sintéticos
                      tiene en _datos/ el generador con su semilla
docs/                 Documentos públicos del proyecto
public/               Archivos que se copian tal cual al sitio (favicon e imagen de vista previa al compartir)
scripts/              Comprobaciones que se corren con npm (C++, R, publicación, secretos) y generadores de CSS
  lib/                Su lógica, en funciones puras que prueban los tests
src/
  assets/portadas/    Portadas ilustradas de cada materia (1200 × 1800; el build genera WebP)
  components/         Componentes (.astro): Libro, Estante, Navegacion, Pie, Pestana, PaginaUnidad, bloques del MDX…
  config/             Configuración pública del sitio, tapas, movimiento, registro MDX, contraste, claves guardadas, créditos e imagen para compartir
  content/            Contenido validado por esquema: las materias en JSON, las unidades en MDX y los simulacros en YAML
  content.config.ts   Conecta las colecciones de contenido con sus esquemas
  dev/                Página de estilos, unidad de prueba y prototipos, solo en desarrollo
  engines/            Motores puros de los simuladores (memoria, árbol de llamadas, Torres de Hanói, pila de expresiones; ordenación, cubetas, mezcla en archivos, búsqueda y tabla hash; ABB, AVL, árbol B y B+; grafos: representación, BFS, DFS, Dijkstra y bipartito; cambio de monedas, mochila y reinas; crecimiento y recurrencias), modelos de listas, pilas y colas, sus escenarios y las trazas a mano (registros cerrados)
  explicaciones/      Explicaciones de los Estudios de código y de diagrama, por tramos (registro cerrado, en estudio/)
  integraciones/      Extensiones del build: MDX cerrado, anclas, claves por subtema, color de los bloques de código del Markdown, precarga de los modos y páginas de desarrollo
  islands/            El único JavaScript del navegador (mejora progresiva)
  layouts/            Base, Cerrado (fondo oscuro) y Abierto (papel)
  lib/                Lógica pura: esquemas, validación, almacenamiento, tokenizador de C++, UML…
  pages/              Rutas del sitio: portada, ficha, cuaderno abierto, unidades, repaso, trabajos, páginas legales, 404 y descargas de los ejercicios
  styles/             Tokens de diseño, estilos base, fuentes locales y hojas generadas
tests/                Tests de Vitest; tests/dist/ revisa el sitio ya construido
.github/workflows/    Verificación en el CI y despliegue a GitHub Pages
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
- **Estudiado.** Al final de cada unidad, `Estudiado.astro` es un botón que el lector marca a mano.
  El mapa del sílabo dice entonces, en cada parada, «Estudiada» o «Por estudiar», y arriba cuántas
  van y cuál es la primera que falta; no hay puntos, medallas ni rachas. Las reglas viven en
  `src/lib/estudiadas.ts` y las dos partes las monta `src/islands/estudiadas.ts`, que vuelve a leer
  lo guardado al borrar los datos desde el pie, si cambia en otra pestaña y al volver atrás. Sin
  JavaScript, el botón y los avisos del mapa no aparecen.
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
- **Giro del libro.** El libro de la ficha gira al arrastrarlo, al pulsarlo (un paso) o con dos
  botones que solo se ven cuando reciben el foco del teclado; guardan su sitio para que la página
  no se mueva.
- **Reducir movimiento.** Se respeta la preferencia del sistema y además hay una opción del sitio
  (`src/islands/movimiento.ts`) que marca `<html>` y quita animaciones, transiciones y la ola.

## Repaso

- **Ruta.** `src/pages/materias/[materia]/repaso/index.astro` genera una página por materia abierta
  con unidades publicadas (la enlaza el cuaderno abierto). No tiene contenido propio:
  `src/lib/repaso.ts` junta, en el orden del sílabo, el quiz y las tarjetas de cada unidad.
- **Preguntas.** `PreguntasRepaso.astro` las pinta en un acordeón de `<details>` nativos: unidad,
  pregunta con sus opciones y, plegada aparte, la respuesta con su porqué. No usa JavaScript. La
  trama de semitono del fondo son degradados en CSS.
- **Tarjetas.** `MazoTarjetas.astro` trae la lista completa, que es lo que se lee sin JavaScript, y
  el mazo, que la sustituye cuando lo hay. La isla `src/islands/mazo.ts` toma los textos de esa
  lista; si no carga, vuelve la lista. Las reglas viven en `src/lib/tarjetas.ts`: «Lo sé» sube la
  tarjeta una caja (hasta la 3) y «Repasar» la devuelve a la 1 y la trae de vuelta en la misma
  ronda. Una ronda tiene hasta 12 tarjetas: primero la caja 1, después las no vistas, la 2 y la 3.
- **Qué se guarda.** Tres listas de identificadores, una por caja, en
  `cuaderno:v1:tarjetas:<materia>`. El identificador sale de la unidad y la pregunta, así que
  agregar o reordenar tarjetas no mueve las demás; si cambia la pregunta, vuelve a «sin ver». Antes
  de cada cambio se vuelve a leer, para no revivir lo que se acaba de borrar ni pisar otra pestaña;
  al volver atrás también: si se borró todo, la ronda empieza de nuevo.

- **Hojas por parcial.** `src/pages/materias/[materia]/repaso/parcial-[parcial]/index.astro` genera,
  con `HojaParcial.astro`, una hoja por parcial con unidades publicadas; el parcial es el primer número de la unidad y la
  Unidad 0 no entra en ninguno (`src/lib/hoja-parcial.ts`). Trae la frase y lo que hay que recordar
  de cada unidad y, después, su código núcleo con `*(a + i)`; debajo de cada tramo, las líneas que
  cambian junto a su forma con `a[i]`. No usa JavaScript propio. Al imprimir, el código empieza en
  una página aparte y va en dos columnas, en tinta y sin fondos. El repaso y el cuaderno abierto
  las enlazan. La de Estadística (`src/pages/materias/estadistica/repaso/parcial-[parcial]/`) usa el
  mismo componente y, en lugar del código, lleva las fórmulas y las funciones de R de cada unidad.
- **Simulacros.** `src/pages/materias/[materia]/repaso/simulacro-[parcial]/index.astro` genera uno por
  cada archivo de la colección `simulacros` (`src/content/simulacros/<materia>/parcial-<n>.yaml`):
  10 preguntas de teoría, 4 trazas y 2 códigos a completar, de las unidades de ese parcial. El
  esquema exige esas cantidades y que cada pregunta sea de su parcial. La respuesta de cada traza
  no está escrita: la calcula el motor en el build (`src/engines/trazas/simulacros.ts`). El código a
  completar tiene que ser, sin sus huecos, un tramo exacto del archivo que se compila
  (`src/lib/simulacros-build.ts`); si algo no cuadra, el build falla.
- **Corrección.** Sin JavaScript se leen las preguntas y cada una trae «Ver la respuesta». Con
  JavaScript, las respuestas esperan a «Corregir el simulacro»; la isla
  (`src/islands/simulacro.ts`) avisa de lo que falta, corrige las 16 con las mismas funciones que la
  práctica (`src/lib/practica.ts`) y muestra el resultado por pregunta y por unidad. El
  temporizador es opcional, avisa y no cierra nada. Solo se guarda el último intento: dos listas de
  identificadores, acertadas y falladas, en `cuaderno:v1:simulacro:<materia>:<parcial>`
  (`src/lib/simulacro.ts`). Si cambia alguna pregunta, ese intento ya no se muestra. Al imprimir
  queda un examen en papel, sin respuestas.

## Estadística

- **Contenido.** Las unidades son MDX en `src/content/estadistica/unidades/`, en su propia colección
  (`unidadesEstadistica`) y con su propio esquema (`src/lib/estadistica/esquema-unidad.ts`):
  funciones de R, fórmulas y ejercicios propuestos con tres pistas en lugar de lo propio de C++.
  `src/lib/unidades-publicadas.ts` une las dos colecciones para la portada, la ficha, el índice y el
  menú. La página de cada unidad la pinta la misma `PaginaUnidad.astro`, que recibe esas partes por
  ranuras.
- **Ejercicios de R.** El código que se muestra y se descarga es el archivo de `r/` que
  `npm run check:r` ejecuta con los warnings convertidos en errores. Ese control exige que la salida
  sea la guardada y que cada CSV sea el que produce su generador con semilla, y rechaza los scripts que usan
  la red, el sistema o paquetes fuera de la lista.
- **Números de la teoría.** Un test compara cada decimal escrito en una unidad con las salidas de R de
  sus ejercicios, y los datos de los gráficos de la 1.1 con sus CSV.
- **Cálculo.** `src/engines/estadistica/` calcula en TypeScript las medidas descriptivas y las
  distribuciones de la unidad 1, más la t de Student, la χ² y la F de la unidad 2. `check:r` lo
  contrasta con R en miles de casos, con error relativo también en las colas lejanas de estas tres.
- **Bloques vivos.** `CalculadoraDescriptiva.astro` resume los datos del lector y
  `ExploradorDistribuciones.astro` dibuja las barras o el área bajo la curva de siete distribuciones.
  La lógica es pura (`calculadora.ts` y `explorador.ts` en `src/lib/estadistica/`) y la usan el build
  y la isla: sin JavaScript se lee el ejemplo. Lo que se escribe pasa por una lista blanca con topes,
  se pinta con `textContent` y `createElementNS`, y no se guarda. Los dos muestran la llamada de R
  equivalente, que `check:r` también evalúa.
- **Fórmulas y gráficos.** `Mat.astro` convierte una sintaxis corta en MathML con etiquetas de una
  lista cerrada, y los gráficos de `src/components/estadistica/graficos/` son SVG del build, cada uno
  con su nombre accesible y su tabla de datos. Ninguno usa librerías.

## Trabajos

- **Rutas.** `src/pages/trabajos/index.astro` es la galería y `src/pages/trabajos/[trabajo]/index.astro`
  genera una ficha por archivo de `src/content/trabajos/`. Todavía no hay ninguno: la galería lo
  dice y enlaza el estante. La enlazan la portada y el pie.
- **Datos.** Cada trabajo es un `.md` con solo frontmatter (título, materia, fecha, descripción, qué
  se aprendió y hasta 5 enlaces `https`). `src/lib/trabajos.ts` los ordena del más reciente al más
  antiguo y detiene el build si el nombre del archivo no sirve como ruta o si hay texto fuera del
  frontmatter, que la ficha no mostraría.
- **Componentes.** `GaleriaTrabajos.astro` y `FichaTrabajo.astro` reciben los datos ya listos, así
  que los tests los pintan con trabajos de ejemplo. El color sale de la tapa de la materia
  (`data-tapa`). El filtro sale con trabajos de dos materias o más; lo mueve
  `src/islands/trabajos.ts`, no se guarda y sin JavaScript se ven todas las tarjetas.

## Página de unidad

- **Ruta.** `src/pages/materias/[materia]/[unidad]/index.astro` genera una página por archivo de
  la colección `unidades` (`/materias/<materia>/1-3/`). La pinta `PaginaUnidad.astro`, en el orden
  de la anatomía de una unidad: encabezado, la frase, la idea, la teoría (el MDX), los errores
  típicos, el papel, la práctica, lo que hay que recordar, las tarjetas y las esquinas hacia la unidad anterior
  y la siguiente. Columna de lectura y, en escritorio, columna del margen.
- **Ancho y navegación.** Hay un solo índice de subtemas: bajo el encabezado en pantallas
  estrechas y, desde 80rem, en una columna fija (`sticky`) a la izquierda de una rejilla de dos
  columnas; por debajo de 80rem, un enlace fijo «Subtemas ↑» lleva a él. Bajo los subtemas lista
  las secciones fijas de la unidad (errores típicos, papel, práctica, recordar y tarjetas), con
  los modos de lectura de cada sección tomados de una sola fuente (`src/lib/secciones-unidad.ts`),
  y al pie una fila con la unidad anterior, el índice del cuaderno y la siguiente. La isla
  `src/islands/avance-indice.ts` sigue también esas secciones, pero solo cuenta como vistos los
  subtemas, y mantiene a la vista la entrada actual cuando la columna fija se desplaza por dentro.
  Los títulos de subtema reciben `tabindex="-1"` (plugin de anclas) para que el foco caiga en
  ellos al saltar, y `scroll-padding` en `base.css` deja aire arriba y evita que el enlace fijo
  tape el foco. El código completo, el simulador y «línea por línea» ocupan todo el ancho del
  contenido; en el simulador, las líneas largas se parten con sangría colgante (`data-sangria`,
  `codigo.css`). La rejilla, los anchos y los enlaces van con CSS, sin JavaScript.
- **Bloques del MDX.** `Esencial`, `Definicion`, `Formula`, `Figura`, `Margen`, `NotaAdhesiva`,
  `Resaltador`, `SimuladorMemoria`, `BloqueCodigo`, `Estudio`, `Uml`, `Clave`, `Critico`,
  `PrimeraVictoria`, `AntesDelTeclado`, `ArbolLlamadas`, `ArbolCambio`, `Hanoi`, `PilaExpresiones`,
  `BarrasOrdenacion`, `Cubetas`, `CintasMezcla`, `TiraBusqueda`, `CasillasHash`,
  `ArbolBinario`, `ArbolMultivia` y `GrafoVivo`, en el registro cerrado. Validan sus props en el
  build; una prop desconocida detiene el build. Los bloques vivos
  y el código completo aceptan `esencial`, como los demás, para verse también en el modo Esencial;
  un test del sitio construido comprueba que cada subtema de una unidad tiene al menos un bloque
  esencial entre los hijos directos de la teoría (los que el modo Esencial deja a la vista).
- **Unidades.** Cada unidad es un archivo `src/content/unidades/<materia>/<archivo>.mdx` (la
  Unidad 0 de Estructura de Datos es `00-bases.mdx`): la anatomía en el frontmatter y la teoría
  en el cuerpo. Existir en la colección es estar publicada: el índice del cuaderno abierto la
  enlaza, y la portada también si está entre las tres últimas revisadas («Últimas unidades
  agregadas»).
- **Simulador de memoria.** `src/engines/memoria.ts` convierte un escenario (operaciones ligadas a
  líneas de código) en la lista completa de pasos, cada uno con la pila, el heap, la línea activa,
  la explicación y los avisos (liberado, colgante, fuga, doble liberación). En la pila distingue
  variables simples, objetos con sus campos (su destructor corre al salir de su ámbito, en orden
  inverso, y una copia sin constructor de copia propio es campo a campo) y referencias, que no
  tienen dirección propia y se dibujan como «a es x». En la recursión, una llamada puede traer su
  etiqueta («factorial(3)») y la línea a la que vuelve; `devolver` muestra «↩ devuelve» en el marco
  y `volver` lleva ese valor a una variable de quien llamó, que el paso marca como recibida. Desde
  cinco marcos, los que esperan se dibujan en una línea (`src/lib/dibujo-memoria.ts`, compartido
  por el build y la isla). Un objeto de la pila puede llevar un arreglo estático (`int datos[5]` de
  una pila o una cola con arreglo): ocupa 4 bytes por celda dentro del objeto, se escribe y se lee
  por índice, y su vista (pila, cola o circular) hace que el motor calcule en cada paso los
  marcadores (`tope`, `frente`, `fin`), las celdas que quedan fuera de la estructura y las notas que
  lo dicen por escrito; escribir más allá de la última celda no escribe y deja un aviso de
  desbordamiento. Un método recibe `this` con la dirección de un objeto de la pila y lee o escribe
  sus campos a través de él (`primero = nuevo;` dentro de `insertarInicio` es
  `this->primero = nuevo;`): así el código que se muestra es el del `.cpp` de la clase, con el
  objeto en el marco de quien llama. Como en C++, dentro del método un nombre que no es local se
  busca entre los campos del objeto de `this` (`ultimo->setSig(nuevo);`); también las celdas de
  un arreglo miembro (`*(datos + tope) = valor;` dentro de `apilar`), y en un método `const`
  esos campos se leen pero no se cambian. Las flechas de un bloque del heap a otro que está más arriba
  (`ant` de una lista doble, la vuelta de una circular) entran más abajo en la cabecera y por un
  carril más afuera, para no enredarse con las que bajan; su geometría es una función pura (`trazoDeFlecha`) con tests. Un
  test guarda la huella de los pasos de cada escenario publicado: si el motor crece, los
  publicados no cambian. Factorial y potencia tienen sus constructores con topes en
  `src/engines/escenarios/recursion.ts`, atados a las líneas del ejercicio real de la 1.2, junto
  con la trampa de olvidar el caso base. «Tus datos» de una variante puede dar un rango para todos
  los valores o un nombre y un rango por valor (potencia: base y exponente); el rótulo y la
  validación están en `src/lib/tus-datos.ts`, que usa el borde de `src/lib/validation.ts`. Es lógica pura y
  determinista, con topes: un escenario inválido se rechaza antes de generar nada. Los escenarios
  salen de un registro cerrado (`src/engines/escenarios/`). `SimuladorMemoria.astro` genera en el
  build las dos caras del bloque: la que se lee sin JavaScript (estado inicial, del error y final
  de cada variante, con `DibujoMemoria.astro`, y el código entero) y la viva (controles arriba,
  dibujo del paso 1 y código en una caja con tope de alto). El CSS elige la cara: con
  `@media (scripting: enabled)` la viva se ve desde el principio, inactiva, así el bloque no
  cambia de alto cuando llega la isla `src/islands/simulador-memoria.ts`. La isla se descarga
  cuando el simulador entra en pantalla (`src/lib/cargar-isla.ts`: si no llega, vuelve la cara
  estática), da vida a los controles, hace que la caja del código siga la línea activa sin mover
  la página y nunca arranca sola. En la vista enfocada, los tramos de relleno de cada escenario
  (lectura de datos con `leerEntero`, validados en el build por `src/lib/relleno.ts`) colapsan en
  una línea resumen; «Código completo» los muestra. Algunos escenarios traen pausas de predicción
  (`src/engines/escenarios/pausas.ts`, validadas en el build por `src/lib/pausas.ts`): al avanzar
  de a un paso hacia la línea de una pausa, la isla pregunta qué pasará en la memoria, con tres
  opciones y su porqué, antes de mostrar el paso; se puede responder, saltar o apagar las pausas
  (nada se guarda). Sin JavaScript, las preguntas se leen con sus opciones y la respuesta plegada.
- **Árbol de llamadas y Torres de Hanói.** `src/engines/arbol-llamadas.ts` genera todas las llamadas
  de fib(n) recursivo (n de 1 a 6), con las repetidas marcadas, los pasos (cada llamada entra y,
  tras sus hijos, vuelve) y la geometría del dibujo en dos orientaciones; `src/engines/hanoi.ts`,
  los 2ⁿ − 1 movimientos (de 1 a 4 discos) con la pila de llamadas de cada uno. Los dos validan
  su entrada con lista blanca y tope. `ArbolLlamadas.astro` y `Hanoi.astro` pintan en el build las
  dos caras, como el simulador: la viva en el paso 0 con los controles inactivos y la estática
  (el árbol terminado; el inicio, el final y la lista de movimientos). Sus islas
  (`src/islands/arbol-llamadas.ts`, `src/islands/hanoi.ts`) comparten los controles de
  `src/islands/controles-recursion.ts` (paso a paso, reproducir, flechas y «tus datos», validados
  con `validarEnteroEnRango`) y pintan con las mismas clases (`src/styles/recursion.css`).
- **Árbol de llamadas del cambio de monedas.** `src/engines/arbol-cambio.ts` genera el árbol de c(m)
  (la menor cantidad de monedas que pagan m) en tres formas: todas las llamadas, con tabla y con
  poda, para dos conjuntos fijos de monedas cuyos montos caben en 25 llamadas y 7 columnas. Los métodos
  (voraz, tabla y cuentas de llamadas) están en `src/engines/cambio-monedas.ts`, que también usa el
  simulador de memoria.
  `ArbolCambio.astro` y su isla (`src/islands/arbol-cambio.ts`) pintan la misma lista de piezas en
  las dos caras; cada cara lleva su leyenda, y la estática suma la tabla de c(0) a c(m).
  `src/lib/eleccion-cambio.ts` separa lo aplicado de lo que marcan los selectores sin confirmar, para
  que los controles no contradigan al dibujo; los dos selectores se validan con
  `validarConjuntoMonedas` y `validarMontoCambio`. Sus estilos propios van en
  `src/styles/arbol-cambio.css`.
- **Pila de expresiones.** `src/engines/expresiones.ts` convierte una infija a postfija o a
  prefija (leyéndola de derecha a izquierda, con los paréntesis cambiados, e invirtiendo la
  salida), evalúa una postfija con enteros como en C++ (la división trunca; dividir entre cero
  detiene la evaluación con su porqué) y comprueba paréntesis `()`, `[]` y `{}`, símbolo a símbolo,
  con la pila y la salida de cada paso. Es la única entrada de texto libre del sitio, así que pasa
  primero por el borde de `src/lib/validation.ts` (tipo, largo máximo antes de recorrer nada y lista
  blanca de caracteres por modo; los signos tipográficos se rechazan diciendo qué tecla usar y los
  caracteres invisibles se nombran por su código) y después por un tokenizador propio que recorre
  carácter por carácter, sin expresiones regulares sobre el texto, con topes de símbolos,
  profundidad, valor y pasos. Las cuentas las hace un `switch`: nunca se evalúa texto como código.
  `PilaExpresiones.astro` pinta las dos caras (la viva en el paso 0, con todas las filas de la
  tabla: las que faltan llevan su texto oculto y la tabla no cambia de alto al avanzar; la estática,
  la tabla terminada con su resultado) y su isla (`src/islands/pila-expresiones.ts`) usa los mismos
  controles que el árbol y Hanói. Lo escrito no se guarda ni va a la URL. Los tests incluyen
  entradas hostiles, un fuzz determinista que compara contra un evaluador de referencia y un tope
  de tiempo con las entradas más largas.
- **Ordenación y búsqueda.** Cinco motores puros generan todos los pasos de cada algoritmo, con el
  estado entero en cada uno: `src/engines/ordenacion.ts` (intercambio, burbuja, quicksort y
  shellsort: el arreglo, la línea del programa por su nombre, qué se compara, qué se movió, qué ya
  quedó fijo, los marcadores, las variables, y el tramo y el pivote o el salto y el hueco),
  `src/engines/cubetas.ts` (distribución y radix, con las diez cubetas como colas),
  `src/engines/mezcla.ts` (mezcla directa y natural con tres archivos, F, F1 y F2: cada cinta
  partida en los tramos que el programa va a leer, la celda que se lee, la que se escribe y el
  tramo abierto, y la pasada),
  `src/engines/busqueda.ts` (secuencial y binaria, con el estado de cada celda y los marcadores
  `izq`, `med` y `der`) y `src/engines/hash.ts` (encadenamiento y sondeo lineal: la tabla entera,
  la casilla del paso y dónde se encontró la clave). Cada motor exporta sus topes y sus ejemplos y
  se defiende de una entrada fuera de ellos con su propio error; el texto que escribe el lector
  pasa antes por `src/lib/validation.ts` con esos topes (`validarListaEnteros`,
  `validarEnteroConSigno` para el número que se busca y `validarTamanoTabla` para el tamaño de la
  tabla, una lista blanca). Los mensajes son texto: la isla los pinta con `textContent`. Los tests
  fijan, para cada ejemplo, la cantidad de pasos y el arreglo final, y comprueban invariantes en
  todos los pasos (salvo a mitad de un intercambio, el arreglo es una permutación de la entrada, y termina ordenado; los
  marcadores no se salen más de un lugar del arreglo, la binaria no pasa de ⌈log₂(n + 1)⌉ comparaciones).
  `BarrasOrdenacion.astro` (intercambio, burbuja, quicksort o shellsort) y `Cubetas.astro`
  (distribución o radix) pintan en el build las dos caras, como Hanói: la viva en el paso 0 del
  ejemplo, con los controles, «Tus datos» y los ejemplos inactivos hasta montar, y la estática con
  el arreglo inicial y el final. La parte común (controles, cuenta, mensaje y línea de código) está
  en `ControlesOrdenacion.astro`, y las escenas en `EscenaBarras.astro` y `EscenaCubetas.astro`.
  Qué se dibuja en cada paso (estado de cada barra o celda, marcadores en filas fijas, la línea del
  pivote, el grupo de shellsort, el dígito de radix) lo decide `src/lib/vista-ordenacion.ts`, que
  usan el build y la isla (`src/islands/ordenacion.ts`); las alturas van en 51 escalones con
  atributos y reglas de `src/styles/ordenacion.css`, sin estilos en línea. Bajo el mensaje se ve la
  línea de `Ordenamiento.cpp` que corre: `src/lib/lineas-ordenamiento.ts` busca en el build, dentro
  del método de cada algoritmo, el código de cada nombre de línea del motor (si el archivo cambia y
  una línea deja de aparecer exactamente donde se espera, el build se detiene) y deja todas en un
  `<template>` inerte con su número y sus dos notaciones; la isla copia la del paso, sin armar HTML
  con texto. Lo que escribe el lector pasa por `validarListaEnteros` con los topes del motor.
  `CintasMezcla.astro` (mezcla directa o natural) sigue el mismo patrón con su escena,
  `EscenaCintas.astro`: una fila por archivo (F1, F2 y F), cada tramo una caja que no se parte, el
  tramo que se escribe con filete discontinuo y las celdas por llenar punteadas desde el principio;
  el dibujo es `aria-hidden` y cada cinta se describe en texto oculto a la vista. Su cara estática
  muestra F al empezar y al terminar, con el número de pasadas. `src/lib/vista-mezcla.ts` decide el
  estado de cada celda y la línea de variables (qué lee o escribe cada archivo);
  `src/lib/lineas-mezcla.ts` busca la línea de `Mezcla.cpp` de cada paso dentro del método que corre
  (la pasada, el reparto o la mezcla), con la misma regla de detener el build. Su isla,
  `src/islands/mezcla.ts`, comparte con la de ordenación las piezas de
  `src/islands/comun-ordenacion.ts` (enganches del build, línea de código y ejemplos). La escena
  reserva su alto con consultas de contenedor: al avanzar, lo de abajo no se mueve, y a 320 px el
  tramo de ocho celdas cabe con la columna de nombres y las celdas más angostas.
  `TiraBusqueda.astro` (búsqueda secuencial o binaria) reutiliza la tira de las cubetas en su
  escena, `EscenaTira.astro`: bajo cada celda, su índice y una marca en dos renglones reservados
  («↑ i»; «↑» y «izq/med/der»; «✓ encontrado»), que no se leen porque la tira se describe en su
  `aria-label`. Sus controles piden además el número que se busca, en un segundo campo; cada
  campo pasa por su validador (`validarListaEnteros` y `validarEnteroConSigno` con los topes del
  motor, reunidos en `validarDatosBusqueda`, que dice cuál falló) y el que falla queda marcado con
  `aria-invalid`. Al montarse, la isla vuelve a escribir en los campos el ejemplo que pinta, por si el
  navegador restauró otros valores al recargar. Si la lista no estaba ordenada, la binaria
  avisa que busca en una copia ordenada. `src/lib/vista-busqueda.ts` decide el estado de cada
  celda, las marcas y la línea de variables, que cuenta las comparaciones;
  `src/lib/lineas-busqueda.ts` busca la línea de `Busqueda.cpp` de cada paso dentro del método de
  su algoritmo, con la misma regla de detener el build. Su isla es `src/islands/busqueda.ts`.
  `CasillasHash.astro` (tabla hash por encadenamiento o por sondeo lineal; no se llama como la
  clase de C++ que dibuja) pinta en `EscenaHash.astro` una fila por casilla, siempre todas: los
  nodos unidos por flechas y `NULL`, o la clave sola o «libre», con la prueba escrita a la derecha
  de las casillas ya probadas. Sus controles suman el tamaño m en un selector, validado con
  `validarTamanoTabla` contra la lista blanca del motor, y la clave que se busca. El motor
  (`src/engines/hash.ts`) da en cada paso la línea que corre, el nodo o la clave del paso y las
  casillas ya probadas; `src/lib/vista-hash.ts` decide el estado de cada casilla, las notas y la
  línea de variables con el factor de carga, y `src/lib/lineas-hash.ts` busca cada línea en
  `TablaHash.cpp` o `TablaLineal.cpp` dentro de su método (si el mismo código se repite, por la
  línea de encima), con la misma regla de detener el build. El grosor de la casilla y del nodo del
  paso es un contorno dibujado encima del filete, que no cambia: marcarlos no mueve nada. Su isla
  es `src/islands/hash.ts`.
- **Árboles.** Cuatro motores puros construyen el árbol insertando las claves una por una y luego
  encadenan hasta cuatro operaciones, con el estado entero en cada paso y sin compartir nada entre
  pasos: `src/engines/abb.ts` (árbol binario de búsqueda: insertar, buscar, eliminar en sus tres
  casos con el sucesor inorden, y los cuatro recorridos), `src/engines/avl.ts` (inserta y elimina
  como el ABB y rota donde el factor de equilibrio llega a ±2, con los roles z, y, x, el antes y el
  después de cada rotación y los enlaces nuevos que crea) y `src/engines/arbol-b.ts` (árbol B y
  B+ de orden 3 o 4: división, préstamo y fusión; en el B+, las hojas enlazadas y la diferencia
  entre la clave que se copia desde una hoja y la que sube desde un nodo guía). Cada paso trae la
  foto del árbol (en los binarios, con la altura y el factor de equilibrio de cada nodo), el
  estado de los nodos marcados, el camino que ya recorrió la operación, las claves que se mueven,
  el mensaje (que explica por qué se toma cada decisión), la línea del programa por su nombre
  («insertar.menor», «balancear.rotDer»; el B+ no tiene programa) y las variables. Lo común
  (topes, operaciones, estados y error) está en `src/engines/arbol-comun.ts`: hasta 12 claves de
  0 a 99, y las operaciones se copian con una lista blanca de tipos leyendo solo propiedades
  propias. Lo que escribe el lector pasa por `validarListaEnteros`, `validarEnteroConSigno`,
  `validarOrdenArbol` y `validarOperacionArbol` (listas blancas). Los tests fijan los pasos y el
  árbol final de cada ejemplo y comprueban invariantes en todos los pasos con datos al azar: el
  orden del árbol, la altura y el factor de equilibrio de cada nodo (|fe| ≤ 1 al terminar cada
  operación del AVL), la ocupación de cada nodo del B y B+, todas las hojas a la misma
  profundidad y, en el B+, que los enlaces pasan por todas las hojas en orden. Los programas de
  C++ de la 2.4 (`cpp/estructura-de-datos/2-4-arboles/`: `ABB`, `AVL` y `ArbolB`, este con
  préstamo y fusión al eliminar) siguen los mismos algoritmos, y `tests/arboles-cpp.test.ts`
  comprueba que cada árbol que dibujan sus casos (en el AVL, con el factor de equilibrio de cada
  nodo) es el del motor con la misma historia de inserciones y eliminaciones, igual que sus
  búsquedas y recorridos.
- **Grafos.** `src/engines/grafo-comun.ts` normaliza el grafo (de 1 a 8 vértices con etiquetas de
  1 a 3 letras A–Z, en orden alfabético; hasta 20 aristas; pesos enteros de 1 a 99 o sin pesos;
  sin lazos ni aristas repetidas; dirigido o no), lee solo propiedades propias de datos y da los
  vecinos de cada vértice en orden alfabético, el que siguen todos los algoritmos y la tabla a
  mano. Cuatro motores puros, con el estado entero en cada paso y sin compartir nada entre pasos
  ni con la entrada: `src/engines/representacion-grafo.ts` (matriz y lista de adyacencia
  sincronizadas, construidas arista por arista: en un no dirigido, ida y vuelta; 0 = no hay
  arista), `src/engines/recorridos-grafo.ts` (BFS con su cola, que marca al encolar, con nivel y
  padre; DFS recursivo con su pila de llamadas, tiempos d/f y el tipo de cada arista, que empieza
  otro árbol si quedan vértices sin descubrir), `src/engines/dijkstra.ts` (la versión con
  arreglos: elige el no definitivo de menor distancia, empates en orden alfabético, y relaja sus
  aristas; con d, π y S, lo que bajó en cada ronda y la tabla a mano, una fila por vértice
  elegido) y `src/engines/bipartito.ts` (coloreo en dos grupos por anchura; si una arista une
  dos del mismo grupo, se detiene y da el ciclo impar que lo impide). Cada paso trae el mensaje,
  que explica el porqué de cada decisión, y la línea del programa por su nombre («bfs.desencola»,
  «dijkstra.relaja»). Los tests fijan los pasos y resultados de cada ejemplo, comparan las tablas
  de Dijkstra con las hechas a mano fila por fila, comprueban invariantes en todos los pasos con
  grafos al azar contra referencias independientes (distancias por relajación repetida, ciclos
  por componentes y por eliminación de fuentes, bipartito por fuerza bruta) y rechazan las
  entradas fuera de los topes.
- **Editor de grafos.** `src/lib/editor-grafo.ts` guarda el grafo que arma el lector (vértices en
  orden alfabético, aristas en el orden y el sentido en que se agregaron, dirigido o no, con o
  sin pesos) y lo cambia con operaciones puras: agregar o quitar un vértice (con sus aristas),
  agregar o quitar una arista, cambiar entre dirigido y no dirigido, cargar un ejemplo y usar el
  grafo con un origen. Cada operación devuelve un estado nuevo y congelado y un aviso de lo que
  pasó, o un error que explica el porqué (repetida, lazo, vértice que no está, peso fuera de
  rango, tope de 8 vértices o 20 aristas; al quitar las flechas, los pares A→B y B→A que se
  volverían la misma arista). No hay texto libre: solo se escriben la etiqueta de un vértice y
  el peso, que valida `src/lib/validation.ts` carácter por carácter, sin expresiones regulares
  sobre la entrada; los extremos y el origen se comprueban contra la lista de vértices y el
  interruptor debe ser un booleano. Antes de llegar a un motor, el grafo pasa además por la
  comprobación de `grafo-comun.ts`. Nada se guarda. Los tests cubren cada regla, entradas
  hostiles (prototipos contaminados, getters, iteradores, `Proxy`, Unicode invisible o de otros
  alfabetos, textos enormes) y secuencias de operaciones al azar comparadas con un modelo de
  referencia escrito aparte.
- **Bloques vivos de árboles y grafos.** `ArbolBinario.astro` (ABB y AVL), `ArbolMultivia.astro` (B
  y B+) y `GrafoVivo.astro` (representación, BFS, DFS, Dijkstra o bipartito, según `tipo`) siguen
  el esquema de los bloques de ordenación: una cara estática con el resultado final y una viva que
  activa su isla (`src/islands/arbol-binario.ts`, `arbol-multivia.ts` y `grafo-vivo.ts`). La escena
  de cada paso se arma como datos en `src/lib/vista-arbol.ts` y `src/lib/vista-grafo.ts`, y la
  pintan igual el build (`Svg.astro`, `Html.astro`) y la isla (`src/islands/svg.ts`, `html.ts`, con
  `createElement`, `setAttribute` y `textContent`): las dos caras no pueden diferir. Solo se
  admiten las etiquetas y los atributos de las listas blancas de `src/lib/svg-datos.ts` y
  `src/lib/html-datos.ts`, sin eventos, enlaces ni estilos. Bajo el mensaje va la línea del `.cpp`
  que corre en ese paso, sacada del archivo real en el build (`src/lib/lineas-arboles.ts` y
  `lineas-grafos.ts`); si el código cambia y una línea deja de encontrarse una sola vez en su
  método, el build se detiene. El árbol B+ no tiene programa, así que no muestra línea.
- **Metodologías.** Además del cambio de monedas, la 3.1 usa dos motores puros, sin DOM:
  `src/engines/mochila.ts` (la tabla de la mochila 0/1 y los objetos elegidos) y
  `src/engines/reinas.ts` (las soluciones, las llamadas y el primer tablero, con n de 1 a 8). Ninguno
  corre en el navegador: las tablas de la unidad son texto del MDX, y
  `tests/comparacion-metodologias.test.ts` compara sus cifras con las de estos motores.
- **Análisis de algoritmos.** Dos motores puros, sin DOM, para la 3.2: `src/engines/crecimiento.ts`
  calcula log₂ n, n, n log₂ n, n², n³, 2ⁿ y n! para n de 1 a 10⁶ (exactos con `BigInt` mientras
  caben y, después, por logaritmos) y el tiempo que tardarían a 10⁹ operaciones por segundo;
  `src/engines/recurrencias.ts` resuelve las recurrencias de una lista blanca (a · T(n/b) + f y
  T(n − 1) + f, con su caso base): valor exacto, forma cerrada, tabla por niveles y caso del teorema
  maestro. Ninguno corre en el navegador: las tablas de la unidad son texto del MDX, y
  `tests/comparacion-analisis.test.ts` las compara celda por celda con estos motores. El escenario
  `contar-ciclos` del simulador (`src/engines/escenarios/conteo.ts`) cuenta las vueltas de las
  funciones de `Conteo.cpp`, y `Formula.astro` pinta una fórmula corta con su lectura en palabras,
  que el build valida.
- **Modelos de listas, pilas y colas.** `src/engines/estructuras/` tiene la lógica pura e inmutable
  de la lista simple, doble y circular (con `ultimo`), la pila estática y la dinámica, y la cola
  lineal, circular, dinámica, la bicola y la de prioridad (estable). Cada operación devuelve un
  estado nuevo o por qué no se pudo (vacía, llena, no está), con los topes que caben en el dibujo
  del simulador; los escenarios de las unidades los usan para calcular qué pasa con los datos de
  quien estudia.
- **Estudio.** `Estudio.astro` muestra un archivo real de un ejercicio y, a su lado, la
  explicación de la parte elegida: una frase corta y «Más teoría» plegado (por qué, cómo
  funciona, memoria y error que evita). Las explicaciones van por tramos (una o varias líneas
  con un mismo sentido, también separadas) en un registro cerrado (`src/explicaciones/estudio/`),
  y cada línea guarda su texto: `src/lib/estudio.ts` las compara con el archivo y detiene el build
  si una línea cambió, si una línea de código no está en ningún tramo o está en dos, o si una
  frase pasa de su tope. Sin JavaScript, el código queda fijo a un lado y todas las explicaciones
  se leen en orden. La isla `src/islands/estudio.ts` (diferida) deja ver solo la de la parte
  elegida con clic, toque o ↑ ↓; no construye HTML: cambia atributos y mueve nodos del build. En
  celular, la explicación aparece bajo la línea tocada. Trae las dos notaciones, como el bloque de
  código. Un Estudio también puede tener como artefacto el diagrama de clases de un ejercicio:
  cada parte (la clase, cada atributo, cada operación y cada relación) tiene una explicación, en
  el orden del diagrama, anclada al texto de la parte y a las líneas del `.h` que la declaran
  (`src/lib/estudio-uml.ts` detiene el build si falta una parte, si un ancla no cuadra o si una
  línea del `.h` no declara su parte con la forma esperada). «Más teoría» empieza con la firma
  exacta del `.h`. Sin JavaScript, el SVG es una imagen con su descripción; la isla vuelve botón
  cada parte. En celular, la explicación va justo debajo del diagrama.
- **Bloque de código.** `BloqueCodigo.astro` muestra todos los archivos de un ejercicio (`.h`,
  `.cpp`, `main.cpp`, en el orden de su `meta.json`), marca los que suelen pedirse en el examen
  y enlaza cada archivo para descargarlo. Sin JavaScript (y al imprimir) se ven uno debajo de
  otro. Con JavaScript, el CSS (`@media screen and (scripting: enabled)`) pinta desde el principio
  las pestañas, el interruptor y un solo archivo, con el sitio de «Copiar» reservado, así el
  bloque no cambia de alto al montarse la isla; `src/islands/bloque-codigo.ts` activa las
  pestañas con teclado, marca el bloque con `data-bloque-listo`, muestra «Copiar» (solo si
  el navegador permite escribir en el portapapeles) y activa el interruptor de notación `*(a + i)` /
  `a[i]`, que vale para todo el sitio (`cuaderno:v1:notacion`, `src/lib/notacion.ts`). Las dos
  vistas están en el HTML y tienen las mismas líneas: cambiar no descarga nada ni mueve la
  página. El simulador tiene además el modo «Lápiz / Sin pista», que tapa la explicación de cada
  paso hasta pulsar «Ver pista».
- **Práctica** (solo en el modo Completo). El campo `practica` de la unidad nombra los códigos con
  huecos y las trazas; el quiz sale del campo `quiz`. Cada parte se lee sin JavaScript y la isla
  `src/islands/practica.ts`, que se descarga al entrar en pantalla, agrega la corrección:
  - **Problemas de Parsons** (`Parsons.astro`, van primero): ordenar el cuerpo de una función real
    de `cpp/`. `src/lib/parsons.ts` lo construye en el build a partir de la cabecera que nombra la
    unidad: cada sentencia es un bloque (sin los comentarios de línea entera), las que se juntan
    van en uno, y los distractores no pueden estar en el código. Exige un solo orden válido: dos
    bloques contiguos que, por los nombres que leen y escriben, podrían conmutarse deben ir juntos
    o tener su orden fijado y explicado en la solución. El desorden es fijo (semilla a partir del
    ejercicio). Como el simulador, el HTML trae la cara estática (bloques con letras) y la viva con
    los controles inactivos; su isla propia, `src/islands/parsons.ts`, activa «↑», «↓», «No va» y
    «Comprobar», que corrige con `src/lib/parsons-evaluar.ts` (fuera de orden = fuera de la
    subsecuencia ordenada más larga). Los bloques también se mueven arrastrando su agarre «⋮⋮»
    (Pointer Events, para ratón y dedo) o tocando una línea y después el lugar donde va; las
    cuentas son puras (`moverEn`, `ranuraDeCaida`) y la marca de caída es un atributo que pinta
    el CSS, sin estilos en línea.
  - **Huecos** (`Huecos.astro`): se marcan con `⟦…⟧` (nivel 1) y `⟪…⟫` (nivel 2) en
    `<archivo>.huecos`, junto al archivo real de `cpp/`; sin las marcas debe ser idéntico al real
    (lo exigen el build y `check:cpp`), así que se practica lo que se compila. El código lleva el
    color del tokenizador propio: `lineasConColor` (`src/lib/huecos.ts`) tokeniza el archivo entero
    y lo corta en los mismos tramos que los huecos, y cada línea se parte con sangría colgante.
    El HTML trae el código una sola vez: la versión estática, con cada hueco marcado con sus
    respuestas aceptadas, y el archivo completo en «Ver las respuestas». La isla clona esas líneas
    para armar los niveles 1 y 2, y saca del archivo completo las líneas esperadas y la solución del
    nivel 3 (los niveles 2 y 3, al elegirlos). Las cuentas son puras y las comparten el build y la
    isla (`src/lib/huecos-vivos.ts`); si algo no cuadra, el bloque se queda en su versión estática.
    Nivel 3: el archivo de memoria (si cabe en el área, 8000 caracteres) o una sola de sus funciones (`funcionesParaPracticar` en
    `src/lib/tramos-codigo.ts` da sus rangos en el build; aparte de los tramos del simulador, que no
    cambian). Se revisa en el orden del archivo: `revisarMemoria` empareja las líneas con la
    subsecuencia común más larga, así que olvidar o añadir una línea no descuadra el resto, y marca
    cada línea como correcta, con error, faltante o de más. `plegarFilas` pliega los tramos sin
    errores dejando una línea de contexto. La isla dibuja la revisión con `textContent` y las clases
    fijas del tokenizador.
  - **Quiz** (`Quiz.astro`): cuatro opciones por pregunta; «Comprobar» marca y abre la explicación.
  - **Trazas a mano** (`Traza.astro`, registro `src/engines/trazas/`): preguntas del tipo «después
    de la línea N, ¿a qué apunta p?». La respuesta la calcula el motor de memoria en el build. Las
    trazas de expresión preguntan por la postfija, la prefija o el valor de una expresión, o por la
    pila después de leer un símbolo; su respuesta la calcula el motor de expresiones, y la
    corrección compara los símbolos sin importar los espacios, las comas ni las mayúsculas. Las
    trazas de ordenación (`src/engines/trazas/ordenacion.ts`) preguntan cómo queda el arreglo, o
    cuánto vale una variable, después de una línea de `Ordenamiento.cpp`; la respuesta la calculan
    los motores de ordenación y cubetas, y la línea sale del mismo mapa que usa el bloque vivo. Las
    de árboles (`src/engines/trazas/arboles.ts`) preguntan por la raíz, el preorden, el factor de
    equilibrio de un nodo o las claves de un nodo del árbol B después de una línea de `ABB.cpp`,
    `AVL.cpp` o `ArbolB.cpp`; «la vez k» cuenta ejecuciones (pasos seguidos en la misma línea de la
    misma llamada), y el build se detiene si una de ellas junta dos llamadas de la recursión. Las
    de grafos (`src/engines/trazas/grafos.ts`) preguntan por la cola, el orden, el nivel o el padre
    en el BFS, por la pila de llamadas y los tiempos d y f en el DFS, y por d, pi y S en Dijkstra,
    después de una línea de `GrafoLista.cpp` o `GrafoMatriz.cpp`; solo se pregunta después de las
    líneas en que el motor da un paso cada vez que el programa las ejecuta, así «la vez k» es la
    k-ésima ejecución. Cada traza trae una guía para trazar en papel, una pista por pregunta (tapada con «Lápiz / Sin
    pista» hasta comprobar) y la explicación de los errores típicos.
  - **Encuentra el bug** (`EncuentraBug.astro`, campo `practica.bugs`, después de las trazas): un
    tramo de 6 a 10 líneas de `<archivo>.bug`, una copia del archivo real con una sola línea
    cambiada y marcada al final con `⟦culpable⟧`. Un archivo puede tener un segundo fallo,
    `<archivo>.bug2`, validado igual, que la unidad nombra con `fallo: 2`. `src/lib/encuentra-bug.ts` (en el build) y
    `check:cpp` exigen que, sin la marca, todo lo demás sea idéntico al real; el build exige además
    que la culpable caiga en el tramo y que la unidad explique justo las líneas elegibles (las que
    no son llaves, comentarios ni líneas en blanco). Dos caras como Parsons; su isla,
    `src/islands/encuentra-bug.ts`, recorre las líneas con una sola parada de Tab (la lógica de
    teclado de Estudio) y, al elegir, dice qué hace de verdad la línea o, en la culpable, la causa
    y la corrección.
  - **Ejercicios propuestos** (`Propuestos.astro`, campo `propuestos`): cada uno es un ejercicio de
    `cpp/`; su nivel, título y enunciado salen de su `meta.json`. Puede traer la ficha «Antes de
    tocar el teclado» (campo `antes`) entre el enunciado y las pistas. Las pistas son tres, con
    nivel fijo y en orden (`papel`, `memoria`, `estructura`), y cada resumen dice qué ayuda da
    antes de abrirla; se abren de a una (cada una dentro de la anterior, con `<details>`, sin
    JavaScript). La solución es su código completo (`BloqueCodigo` con `uso="solucion"`, que
    cambia el título y los ids).
  - **Primera victoria y Antes de tocar el teclado** (`PrimeraVictoria.astro`,
    `AntesDelTeclado.astro`): bloques estáticos que pinta el build con el motor del simulador.
    «Primera victoria» muestra un ejemplo corto línea por línea, con una pregunta y la respuesta
    plegada (la frase del motor y el dibujo de la memoria); su registro está en
    `src/engines/escenarios/primera-victoria.ts` y su código es un ejercicio «ejemplo» de `cpp/`;
    `src/lib/primera-victoria.ts` comprueba en el build que el tramo exista, no tenga líneas en
    blanco y tenga un paso del motor y un texto por línea.
    La ficha trae cuatro preguntas fijas con su respuesta plegada y una figura de la memoria de la
    lista cerrada de `src/engines/escenarios/figuras.ts`. El dibujo de la memoria (pila y heap)
    tiene su hoja compartida, `src/styles/memoria.css`.

  La corrección (`src/lib/practica.ts`) recorre lo que escribe el lector carácter por carácter, sin
  expresiones regulares y con topes, y lo compara con respuestas que el build ya dejó normalizadas
  en las dos notaciones (`src/lib/practica-build.ts`). Nada de lo escrito se guarda.

- **Claves y «Resaltar claves».** `<Clave significa="…">término</Clave>` marca un término clave
  dentro de una frase (negrita con un subrayado punteado) y `<Critico>` un bloque que no se puede
  saltar (con la etiqueta «Crítico» escrita; se ve también en Esencial). Un plugin del procesador
  (`src/integraciones/claves-subtema.ts`, con la lógica en `src/lib/claves.ts`) revisa dónde van y
  sus topes (término, significado, claves y críticos por subtema, claves repetidas) y detiene el
  build con el archivo y la línea; después añade al final de cada subtema con claves la lista
  «Claves de este subtema» con cada término y su significado, como HTML del build (texto escapado,
  sin JavaScript). En el encabezado, el interruptor «Resaltar claves» (`src/islands/resaltar-claves.ts`)
  pone `data-resaltar-claves` en `<html>`: `src/styles/claves.css` pasa el resto de la teoría a
  `muted-paper` (sin opacidad, con contraste AA) y deja las claves y los críticos resaltados en su
  sitio. Solo aparece si la página tiene claves (`:has()`, con su sitio reservado: no mueve nada),
  se oculta en Repaso rápido y no guarda nada.
- **Anclas.** Un plugin del procesador (`src/integraciones/anclas-subtema.ts`) da a cada título
  que empieza con el número de un subtema el id de ese número (`1.3.2` → `#1-3-2`).
- **Primer pintado de una unidad.** Una unidad larga pasa de 20 000 elementos, y maquetarlos todos
  retrasaba el título. `src/styles/diferido.css` deja sin maquetar los bloques grandes que están
  lejos de la pantalla (`content-visibility`), con un alto reservado; en los que dependen de su
  código, por tramos de líneas (`data-tramo-alto`, `src/lib/reserva-alto.ts`). Dura poco, porque un
  bloque saltado no está en el árbol de accesibilidad: en cuanto la página se ve, la isla de modos
  los dibuja de uno en uno en los ratos libres (`src/lib/bloques-diferidos.ts`). Si se entra por un
  ancla, los dibuja todos antes de saltar. Sin JavaScript y al imprimir, la regla no se aplica. En
  Estadística quedan fuera el código R de una solución plegada (se vería un salto al abrirla) y las
  fórmulas sueltas (movían el texto al dibujarse).
  Lo mismo pasa unos instantes al pulsar Completo desde otro modo: reaparece casi toda la
  unidad, así que la isla marca el contenido de las secciones (no sus títulos) con
  `data-reanuda`, suelta en el mismo clic lo que está cerca de la pantalla y el resto en los ratos
  libres. Si el lector cambia otra vez de modo antes de que termine, lo pendiente se suelta de
  golpe y los turnos ya programados no hacen nada.
- **Modos de lectura.** Completo, Esencial y Repaso rápido. Cada sección declara en qué modos se
  ve (`data-modos`) y, en la teoría, Esencial deja los títulos y los bloques marcados `esencial`.
  La isla `src/islands/modos.ts` lee el modo guardado (`cuaderno:v1:modo`, `src/lib/modos.ts`),
  lo pone en `<html>`, muestra el selector y, al cambiar de modo, deja al lector en su sección.
  Bajo los botones, una línea dice qué muestra el modo activo: las tres líneas vienen en el HTML
  en la misma celda y el CSS deja visible la del modo de `<html>`, así su alto no cambia.
  Todo el contenido está en el HTML: cambiar de modo no descarga nada. Para que aplicar el modo
  guardado no mueva lo que ya se ve, con JavaScript el cuerpo de la unidad espera invisible a la
  isla (con respaldo en CSS a los 1,5 s); sin JavaScript se ve todo en modo Completo. Por eso su
  `<script>` va justo después del encabezado, antes que el de cualquier bloque: los módulos corren
  en el orden del documento, y al final de la página esperaría a los de simuladores y práctica.
  Al terminar el build, `src/integraciones/precarga-modos.ts` añade a cada página un
  `<link rel="modulepreload">` del módulo de los modos y de lo que importa, para que el modo se
  aplique antes. Si la página llega con un ancla, el cuerpo espera además a las fuentes: la isla
  marca `<html data-fuentes-espera>`, que pausa el respaldo de 1,5 s, y tras un fotograma espera a
  cada cara que siga cargando y a `document.fonts.ready`, con un tope de 3,5 s contado desde el
  inicio de la navegación. Así, al cambiar de fuente, el texto de encima no empuja la sección
  elegida.
- **Hoja del código núcleo.** Al final de Repaso rápido, `HojaNucleo.astro` muestra el núcleo de
  examen de los ejercicios propuestos y de los que la unidad añade en el campo `nucleo` de su
  frontmatter (solo ejercicios de esa unidad), sacado del archivo real y sin comentarios:
  `src/lib/hoja-nucleo.ts` parte cada `.h` y `.cpp` en sus elementos de primer nivel contando
  llaves sobre el texto sin comentarios ni cadenas, y toma de cada símbolo su declaración y su
  definición (en una plantilla, las que van debajo de la clase en el `.h`). Cada apartado lo pinta
  `EjercicioNucleo.astro`, que también usan las hojas por parcial.
- **Impresión.** Sin barra, menú, pie ni controles, y sin color de fondo.
- **Vista de desarrollo.** Con `npm run dev`, `/unidad-de-prueba` pinta la unidad de los tests con
  esta misma página; no existe en el build.

## Flujo del build

1. **Contenido.** Las colecciones (`materias`, `unidades`, `simulacros`, `trabajos`) se validan con los esquemas
   de `src/lib/esquemas-contenido.ts`. Si algo es inválido, el build se detiene e indica el archivo
   y el campo. El MDX solo puede usar Markdown y los componentes registrados en
   `src/config/mdx.ts`. Un plugin del procesador de Markdown (`src/integraciones/mdx-cerrado.ts`)
   rechaza imports, exports, expresiones, HTML crudo y componentes sin registrar; después,
   `src/integraciones/claves-subtema.ts` revisa las claves y genera sus listas.
2. **Código C++.** El componente `Codigo` lee el archivo real de `cpp/` en el build y lo resalta
   con un tokenizador propio (`src/lib/tokenizador-cpp.ts`), que asigna clases en vez de estilos.
   Los colores de esas clases viven en una sola hoja global, `src/styles/codigo.css`, que importa
   cada componente que muestra código (bloque de código, línea por línea, simulador y trazas) y la
   página de unidad. Los bloques escritos en el propio Markdown o MDX (` ```cpp `) toman las
   mismas clases con un plugin del procesador (`src/integraciones/codigo-cpp.ts`), porque el
   resaltado incluido en Astro pone estilos en línea que la CSP bloquea; un bloque solo puede ser
   `cpp` o `text`, y cualquier otro lenguaje (o ninguno) detiene el build. Otro plugin
   (`src/integraciones/cajas-teclado.ts`) pone en el orden del Tab esos bloques y las tablas del
   Markdown, que se desplazan por dentro cuando no caben.
   Lo que se muestra es exactamente lo que se compila y se prueba. La vista con corchetes la
   genera `src/lib/notacion-cpp.ts` desde los tokens (`*(a + i)` → `a[i]`, sin tocar cadenas ni
   comentarios); `src/pages/descargas/` publica cada archivo, y su vista con corchetes si cambia,
   como archivo estático.
3. **Diagramas de clases.** `Uml` genera un SVG desde la parte `uml` del `meta.json` de cada
   ejercicio (`src/lib/diagrama-clases.ts`), con título y descripción para lectores de pantalla.
   El dibujo lo hace `DiagramaClases.astro`, que comparten `Uml` y el Estudio de diagrama; para
   este último, `partesDeDiagrama` da cada parte con el rectángulo que se ilumina, calculado en el
   build. Una clase plantilla lleva su parámetro en un recuadro discontinuo sobre la esquina
   superior derecha de la caja.
   Un ejercicio sin clases (solo funciones) no tiene parte `uml`, y en su lugar se muestra una
   línea que lo dice. Las cajas van en fila; las relaciones entre cajas vecinas son rectas (paralelas si hay más de
   una), las de cajas no vecinas pasan por un carril encima de las cajas y la asociación
   reflexiva es un lazo a la derecha.
4. **Estilos.** `src/styles/tokens.css` traduce `DESIGN.md` a variables CSS. Las fuentes son
   paquetes locales, en subconjunto latino y solo con los pesos que se usan. Mientras llegan, el
   texto se pinta con una fuente del sistema (`local()`, sin descargas) escalada con `size-adjust`
   para ocupar lo mismo, con el mismo peso, estilo y caracteres que la propia, y el cambio no
   mueve la página (`src/styles/fuentes.css`; `tests/fuentes-respaldo.test.ts` compara cada
   respaldo con la cobertura y las métricas de su fuente). Si el sistema pide
   modo oscuro, las páginas de papel pasan a «papel de noche»: un bloque
   `@media screen and (prefers-color-scheme: dark)` de `base.css` cambia los tokens de papel por
   los de la tabla de `DESIGN.md` (casi todos son pares sobre `ink`), invierte el grano y deja la
   nota adhesiva y el libro en sus colores claros. El color de la materia se reparte en
   `--materia-oscuro` (fondos con `text-light`) y `--materia-texto` (texto, bordes y trazos
   sobre papel, que en noche toma la versión sobre `ink`). No hay interruptor ni preferencia
   guardada, y al imprimir siempre se usa el modo claro. `src/config/contraste.ts` lista los
   pares de los dos modos y un test los mide con los tokens que de verdad aplica la hoja.
5. **Salida.** Astro genera páginas HTML con la política de seguridad de contenido en un `<meta>`,
   con los hashes de sus propios scripts y estilos. Al terminar, `src/integraciones/precarga-modos.ts`
   añade a cada página de unidad, justo después de esa `<meta>`, un `<link rel="modulepreload">`
   para el módulo de los modos de lectura y para cada archivo que importa de forma estática: el
   cuerpo de la unidad espera a que ese módulo aplique el modo guardado, y así no depende de una
   cadena de peticiones. Si la página llega con un ancla, el cuerpo espera también a las fuentes
   (con un tope de 3,5 s desde el inicio de la navegación), para que su llegada no mueva lo que
   hay encima del ancla.

## Ejercicios de C++

Cada ejercicio vive en `cpp/<materia>/<unidad>/<ejercicio>/`. Su `meta.json` lista los archivos,
los casos de prueba, el núcleo de examen (una clase, un método `Clase::metodo` o una función
libre) y el diagrama de clases, que falta solo si ningún `.h` declara una clase. Un ejercicio
marcado `"ejemplo": true` es un ejemplo corto de la teoría: solo `main.cpp`, sin núcleo ni
diagrama y con un caso; no puede ser un ejercicio propuesto. `npm run check:cpp` (`scripts/check-cpp.ts`):

- compila solo los archivos que declara el `meta.json`, con todas las advertencias activadas y
  tratadas como errores (g++ o MSVC);
- ejecuta cada caso con su `N.entrada.txt` y compara la salida con `N.salida.txt`, con un tiempo
  máximo por ejecución;
- usa una carpeta temporal fuera del repositorio y llama al compilador sin shell, con argumentos
  fijos y desde una lista cerrada de compiladores;
- corre cada caso en su propia carpeta de trabajo, nueva y vacía, dentro de esa temporal: los
  ejercicios con archivos (2.2) escriben ahí, y lo que deja un caso no lo ve el siguiente; un test
  (`tests/mezcla-cpp.test.ts`) exige además que los programas solo abran `F.txt`, `F1.txt` y
  `F2.txt`, por su nombre, sin modos, rutas ni llamadas que borren, renombren o ejecuten;
- compila también la vista con corchetes, con las mismas banderas, y exige la misma salida en
  cada caso;
- en el CI agrega los sanitizers de g++ (direcciones y comportamiento indefinido), que detectan
  fugas de memoria y accesos inválidos.

Las declaraciones de los `.h` se comparan con el diagrama de clases en los dos sentidos, así el
diagrama no puede quedar desactualizado. Lo hace `comprobarDeclaraciones`
(`src/lib/ejercicios-cpp.ts`), que llaman `check:cpp`, los componentes del bloque de código y del
diagrama, y la ruta de descargas, que publica todos los ejercicios: una diferencia detiene el
build. Se comprueba:

- sin diagrama, que ningún `.h` declare una clase;
- que cada símbolo del núcleo de examen sea una clase o una función declarada en un `.h`;

- clases, atributos y operaciones, con visibilidad, tipos, `const`, `static` y virtual pura;
- herencia: la del diagrama existe en el `.h` y al revés;
- composición, agregación y asociación: cada atributo cuyo tipo nombra otra clase del diagrama
  (o la propia, como `sig` en un nodo) tiene su relación con ese rol, y un atributo guardado por
  valor tiene multiplicidad `1`;
- dependencia: es un uso en una firma (parámetro o retorno), nunca un atributo, y todo uso de otra
  clase en una firma tiene alguna relación dibujada.

El esquema de `meta.json` exige además rol y multiplicidad en las relaciones estructurales, que el
todo de una composición sea `1` o `0..1` y que la dependencia y la herencia no lleven rol ni
multiplicidad. Los ejercicios de prueba de `tests/fixtures/cpp/` (no se publican) cubren la
vista con corchetes y un diagrama con composición, lazo y dependencia.

## Seguridad

El sitio no tiene servidor, cuentas ni formularios. Lo que se protege es al visitante y la
integridad de lo que se publica:

- **Solo recursos propios** y una política de seguridad de contenido estricta en cada página, sin
  excepciones `unsafe-*`. Tests sobre `dist/` comprueban que la política está antes de cualquier
  script y que ninguna página carga nada externo.
- **Sin construir HTML con texto en el navegador.** ESLint prohíbe las API que interpretan texto
  como HTML o como código. El HTML con datos se genera en el build, con escapado
  (`src/lib/escape.ts`). Ningún comentario puede apagar una regla (`noInlineConfig`).
- **Sin envíos.** En el código del sitio, ESLint prohíbe `fetch`, `XMLHttpRequest`, `WebSocket`,
  `EventSource`, `sendBeacon`, WebRTC (que la política de contenido no frena), `new Image`,
  `window.open` y navegar por programa a otra dirección; un test de `dist/` busca esas mismas
  formas en los scripts publicados.
- **Un único borde de validación** (`src/lib/validation.ts`) para toda entrada externa, con listas
  blancas y topes. Por él pasan los datos que el lector escribe en el simulador de memoria y en
  la práctica (topes de caracteres y líneas).
- **Un único acceso al almacenamiento del navegador** (`src/lib/storage.ts`), con claves
  versionadas que se validan al leer. Hoy hay seis: la preferencia «Reducir movimiento»
  (`src/lib/preferencias.ts`), el modo de lectura (`src/lib/modos.ts`), la notación del código
  (`src/lib/notacion.ts`), las cajas de las tarjetas (`src/lib/tarjetas.ts`), las unidades
  estudiadas (`src/lib/estudiadas.ts`) de cada materia y el último intento de cada simulacro
  (`src/lib/simulacro.ts`) ([PRIVACY-INVENTORY.md](PRIVACY-INVENTORY.md)). El botón que las borra no
  se muestra si la página está dentro de un marco. ESLint prohíbe `localStorage`,
  `sessionStorage` e `indexedDB` fuera de `storage.ts`, y un test de `dist/` exige que solo su
  módulo nombre `localStorage`.
- **Controles de publicación:** `check:secrets` busca secretos en el repositorio y en `dist/`
  (también en archivos UTF-16; un binario que no sea imagen ni fuente detiene la comprobación), y
  `check:publish` impide publicar datos pendientes de completar (también en el código
  descargable) o cargas externas. Un test de `dist/` rechaza SVG con scripts o manejadores, y
  otro fija las órdenes de `package.json` que hacen estas comprobaciones.
- **Verificación de solo lectura:** acciones fijadas por hash de commit, sin secretos y con las dependencias
  instaladas desde el lockfile y sin scripts de instalación.
- **Despliegue aparte:** solo en un push a `main`, y solo si la verificación pasó, el último paso de
  esa verificación empaqueta el mismo `dist/` que se comprobó y un segundo job lo publica en GitHub
  Pages, en el entorno `github-pages`. Solo ese job tiene permisos de escritura, y únicamente los
  dos que pide Pages (`pages: write` e `id-token: write`). En `main` una ejecución nueva espera a
  que termine la anterior, así que nunca se corta un despliegue a medias. Un test revisa el
  workflow con una lista blanca y falla ante otra rama, otro disparador, permisos de más, otra
  carpeta u otras acciones.

## Cómo se prueba

| Orden                   | Qué cubre                                                                      |
| ----------------------- | ------------------------------------------------------------------------------ |
| `npm run verify`        | ESLint y Prettier, `astro check`, tests de Vitest y `check:cpp`.               |
| `npm run build:publish` | Build, `check:publish` y los tests de `tests/dist/` sobre el sitio construido. |
| `npm run check:secrets` | Secretos en archivos versionados y en `dist/`.                                 |

Los tests cubren los esquemas de contenido (con una unidad de ejemplo válida y otras inválidas),
las entradas hostiles del borde de validación, el almacenamiento ante valores manipulados, los
tokens frente a `DESIGN.md`, el contraste de cada par de colores, los componentes, los motores de
resorte y de giro, el motor de memoria, el conversor de notación, la corrección de la práctica (con entradas
hostiles), las trazas, las hojas generadas, las reglas de seguridad de las islas, el tokenizador,
el diagrama de clases, las reglas de estilo del C++, el propio workflow del CI y que todo documento
`.md` que nombre un archivo del repo exista en él (`tests/citas-documentos.test.ts`). Sobre `dist/` se
comprueban además la política de seguridad, la ausencia de estilos en línea, el menú y las
preferencias ocultas sin JavaScript, que todo enlace interno lleve a un archivo existente y, en
cada unidad, las anclas de los subtemas, los ids únicos y el selector de modo nacido oculto, y que
cada descarga sea idéntica al archivo de `cpp/` o a su vista con corchetes, que ningún `.huecos`
ni `.bug` (o `.bug2`) se publique, que la práctica de cada unidad se lea sin JavaScript, que sus
huecos, respuestas y etiquetas sean los de `cpp/` y que ninguna página pase de su tope de peso
(gzip: 150 KB una unidad, 45 KB el repaso de una materia, 30 KB la hoja de un parcial, 20 KB un
simulacro, 10 KB las demás). El CI corre todo lo
anterior en cada push y pull request y, en un push a `main` que lo pasa, publica ese mismo `dist/`.

## Cómo se extiende

- **Un ejercicio de C++:** crear su carpeta en `cpp/` con los archivos, los casos y el `meta.json`.
  `check:cpp` y los tests lo encuentran solos. Para practicarlo con huecos, agregar
  `<archivo>.huecos` y nombrarlo en el campo `practica` de la unidad; para ordenarlo, nombrar la
  cabecera de una función en `practica.parsons`, con sus distractores y la explicación del orden;
  para «Encuentra el bug», agregar `<archivo>.bug` (el real con una línea cambiada y marcada con
  `⟦culpable⟧`) y nombrarlo en `practica.bugs` con el tramo y qué hace cada línea elegible.
- **Una traza a mano:** agregarla a `src/engines/trazas/` sobre un escenario existente (o, si es de
  expresión, con su tramo de código y la expresión; si es de ordenación, con el algoritmo y la
  lista), con su guía de papel y sus pistas; las
  respuestas las calcula el motor.
- **Un componente para el MDX:** crearlo en `src/components/`, registrarlo en `src/config/mdx.ts`
  y en `src/components/mdx.ts`. Si no está en las dos listas, el build o los tipos fallan.
- **Una clave en el navegador:** definirla con su versión y su validador (como
  `src/lib/preferencias.ts`), leerla y escribirla solo con `src/lib/storage.ts`, y anotarla en el
  inventario de privacidad.
- **Un trabajo:** un `.md` en `src/content/trabajos/` con el frontmatter que pide `esquemaTrabajo`; el
  nombre del archivo es su ruta (minúsculas, números y guiones).
- **Una materia:** su JSON en `src/content/materias/`, su slug en `src/config/site.ts`, su portada
  en `src/assets/portadas/` (opcional) y `npm run gen:transiciones`. Un test avisa si la hoja
  generada queda desactualizada.

## Límites conocidos

- El contenido llega por unidades: de Estructura de Datos están publicadas las 12 del sílabo (de la
  1.1 a la 1.5, de la 2.1 a la 2.5, la 3.1 y la 3.2), además de la 0; una unidad sin publicar
  aparecería en el cuaderno abierto como «en preparación». Los tres parciales tienen su hoja y su
  simulacro.
- Los huecos se muestran en la notación del archivo (`*(a + i)`), aunque se aceptan las dos. Las
  trazas preguntan por enteros, punteros a nodos, cadenas de nodos y los valores de un arreglo
  del heap (también por el campo de un objeto, `copia.datos`, y a través de una referencia); no
  preguntan por punteros a la pila ni a la mitad de un bloque.
- El diagrama de clases pone las cajas en una sola fila; con muchas clases se desplaza en
  horizontal. El test de relaciones solo ve los `.h`: un uso que solo aparece dentro de un
  `.cpp` (una variable local) no cuenta como dependencia. Con muchas relaciones entre las mismas
  dos cajas, o muchos carriles sobre una caja angosta, las etiquetas pueden quedar muy juntas.
- La notación guardada la aplica la isla del bloque de código, así que al cargar puede verse un
  instante la notación de punteros; las dos vistas tienen las mismas líneas y la página no se
  mueve.
- La transición entre páginas depende del navegador. Donde no se soporta, o si se cancela, la
  navegación es normal.
- El tokenizador y el lector de `.h` cubren el C++ del curso (C++11, clases y plantillas simples).
  No pretenden analizar C++ arbitrario.
- El alojamiento (GitHub Pages) no permite cabeceras HTTP propias, así que la política de
  seguridad va en un `<meta>`, que no cubre todas las directivas.
