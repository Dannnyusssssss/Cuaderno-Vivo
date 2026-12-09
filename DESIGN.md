# DESIGN.md — Cuaderno Vivo

Guía de diseño del sitio. Toda página o componente nuevo debe salir de aquí.

> **Diseño congelado (desde el Hito 4).** El sistema visual, el layout de la página de unidad y los componentes base de esta guía quedan fijos. Una unidad nueva solo agrega contenido (su `.mdx`, los ejercicios `.cpp`, `.huecos` y `.bug`, y los datos de sus escenarios) y hereda sola los colores, las tarjetas, el simulador en dos columnas, el Heap condicional y la escaneabilidad de la teoría. Cambiar un token, el layout o un componente base es una decisión de diseño aparte, que se aprueba y se anota aquí antes de tocar CSS (§10).

## 1. Concepto

**Cada materia es un cuaderno.** El sitio es un estante oscuro de cuadernos; al abrir uno, la pantalla pasa de la oscuridad al papel y empiezas a leer el contenido de la materia, que está vivo: diagramas que se mueven, ejemplos que se pueden tocar, notas al margen.

Tres ideas guían todo:
1. **Cerrado = oscuro y editorial; abierto = papel y cálido.** El cambio de fondo es la metáfora de abrir el cuaderno.
2. **"Vivo" significa interactivo.** Cada materia tiene al menos un elemento que se manipula, no solo texto.
3. **Hecho a mano, con criterio.** Detalles físicos (lomo y canto de hojas de los libros, grano de papel, resaltador, notas adhesivas) en lugar de efectos genéricos.

Si el sistema pide modo oscuro, el papel pasa a **papel de noche** (§2): abrir el cuaderno va de `ink` a un papel oscuro un poco más claro y con grano. La metáfora es más suave, pero se mantiene: cerrado sigue siendo el negro editorial y abierto, una hoja con textura.

## 2. Sistema visual

### Paleta base
| Token | Valor | Uso |
|---|---|---|
| `ink` | `#0E0D0B` | Fondo de portada y vistas "cerradas" (negro cálido, no puro) |
| `ink-soft` | `#1A1916` | Tarjetas y paneles sobre `ink` |
| `paper` | `#F2EDE3` | Fondo de las páginas del cuaderno abierto |
| `paper-line` | `#D9D2C3` | Renglones, separadores sobre papel |
| `text-dark` | `#1C1A17` | Texto sobre papel |
| `text-light` | `#ECE7DD` | Texto sobre `ink` |
| `muted` | `#8C867B` | Texto secundario sobre `ink` e `ink-soft` |
| `muted-paper` | `#716B60` | Texto secundario sobre `paper` |
| `highlight` | `#F4D35E` al 55 % | Efecto resaltador |

### Tapas (color de cada materia: tapa del cuaderno, pestañas, acentos de su sección)
Cada materia elige una **tapa** de la paleta. Cada tapa tiene tres valores: el fondo de la tapa, su versión oscura (texto sobre `paper` y fondo del botón principal con `text-light`) y su versión sobre `ink` (texto y bordes sobre `ink` e `ink-soft`).

| Tapa | Fondo | Oscuro | Sobre `ink` |
|---|---|---|---|
| petróleo | `#1F4E5F` | `#1F4E5F` | `#378CAA` |
| mostaza | `#C8962E` | `#866002` | `#C8962E` |
| terracota | `#B5523B` | `#AA4832` | `#CB654E` |
| verde botella | `#3E6B48` | `#3E6B48` | `#5F8D68` |
| ciruela | `#5B3A5E` | `#5B3A5E` | `#9B779E` |
| pizarra | `#4A5560` | `#4A5560` | `#78848F` |
| vino | `#732D39` | `#732D39` | `#BA6D76` |
| cobre | `#804D21` | `#804D21` | `#AD774C` |
| oliva | `#737734` | `#666A26` | `#828744` |
| jade | `#489992` | `#1A726C` | `#489992` |
| añil | `#39417D` | `#39417D` | `#737FC1` |
| malva | `#816FA3` | `#705E91` | `#8C7AAE` |

- Todas las tapas cumplen AA (4,5:1) en sus usos, se usen o no. Los datos de la materia nombran su tapa; los valores viven aquí.
- **Texto de la materia sobre papel** (`materia-texto`): texto, bordes y trazos en el color de la materia sobre `paper`. Es la versión oscura en claro y la versión sobre `ink` en el papel de noche. La versión oscura como fondo (con `text-light`) no cambia de modo.
- Dos materias del mismo semestre no comparten tapa, y dos vecinas en el estante tampoco; con muchas materias, los colores se repiten entre semestres y el nombre del cuaderno es siempre la señal principal.
- Dentro de una materia, su color es el único acento. No se mezclan colores de materias en la misma vista, salvo en la portada y en el menú «Materias». Única excepción: los colores fijos de la memoria (Pila, Heap y punteros, «Superficies y memoria»), iguales en todas las materias porque dicen qué es cada cosa, no de qué materia es.

### Colores de apoyo
| Token | Valor | Uso |
|---|---|---|
| `success` | `#2F6B3A` | Acierto sobre `paper` (siempre con icono y texto) |
| `error` | `#A23B2A` | Error sobre `paper` (siempre con icono y texto) |
| `success-ink` | `#7CC08A` | Acierto sobre `ink` e `ink-soft` |
| `error-ink` | `#EE8A78` | Error sobre `ink` e `ink-soft` |
| `note` | `#F7E9A0` | Fondo de la nota adhesiva |
| `focus-paper` | `#1C1A17` | Indicador de foco sobre `paper` |
| `focus-ink` | `#F4D35E` | Indicador de foco sobre `ink` e `ink-soft` |

### Superficies y memoria
| Token | Valor | Uso |
|---|---|---|
| `surface` | `#FBF8F2` | Tarjeta del bloque vivo sobre `paper` (nivel 1); también «La frase», «Claves de este subtema» y la cápsula del código en línea |
| `panel` | `#F2EDE3` | Dentro de una tarjeta: mensaje o pausa del paso y botones secundarios (nivel 2) |
| `stack` | `#E6F1EF` | Fondo de la zona Pila |
| `stack-accent` | `#1A726C` | Título y filete de la Pila |
| `stack-accent-ink` | `#489992` | Título y filete de la Pila en el papel de noche |
| `heap` | `#F7EFDD` | Fondo de la zona Heap |
| `heap-accent` | `#866002` | Título y filete del Heap |
| `heap-accent-ink` | `#C8962E` | Título y filete del Heap en el papel de noche |
| `pointer` | `#5B3A5E` | Direcciones y valores que son punteros |
| `pointer-ink` | `#C9A2C2` | Direcciones y punteros en el papel de noche |

- **Tres niveles:** la página (`paper`), la tarjeta del bloque vivo (`surface`) y los paneles dentro de ella (`panel`); el código va hundido en `ink`. La teoría se lee sobre el papel; lo que se experimenta va en tarjeta. Solo dos piezas de la teoría van sobre `surface`, para que no floten sobre el papel: «La frase» (cita, sin sombra) y «Claves de este subtema» (tarjeta discreta, sin banda de cabecera) (§4.4).
- **Cabecera del bloque vivo:** banda de la tapa sobre `ink` al 14 % sobre `surface`, con la etiqueta en `materia-texto` al 70 % con `text-dark`. Sale de la tapa de cada materia y vale en los dos modos; un test mide las 12 tapas (etiqueta ≥ 5,5:1).
- Pila, Heap y punteros reutilizan los tonos de las tapas jade, mostaza y ciruela y el `code-preprocessor`: siempre los mismos y siempre con su nombre escrito.

### Resaltado de código (sobre `ink` o `ink-soft`)
| Token | Valor | Uso |
|---|---|---|
| `code-base` | `#ECE7DD` | Texto normal, nombres y signos |
| `code-keyword` | `#F4D35E` | Palabras reservadas (`void`, `int`, `new`, `return`) |
| `code-type` | `#7FB8C9` | Clases y tipos propios (`Nodo`, `Pila`) |
| `code-string` | `#D9B98C` | Textos y caracteres |
| `code-number` | `#E8A06B` | Números |
| `code-preprocessor` | `#C9A2C2` | `#include` y demás directivas |
| `code-comment` | `#8C867B` | Comentarios (sin cursiva) |

### Papel de noche (modo oscuro automático)
Con `prefers-color-scheme: dark`, las páginas de papel (cuaderno abierto y unidades) cambian sus tokens de papel por estos. Es automático: no hay interruptor ni preferencia guardada. La portada y la ficha ya son `ink` y no cambian.

| Token sobre papel | Claro | Noche |
|---|---|---|
| `paper` | `#F2EDE3` | `paper-noche` `#121110` |
| `paper-line` | `#D9D2C3` | `paper-line-noche` `#35322B` |
| `text-dark` | `#1C1A17` | `text-light` `#ECE7DD` |
| `muted-paper` | `#716B60` | `muted-noche` `#A19B8F` |
| `highlight` | `#F4D35E` al 55 % | `highlight-noche` `#F4D35E` al 30 % |
| `success` | `#2F6B3A` | `success-ink` `#7CC08A` |
| `error` | `#A23B2A` | `error-ink` `#EE8A78` |
| `focus-paper` | `#1C1A17` | `focus-ink` `#F4D35E` |
| `surface` | `#FBF8F2` | `ink-soft` `#1A1916` |
| `panel` | `#F2EDE3` | `panel-noche` `#24221E` |
| `stack` | `#E6F1EF` | `stack-noche` `#172624` |
| `stack-accent` | `#1A726C` | `stack-accent-ink` `#489992` |
| `heap` | `#F7EFDD` | `heap-noche` `#29241A` |
| `heap-accent` | `#866002` | `heap-accent-ink` `#C8962E` |
| `pointer` | `#5B3A5E` | `pointer-ink` `#C9A2C2` |

- Casi todo reutiliza los pares sobre `ink`, que ya cumplen AA. Valores nuevos: `paper-noche` (la página baja por debajo de `ink-soft` para que las tarjetas, en `ink-soft`, se separen sin perder ningún par ya medido), `paper-line-noche`, `muted-noche` (el secundario sube: sobre los paneles, `muted` no llegaba a 4,5:1), `highlight-noche` y los fondos de panel, Pila y Heap.
- `materia-texto` pasa a la versión sobre `ink` de la tapa. Los fondos en la versión oscura (botón, botón pulsado, pestaña, encabezado de clase) no cambian: igual que en la ficha.
- El grano se invierte: en el papel de noche solo oscurece, para no bajar el contraste del texto claro. Las sombras toman la sombra sobre `ink`.
- La nota adhesiva y el libro son objetos: conservan su color claro y su tinta.
- Todo bloque sobre `ink` dentro del papel (código, Estudio, simulador, traza, huecos) lleva un filete de 1 px en `paper-line-noche`, para que no se funda con el papel en pantallas OLED o con poco brillo.
- Solo en pantalla: al imprimir, siempre en claro.

### Tipografía (licencias libres para web)
| Rol | Fuente sugerida | Uso |
|---|---|---|
| Display | Instrument Serif (o Fraunces) | Título del sitio, nombres de materias, títulos de unidad |
| Texto | IBM Plex Sans (o Geist) | Cuerpo, interfaz |
| Código | JetBrains Mono | Código, datos, etiquetas técnicas |
| Mano | Caveat | Solo notas al margen y notas adhesivas, con moderación |

- Escala: display 96–160 px en la portada, 56 px en títulos de materia, 36 px en unidades; cuerpo de 18 px con línea de 1,65; ancho de lectura máximo de 68 caracteres.
- Pesos que se cargan: IBM Plex Sans 400, 400 cursiva y 600; Instrument Serif 400 y 400 cursiva (la cursiva, solo en la portada, para «Vivo» en el título); JetBrains Mono 400; Caveat 500 (solo en páginas con notas a mano). Solo el subconjunto latino. Nunca negrita ni cursiva sintéticas.
- Respaldo con medidas ajustadas: mientras llega cada fuente, el texto se pinta con una del sistema (Arial para IBM Plex Sans, Georgia para Instrument Serif, Courier New para JetBrains Mono) escalada para ocupar lo mismo, con el mismo peso, estilo y caracteres que la propia, para que el cambio no mueva la página. Donde esas fuentes no están, se usa la del sistema. Caveat no lleva respaldo ajustado.
- En celular, el título de la portada es fluido de 56 a 160 px: a 96 px no cabe en una pantalla de 375 px sin desplazamiento horizontal.

### Texturas y detalles físicos
- Grano de papel muy sutil sobre `paper` (ruido al 3–4 %).
- Libros de tapa dura en CSS 3D: lomo sólido del color de la tapa con un brillo leve en la arista y canto de hojas crema con renglones finos (16–22 px) arriba y al costado; sombra proyectada sobre el libro siguiente.
- Resaltador que se "pinta" detrás de una frase clave al entrar en pantalla.
- Notas adhesivas ligeramente giradas (±2°) para avisos o tips.
- Sello de "última revisión: [fecha]" en cada unidad.

### Espacio, sombra y movimiento
- Espacios en múltiplos de 4 px: 4, 8, 12, 16, 24, 32, 48, 64 y 96.
- Sombra suave (tapa y tarjeta): `0 1px 2px` al 12 % y `0 10px 28px` al 16 %, en `ink`. Sobre `ink`: negro al 40 % y al 55 % (`0 2px 4px`, `0 14px 36px`). Sombra ligera (nota adhesiva): `0 1px 2px` al 14 % y `0 4px 10px` al 10 %.
- Curva de salida: `cubic-bezier(0.22, 1, 0.36, 1)`, sin rebote. Respuesta de botones y enlaces: 150 ms.

## 3. Mapa del sitio

```
/                         Portada: el estante de cuadernos
/materias/[materia]       Ficha de la materia (cuaderno cerrado + datos del sílabo)
/materias/[materia]/abrir Índice del cuaderno abierto (unidades)
/materias/[materia]/[u]   Página de una unidad (contenido vivo)
/materias/[materia]/repaso Preguntas y tarjetas de repaso
/trabajos                 Galería de trabajos y proyectos
```

## 4. Páginas

### 4.1 Portada
- **Hero:** centrado en `100svh`: título "Cuaderno Vivo" monumental en serif sobre `ink`, centrado; enmarcado por un ornamento botánico fino (ramas de trazo apagado, hojas crema y brotes en colores de la paleta) detrás de las letras, que se dibuja al cargar en menos de 5 s y después solo se inclina levemente hacia el puntero; lema discreto y filtros tipográficos centrados (Área y Semestre; el activo, con un subrayado fino; zonas táctiles de 44 px o más; el contador, solo para lectores de pantalla). Debajo, pegado a la base del título, el **estante en cascada**: los libros de todas las materias en una fila diagonal escalonada, girados con `rotateY` para dejar ver el lomo con su nombre corto y el grosor de las hojas en el canto. De cada libro tapado se ve una franja con su lomo y el borde de la portada. Al pasar el cursor, los cuadernos cercanos suben en una ola suave y se inclinan levemente; mientras dura, la ola puede pasar por delante del título. Con el foco del teclado, el cuaderno sube completo y queda al frente. Al hacer clic, vuela al centro y se pasa a la ficha. Al abrir la página, los cuadernos entran escalonados (menos de 1 s). Si no caben con una franja de al menos 56 px, la fila se desplaza en horizontal con botones de anterior y siguiente.
- **Presentación:** un párrafo en primera persona (quién eres, qué es el sitio) que se revela palabra por palabra al hacer scroll.
- **Línea del semestre:** una línea horizontal con hitos (inicio, parciales, proyectos, finales) y un marcador de "hoy" que avanza solo.
- **Accesos:** "Últimas unidades agregadas" (3 tarjetas) y enlace a Trabajos.

### 4.2 Ficha de la materia
- A la izquierda, el cuaderno cerrado de la materia, girando lento en 3D (se puede arrastrar para rotarlo).
- A la derecha, en columna: nombre, créditos, horario y una descripción breve del sílabo.
- Un anillo de progreso con el porcentaje de unidades documentadas.
- Botón principal "Abrir cuaderno". Al pulsarlo, la tapa se abre, el fondo pasa de `ink` a `paper` y aparece el índice.

### 4.3 Cuaderno abierto (índice)
- Una doble página: a la izquierda, la tapa de la materia (la misma de la ficha), su resumen y los objetivos del sílabo cuando existan; a la derecha, el índice de unidades en renglones. Cada unidad está «publicada» (enlace) o «en preparación» (sin enlace y con la etiqueta escrita).
- **Pestañas** en el color de la materia salen del borde derecho, una por unidad, para saltar directo a una unidad publicada.
- **«Mapa del sílabo»**, debajo de la doble página: las unidades como paradas unidas por un camino; al tocar una parada se abre un panel lateral con sus subtemas y, si está publicada, el enlace para leerla. Funciona sin JavaScript.

### 4.4 Página de unidad
- Diseño editorial de lectura: columna central de texto y columna de margen a la derecha para notas a mano, definiciones y referencias.
- Encabezado con número grande de unidad ("03") en el color de la materia, título y sello de última revisión. Debajo, el selector de modo de lectura, con «Resaltar claves» a su derecha y la línea del modo activo en la fila siguiente (§5). Entre los controles (o el índice) y «La frase» queda un respiro de 48 px en todos los anchos.
- **«La frase»:** cita destacada en una tarjeta sutil: fondo `surface`, filete `paper-line`, filete izquierdo de 4 px en `materia-texto`, radio 14 px y sin sombra; la etiqueta en mayúsculas pequeñas `muted-paper` y la frase en display. Al imprimir, sin fondo.
- **«La idea»:** viñetas con su rótulo en negrita (peso 600) cuando empiezan con uno («**Idea central:** …», «**Costo:** …»): un texto de hasta 40 caracteres sin punto ni punto y coma antes del primer «: ». En una unidad, o todas las viñetas llevan rótulo o ninguna.
- **Código en línea** en la prosa (párrafos, listas, tablas, definiciones, notas y claves): cápsula `surface` con filete `paper-line`, relleno de 0,2 em × 0,35 em y radio de un tercio; el texto conserva su color (AA sobre `surface` en claro y en noche) y se parte solo si no cabe en la columna. No la llevan el código en bloque ni lo que ya tiene fondo propio (simulador, Estudio, código completo, fórmulas, dibujo de la memoria). Al imprimir, sin fondo.
- **Bloques disponibles:** texto, definición (con borde en el color de la materia), nota adhesiva, código (fondo `ink`, tipografía mono, con botón de copiar), fórmula, tabla, figura con pie y el **bloque vivo**.
- **Bloque vivo por materia** (al menos uno en cada unidad donde tenga sentido):
  - Estructura de Datos: visualizador paso a paso (pilas, colas, listas, árboles) con botones para insertar y quitar.
  - Estadística: simulador de distribuciones con controles deslizantes (media, desviación, tamaño de muestra).
  - Usabilidad: tarjetas de heurísticas que se voltean con un ejemplo bueno y uno malo.
  - Modelos de Procesos: diagrama de proceso que se anima tarea por tarea.
- Al final: "Unidad anterior / siguiente" como esquinas de página que se doblan al pasar el cursor.
- **Ancho y navegación:** en escritorio ancho (≥ 80rem), el índice de subtemas queda fijo a la izquierda con "↑ Inicio de la unidad"; por debajo, un enlace fijo "Subtemas ↑" lleva a él. Hay un solo índice: el mismo que, en pantallas más estrechas, va bajo el encabezado. Desde 80rem, la rejilla es «sobrante · índice · lectura (68 caracteres) · margen · sobrante»: la lectura queda en el eje de la pantalla y lo que sobra se reparte a los dos lados. El código completo, el bloque vivo y el bloque Estudio ocupan lectura + margen; en la Práctica, que no tiene notas al margen, también Parsons, «Encuentra el bug» y las tarjetas de los propuestos (con «Antes de tocar el teclado» a la derecha del enunciado cuando cabe); el texto suelto sigue en 68 caracteres. El código completo no parte sus líneas; el del bloque vivo, el de Estudio y el de los huecos (con la revisión del nivel 3), sí, con sangría colgante.
- **Ritmo:** cada subtema empieza con 96 px de aire, una marca corta de 3 px en `materia-texto` y un filete `paper-line` bajo el título.
- **Índice limpio:** los enlaces de subtema van sin subrayado fijo (los distinguen la lista, el color de la materia y la zona de 44 px); se subrayan con el cursor encima o con el foco del teclado.
- **Avance de la visita:** el índice marca el subtema actual (filete de 3 px en `materia-texto`, fondo de cabecera, negrita y «●»; `aria-current="location"`) y los vistos con «✓» (y «visto» para lectores de pantalla); arriba, dos líneas fijas: «Vas por 0.4» y «3 de 7 vistos en esta visita», con una barra de 4 px. Un subtema cuenta como visto tras unos segundos seguidos como el actual (saltar por encima no lo cuenta). No se guarda: cada visita empieza de cero. Sin JS no aparece.
- **Secciones y navegación en el índice:** el índice lista, bajo un filete, las secciones fijas de la unidad (Errores típicos, En papel, Práctica, Recordar, Tarjetas; las que el modo oculta, tampoco aparecen) y el seguimiento las recorre («Vas por Práctica»); la cuenta de vistos sigue siendo solo de subtemas. Al pie, bajo otro filete y en todos los anchos, una lista vertical: «Índice del cuaderno», la unidad anterior («← 0 · Antes de empezar») y la siguiente («1.2 · Recursividad →»), con su número y su nombre y solo si existen; un nombre largo se parte dentro de su enlace, sin signos sueltos entre enlaces. Por debajo de 80rem, las secciones van en una sola fila de enlaces que se parte en líneas. Si la columna fija se desplaza por dentro, la entrada actual se mantiene a la vista sin mover la página.

### 4.5 Repaso
- Preguntas tipo examen en acordeón sobre fondo oscuro con textura de semitono.
- Modo tarjetas: pregunta en el frente, respuesta al voltear, con "Lo sé / Repasar" (guardado en el navegador).
- **Repaso rápido de una unidad** (modo de lectura, §5 «Selector de modo de lectura»): la frase, «Lo que tienes que recordar», las tarjetas y, al final, la **hoja del código núcleo** (§5). Se imprime: sin fondos ni sombras, y la hoja empieza en una página aparte.

### 4.6 Trabajos
- Galería oscura de tarjetas, una por trabajo o proyecto, filtrable por materia. Al pasar el cursor, la tarjeta se ilumina con el color de su materia.
- Cada trabajo abre una ficha con descripción, qué aprendiste y enlaces.

### 4.7 Navegación y pie
- **Barra superior** mínima y transparente sobre la portada. "Materias" despliega un panel con las materias agrupadas por semestre; cada una es una fila compacta con su mini tapa, nombre, área y estado. El panel tiene alto máximo y desplazamiento propio.
- **Pie de página:** un cajón de escritorio que se abre al llegar al final y muestra enlaces, contacto y el archivo de semestres anteriores.
- **Carga entre vistas:** una espiral de cuaderno que se dibuja trazo a trazo (máx. 1 s; si carga antes, no se muestra).

## 5. Componentes base

| Componente | Reglas |
|---|---|
| Libro (tapa dura) | Proporción 2:3; portada ilustrada propia a sangre (imagen local optimizada a WebP en el build) o, si la materia aún no tiene imagen, una portada tipográfica con el color de la tapa; lomo con el nombre corto en vertical; canto de hojas en 3D; sombra suave. Es un objeto: en el papel de noche conserva su canto crema. Se reutiliza en portada, menú, ficha y tarjetas. Tamaños: estante, menú, ficha y tarjeta. |
| Pestaña de unidad | Sale del borde derecho de la hoja: lado pegado recto y lado exterior con radio de 14 px; número en mono a 14 px; 44 px de alto. **Publicada:** fondo de la versión oscura de la tapa con `text-light` y sombra ligera; con el cursor o el foco se adelanta 8 px, el fondo se mezcla al 85 % con `ink` y toma la sombra suave (con reducir movimiento, sin desplazamiento); en el papel de noche lleva además un borde de 2 px en `materia-texto`, porque su fondo apenas se distingue del papel. **En preparación:** fondo `paper`, borde discontinuo de 2 px en `muted-paper` y número en `muted-paper`; no es enlace y no se adelanta. El estado nunca depende solo del color. |
| Tarjeta | Sin bordes duros: fondo `ink-soft` o `paper` y sombra; radio 14 px. |
| Bloque vivo | Simulador, Primera victoria, Parsons, «Encuentra el bug» y cada propuesto: tarjeta de nivel 1 (`surface` con sombra ligera; en el papel de noche, `ink-soft` sobre la página más oscura), filete `paper-line` y radio 14 px. Arriba, una banda de cabecera a todo el ancho (tinte de la tapa, «Superficies y memoria») con la etiqueta en mayúsculas pequeñas (simulador: «Experimenta · Simulador de memoria») y el título en display, separada por un filete. Dentro, los paneles y los botones secundarios en `panel`; el botón principal, más ancho y con un canto de 2 px en `ink`. La teoría corrida nunca va en tarjeta (solo «La frase» y «Claves de este subtema», §4.4). Al imprimir, sin fondos ni sombra. |
| Botón principal | Fondo de la versión oscura de la tapa (o `text-light` en la portada), texto en mayúsculas pequeñas, radio total. |
| Nota adhesiva | Amarilla pálida, fuente a mano, giro de ±2°, sombra ligera. Es un objeto: en el papel de noche conserva su color y su tinta. |
| Resaltador | Se pinta de izquierda a derecha en 600 ms al entrar en pantalla, una sola vez. |
| Estados del botón | Cursor encima: el fondo se mezcla al 85 % con `ink`, sube 1 px y toma la sombra suave. Pulsado: baja 1 px, sin sombra. Deshabilitado: fondo `paper-line` y texto `muted-paper` (sobre `ink`: `ink-soft` y `muted`), cursor de prohibido. Con reducir movimiento, sin desplazamiento. Zona táctil mínima de 44 px. |
| Foco | Contorno de 3 px separado 3 px: `focus-paper` sobre papel y `focus-ink` sobre `ink`. Solo al usar el teclado (`:focus-visible`). Nunca se quita sin reemplazo. |
| Acierto y error | Color de apoyo más un icono (✓ o ✗) y un texto que dice qué pasó; nunca solo color. |
| Simulador de memoria | Bajo la cabecera, «Cómo recorrerlo» (solo si el escenario tiene preguntas clave): tres opciones de radio de 44 px en una fila, **Guiado** (al empezar, sin guardar la elección), **Practicar** y **Continuo**, con la ayuda de la elegida en una línea debajo (ver «Pausa de predicción»). Debajo, las pestañas del escenario y los controles: fila principal «← Anterior \| Siguiente →» (Siguiente es el botón principal), la barra «Paso n de N» con su deslizador en una fila, la fila «Inicio · Reproducir» (desde 48rem, en la misma fila que la principal; con ratón, cierra la fila un recordatorio discreto «← → pasos» con sus teclas, oculto en táctil y sin JS) y el mensaje del paso, con «Ver pista» junto a él. El mensaje reserva solo dos líneas y crece con su texto: nunca se reserva el alto del texto más largo con copias invisibles (el bloque puede crecer al pulsar Siguiente; al cargar y al montar no se mueve nada). Debajo, desde 48rem, dos columnas: la memoria (~42 %) y el código (~58 %), con la Pila sobre el Heap dentro de la columna de memoria y los tramos de «Ver:» en una sola fila a 1280 px y más; en celular, el código encima del dibujo. **Heap condicional:** si ningún paso de una variante usa `new`, no se pinta la zona Heap (ni en el build ni en la isla, también con «Tus datos») y la Pila ocupa todo el ancho. Las flechas hacia un destino de arriba o de abajo salen por carriles separados según la distancia, las largas por fuera de las cortas. Al pie, «Lápiz / Sin pista», la velocidad y los atajos. Sobre el código, su encabezado (ver «Encabezado y tramos del código»). El código va en una caja con tope de alto (`min(60vh, 30rem)` desde 48rem; unas 6 líneas en celular) que se desplaza por dentro para seguir la línea activa: solo la caja, nunca la página, y sin animación con reducir movimiento; la caja es enfocable para desplazarla con el teclado. Con JS, el bloque se pinta desde el principio con el dibujo del paso 1 y los controles inactivos (fondo `paper-line`, texto `muted-paper`): al montarse no cambia de alto. Sin JS, si la parte viva no carga y al imprimir: los estados fijos y el código entero. |
| Encabezado y tramos del código | El nombre del archivo y el rango real que se ve, en `muted-paper`: «main.cpp · main() · líneas 28–62 de 62» o «Archivo entero · 62 líneas». Debajo, «Ver:» y los tramos con nombre como pastillas de 44 px con su estado pulsado: la función del paso a paso (al empezar), las funciones del mismo archivo que esta llama y «Archivo entero». Los tramos salen del archivo en el build (cada función, de su cabecera a su llave de cierre): ninguno se escribe a mano. En la caja, arriba y abajo, una fila en `code-comment` dice qué queda fuera («↑ Líneas 1–27: #include, TAM, MAX_ABS y leerEntero(). Elige «Archivo entero» para verlas.»). En la función del paso a paso, los tramos de relleno (lectura y validación de datos) colapsan en una línea resumen: «⋯» en lugar del número y el texto en `code-comment`, sin cursiva (la mono solo trae el estilo normal), con el rango escrito («(líneas 30–39)»); si el paso cae dentro, el resumen toma el estado de línea activa. En los demás tramos no se colapsa nada. La elección no se guarda y vale para cada variante por separado. Sin JS y al imprimir, el archivo entero, con «Archivo entero · n líneas». |
| Pausa de predicción | Ocupa el sitio del mensaje del paso; el dibujo no cambia hasta responder o saltar. Panel (`panel`) con filete izquierdo de 2 px en `materia-texto` (como las pistas, para no confundirlo con el foco). Etiqueta «Antes de avanzar · Paso n de N» en mayúsculas pequeñas, en el color de la etiqueta de la cabecera (sobre el panel de noche, `materia-texto` no llega a AA), la pregunta en negrita y tres opciones como botones de ancho completo (44 px, radio 14 px, fondo `surface`, borde `paper-line`, texto a la izquierda). Al responder: la correcta con ✓ y borde de 2 px en el color de acierto, la elegida si falló con ✗ y borde de error, y el porqué escrito («✓ Sí. …» o «✗ No. … La correcta: …»); «Ver el paso» muestra el cambio. Debajo, «Saltar». «Reproducir» se detiene en cada pausa; Siguiente o → con la pausa a la vista la saltan. Así es en **Practicar**. En **Guiado**, la pregunta no frena: debajo del mensaje, el mismo panel siempre a la vista; al llegar al paso, con la etiqueta «Pregunta clave · Línea n», la pregunta en negrita y la respuesta escrita con ✓ y su porqué, y entre una pregunta y otra, «Preguntas clave» y en qué líneas salen. Su alto es el de lo que dice: sin copias invisibles ni huecos, crece al llegar a una pregunta y vuelve al salir. Siguiente y Reproducir siguen (Reproducir se queda el doble de tiempo en ese paso). En **Continuo**, no aparece. Cambiar de modo con una pausa a la vista muestra el paso que esperaba. Sin JS y al imprimir: bajo los estados fijos, cada pregunta con sus opciones a la vista y «Ver la respuesta» plegado. |
| Estados del simulador de memoria | **Zonas:** la Pila sobre `stack` y el Heap sobre `heap` (solo si el escenario usa `new`), cada una con un filete superior de 3 px y su título en su acento (`stack-accent`, `heap-accent`); los marcos y los bloques, sobre `surface`. El dibujo es compacto: sus párrafos y listas no toman el margen de párrafo de la teoría; el nombre del marco y la cabecera del bloque llevan 4 px debajo, y las etiquetas, 4 px encima. Vale igual en el simulador, «Primera victoria» y «Antes de tocar el teclado». **Direcciones y punteros:** en `pointer` (una referencia, que no tiene dirección, sigue en `muted-paper`). **Línea activa:** banda `ink-soft` y filete amarillo `focus-ink` (el resaltador sobre `ink`). **Recursión:** cada marco lleva bajo su nombre la línea de retorno en mono `muted-paper` a 12 px («vuelve a main · línea 9»; `main` no la lleva). El marco de la llamada en curso lleva un borde de 2 px en `materia-texto` y «en curso» escrito junto al nombre. Al ejecutar `return`, el marco muestra al pie «↩ devuelve 6» (fondo `highlight`, borde de 1 px en `materia-texto`, `text-dark`, mono); en el paso siguiente el marco desaparece y el valor aparece donde lo esperaban, con el estado «Cambió en este paso» y «recibió 6 de factorial(3)» escrito debajo. Desde 5 marcos, los que esperan se compactan en una línea (nombre, parámetros y línea de retorno); el activo y `main` siguen completos. La pila sigue creciendo hacia abajo: `main` arriba, la llamada en curso al final. Los escenarios sin recursión no llevan nada de esto. **Arreglo dentro de un objeto** (`int datos[5]` de una pila o una cola estática): el campo ocupa la fila, con «datos int[5]» arriba y debajo una tira de celdas pegadas del mismo ancho (2,75 rem o menos; borde de 1 px `text-dark`, fondo `surface`, valor en mono centrado) y el índice bajo cada una en mono `muted-paper` a 12 px. Los marcadores (`tope`, `frente`, `fin`) van bajo su celda, «↑ tope» en `text-dark`, 12 px y peso 600, cada uno en su fila fija (sin pisarse). Una celda fuera de la estructura (su valor sigue en la memoria, pero ya no cuenta) lleva borde discontinuo `muted-paper`, sin fondo y el valor en `muted-paper`, y una línea escrita debajo dice cuáles («Fuera de la pila: [2] a [4].»); en una circular, otra línea dice la vuelta («Circular: después de [4] sigue [0].»). La celda que cambió, con contorno de 2 px `materia-texto`, fondo `highlight` y negrita. Capacidad de 1 a 6. **Flechas de Heap a Heap que suben** (`ant`, la vuelta de una circular): entran en la cabecera del destino 12 px más abajo que las que bajan y por un carril más afuera; ninguna curva pasa de 12 px fuera del dibujo. **Cambió en este paso:** borde en `materia-texto`, texto en negrita y fondo `highlight`, como recién pintado; todo su texto (tipo, dirección, puntero, `NULL`) pasa a `text-dark`, porque sobre el resaltador no llegan a AA ni `muted-paper` ni, en el papel de noche, `pointer`. **`NULL`:** texto en `muted-paper`, sin flecha. **Liberado:** borde discontinuo en `muted-paper`, rayado de papel y la etiqueta «liberado» escrita. **Fuga y colgante:** color de error, borde de 3 px, ✗ y texto; el puntero colgante, además, con flecha discontinua. Ningún estado depende solo del color. |
| Estudio | Artefacto (código sobre `ink` o diagrama de clases sobre `paper`) con un panel de explicación pegado a su derecha (≥ 64rem); por debajo de 64rem, la explicación va bajo la línea tocada del código o, en el diagrama, justo debajo del diagrama, con la parte tocada resaltada y la explicación a la vista. Desde 64rem, el artefacto mide como máximo `min(78vh, 44rem)` de alto y se desplaza por dentro: cabe en pantalla, deja aire y la rueda sigue bajando la página al llegar a su final. Por debajo de 64rem no tiene tope de alto: crece con la página, para que la explicación bajo la línea tocada no quede en un desplazamiento dentro de otro. Las líneas largas se parten con sangría colgante. El panel muestra la referencia (línea o parte) con su tipo, una frase corta y "Más teoría" plegado, con un triángulo que gira al abrirse (▸ / ▾); con "Más teoría" abierto, la referencia queda fija arriba del panel. |
| Estados de Estudio | **Cursor encima:** en el código, banda `ink-soft`; en el diagrama, fondo `paper-line`. Solo señala que se puede elegir: no cambia el panel. **Activa** (clic, toque, ↑ ↓ o Intro): en el código, banda `ink-soft`, filete de 3 px en `focus-ink` y el número de línea en una pastilla `focus-ink` con texto `ink` (la mono solo trae el peso 400: nada de negrita falsa); en el diagrama, fondo `highlight` y borde de 2 px en `materia-texto`. En un tramo, el filete recorre todas sus líneas. **Foco:** el del sitio. La parte activa nunca se marca solo con color. |
| Clave y bloque crítico | **Clave:** término de la teoría en negrita con un subrayado punteado discreto en `muted-paper`, que la distingue de una negrita cualquiera; el código de una clave va sin negrita (la mono solo trae el peso 400). **Bloque crítico:** etiqueta "Crítico" escrita en mayúsculas pequeñas y filetes de 2 px arriba y abajo, en `materia-texto`; se ve también en Esencial y no depende del color. **Lista "Claves de este subtema":** al final de cada subtema con claves, en una tarjeta discreta (`surface`, filete `paper-line`, radio 14 px y sombra ligera, sin banda de cabecera; al imprimir, sin fondo ni sombra), con el título en mayúsculas pequeñas `materia-texto` y cada término y su significado (en una fila desde 40rem; apilados en celular); se ve en Completo y Esencial y se imprime. |
| Selector de modo de lectura | «Modo de lectura» en `muted-paper` y tres pastillas de 44 px con radio total y su estado pulsado: Completo, Esencial y Repaso rápido (pulsada: fondo de la versión oscura de la tapa, `text-light`, peso 600). Debajo, en su propia fila, una línea en `muted-paper` a 14 px con el nombre del modo activo en `text-dark` y peso 600 y qué muestra: «Completo: toda la unidad: la teoría entera, el papel, la práctica y las tarjetas.», «Esencial: la idea, lo básico de cada subtema y los errores típicos; sin práctica ni tarjetas.», «Repaso rápido: la frase, lo que tienes que recordar, las tarjetas y el código núcleo; sin teoría.». Las tres líneas ocupan la misma celda: su alto es el de la más larga desde el primer pintado, así aplicar el modo guardado no mueve nada. Cada botón la tiene como descripción accesible, y el aviso al cambiar la repite. En celular, la línea va antes de «Resaltar claves», junto a sus botones. Con JS, el selector, su línea y «Resaltar claves» se pintan desde el principio con Completo marcado; al aplicarse el modo guardado cambian el botón marcado y la línea, en su sitio (esperar ocultos retrasaba el LCP: la línea era el texto más grande de la primera pantalla en celular). Sin JS, ni el selector ni la línea se ven (se lee en Completo); al imprimir, tampoco. |
| Resaltar claves | Interruptor (no un cuarto modo) a la derecha del selector de modo, con la misma pastilla y una marca propia: un cuadro que se llena de `highlight` con una ✓ al activarse. Solo aparece si la página tiene alguna clave o bloque crítico, pintado desde el principio junto al selector de modo (sin saltos); se oculta en Repaso rápido, donde la teoría no se ve. **Activo:** el texto corrido de la teoría pasa a `muted-paper` (AA, nunca opacidad); las claves pierden el punteado y toman el fondo `highlight` con `text-dark` (el código en línea de una clave deja su cápsula transparente para que se vea el resaltador); el bloque crítico y la lista quedan en tinta plena, sin fondo. No se atenúan los títulos, el término de una definición, la nota adhesiva, el resaltador ni los bloques con fondo propio (código, Estudio, simulador). No se guarda: cada visita empieza con la lectura normal. Al imprimir no se atenúa nada. |
| Primera victoria | Bloque de la teoría al inicio del subtema que estrena la idea. Bloque vivo (como el simulador): cabecera con la etiqueta «Primera victoria · 60 segundos» y el título en display. Cada paso: la línea sobre `ink` con su número en `muted`, la pregunta en negrita y «Ver la respuesta» plegado (`materia-texto`, 44 px), con la frase del motor, la idea del paso y el dibujo de la pila (los estados del simulador; sin heap si no se usa). Sin JS; se ve en Esencial; al imprimir, las respuestas abiertas. |
| Antes de tocar el teclado | Ficha con las reglas de la Tarjeta (paper, sombra suave, radio 14 px) y, en el papel de noche, además un filete `paper-line` (la sombra no se ve sobre el papel oscuro). Etiqueta en mayúsculas pequeñas `materia-texto`, una línea de guía en `muted-paper` y las 4 preguntas fijas, numeradas en mono `materia-texto` y separadas por filetes `paper-line`, cada una con su respuesta plegada (44 px); la 4.ª trae el dibujo de la memoria, sin flechas: el puntero se lee por la dirección. Antes del Estudio de una clase clave (solo Completo) y en el propuesto entre el enunciado y las pistas. Al imprimir, solo las preguntas. |
| Pistas por nivel | Tres por propuesto, en orden fijo, cada una dentro de la anterior (sin JS), con filete izquierdo de 2 px `paper-line`. Antes de abrir, el resumen dice el número, el nivel en `materia-texto` y qué ayuda da en `muted-paper`: «Pista 1 de 3 · En papel (la idea, sin código)», «· En memoria (punteros y quién libera)», «· Estructura (esqueleto o condición clave)». Después, «Solución · código completo», que tapa con fondo de papel el borde de la tarjeta donde lo cruza. El nivel va escrito, nunca solo color. |
| Problema de Parsons | En la Práctica (solo Completo), antes de los huecos. Bloque vivo (como Primera victoria); en celular, relleno de 12 px a los lados. Cabecera con la etiqueta «Ordena el código · n líneas, m sobran» y el título en display; debajo, la consigna y, con JS, una línea de ayuda en `muted-paper` («Arrastra una línea (en celular, por ⋮⋮), o tócala y toca dónde va. ↑ y ↓ también la mueven.»). El código sobre `ink`: la cabecera y el cierre de la función fijos; entre ellos, los bloques, cada uno con su agarre «⋮⋮» a la izquierda (botón de 2rem de ancho y todo el alto del bloque, mínimo 44 px; `muted`, filete `muted` y texto `code-base` con el cursor encima; elegido: fondo `focus-ink`, texto `ink`), su número de lugar en `muted`, sus líneas con sangría colgante y tres botones de 44 px sobre `ink` (borde `muted`, radio total): «↑», «↓» y «No va» (pulsado: fondo `focus-ink`, texto `ink`); a la derecha desde 40rem, debajo del código en celular. Un bloque «No va» se tacha, pasa a `muted` y lleva filete discontinuo; sigue en su sitio. **Tres formas de mover, ninguna animada:** (1) arrastrar (desde 6 px de movimiento): con ratón, desde cualquier parte de la fila salvo «↑», «↓» y «No va» (cursor de agarrar sobre la fila); con dedo o lápiz, solo desde el agarre, para no quitarle a la página el desplazamiento vertical; el bloque toma fondo `ink-soft` y filete izquierdo discontinuo en `focus-ink`, y una línea de 3 px en `focus-ink` encima o debajo de otro bloque marca dónde caerá; cerca del borde de la ventana, la página se desplaza; soltar por encima o por debajo de la lista lo lleva al extremo; Escape lo devuelve a su lugar; (2) tocar una línea o su agarre la elige (fondo `ink-soft`, filete izquierdo de 3 px en `focus-ink`, agarre pulsado) y tocar otra la pone exactamente en su lugar; tocar la misma o Escape cancela; cualquier otro botón cancela la elección antes de actuar; (3) «↑» y «↓», la alternativa de teclado (WCAG 2.5.7). Un aviso para lector de pantalla dice el lugar nuevo y el foco se queda donde estaba. **Deshabilitado** («↑» del primero, «↓» del último y todo antes de montar), igual en cualquier fila: sin fondo, borde discontinuo y texto en `muted`. «Comprobar» (botón principal) y «Empezar de nuevo». Al comprobar: ✓ o ✗ en el lugar del número, filete de 3 px en el color de acierto o error sobre `ink` y la razón escrita bajo el bloque («✗ Fuera de orden.», «✗ No va. …», «✗ Sí va: …»); fuera de orden se marca solo lo que sobra de la subsecuencia ordenada más larga; cualquier cambio borra las marcas. Debajo, el resumen escrito («✓ Ordenado. …» o «✗ Todavía no: …»). «Ver la solución» plegado siempre, con el porqué del orden. Hay un solo orden válido: las líneas que podrían ir en cualquier orden van juntas en un bloque. El desorden es fijo. Con JS, el bloque se pinta desde el principio con los controles inactivos (sin salto); sin JS y al imprimir: los bloques con letras, la guía para ordenarlos en papel y la solución plegada. |
| Completa el código (huecos) | En la Práctica, después de Parsons. Selector de nivel con pastillas de 44 px (como el modo de lectura). **Niveles 1 y 2** y la vista sin JS: el código sobre `ink` con el color del resaltado (§2; el color sale del archivo entero, así un hueco dentro de una cadena o un comentario lo conserva) y cada línea partida con sangría colgante (como el Estudio): nunca se corta a la derecha. Los huecos, campos con subrayado de 2 px en `focus-ink` sobre `ink-soft`; al revisar, subrayado y ✓ o ✗ en el color de acierto o error sobre `ink`. **Nivel 3 (de memoria):** si el archivo tiene dos funciones o más, arriba un selector nativo «Qué escribir» (44 px, borde `paper-line`, radio 14 px): «Archivo completo · n líneas» o una función con sus parámetros y sus líneas («simplificar() · líneas 17–34»); el rótulo del área nombra lo elegido. Bajo el rótulo, siempre a la vista en `muted-paper`: «La sangría, los espacios, las líneas en blanco y los comentarios no importan; el orden de las líneas, sí». Al revisar, el resumen escrito («✗ 12 de 49 líneas correctas · 3 con error, 2 faltan, 1 de más.») y la revisión línea por línea sobre `ink`: número de línea del archivo real en `muted`, ✓ o ✗ y la línea escrita con el color del resaltado y la sangría del archivo; cada fila con borde izquierdo de 3 px y fondo suave (10 % de `success-ink` o `error-ink` mezclado con `ink`; con más, el comentario no llega a AA), y un texto para lector de pantalla que dice el estado («Línea 18, con error. Escribiste: …»). La línea que falta dice «línea faltante» en `muted`; la que sobra va con «+» en lugar del número. Las filas con error o que faltan llevan «Ver la esperada» (botón de 44 px sobre `ink`, borde `muted`, radio total) que muestra solo esa línea (su nombre para el lector de pantalla dice el número de línea); «Ver la solución» sigue mostrando el archivo entero. «Colapsar las líneas correctas» (casilla, marcada al empezar): los tramos sin errores de 3 filas o más se pliegan en una fila «⋯ 7 líneas sin errores — mostrar» («sin errores» porque el tramo incluye llaves y comentarios, que no cuentan) (botón de ancho completo con el mismo aspecto, `aria-expanded`), dejando siempre una línea de contexto arriba y abajo de cada error. Una parte sin líneas que cuenten no se revisa (lo dice el aviso). Cambiar «Colapsar» vuelve a dibujar la revisión con todo cerrado. Editar el texto o cambiar de función quita la revisión anterior; lo escrito nunca se borra solo. Nada se guarda. |
| Encuentra el bug | En la Práctica (solo Completo), después de las trazas y antes de los propuestos. Bloque vivo; cabecera con la etiqueta fija «Encuentra el bug · una línea falla» (vale para fallos de memoria y de lógica: el `.bug` cambia una sola línea) y el título; debajo, la pregunta. Fragmento de 6 a 10 líneas sobre `ink` con los números reales del archivo y su nombre («main.cpp · líneas 57–65») en `muted`. Las líneas se eligen como en Estudio: una sola parada de Tab, ↑ ↓ Inicio Fin para recorrerlas, Intro o clic para elegir; las que solo cierran una llave no se eligen. Cursor encima: banda `ink-soft`. Elegida y no era: banda, filete de 3 px en `error-ink` y ✗ junto al número; queda marcada. La culpable: filete en `success-ink` y ✓. La respuesta va debajo, con filete izquierdo de 2 px en `materia-texto`: «✗ La 60 no es. (qué hace de verdad) Prueba otra.» o «✓ Esa es, la 61. (la causa)», y la «Corrección» sobre `ink`: «−» con la línea del fallo en `error-ink` y «+» con la buena en `success-ink`. «Empezar de nuevo» y «Ver la línea culpable» plegado. Sin salto al montarse; sin JS y al imprimir, el fragmento y la respuesta plegada. |
| Hoja del código núcleo | Al final del modo Repaso rápido, después de las tarjetas; solo en ese modo (sin JS, no: se lee en Completo, que trae el código completo). Título como los demás bloques y una línea guía en `muted-paper`. Un apartado por ejercicio propuesto con núcleo, en el orden de los propuestos, separado por un filete `paper-line`: el título del ejercicio en display y, en `muted-paper` a 14 px, «Núcleo: …» con lo que pide escribir. Por cada símbolo del núcleo, del archivo real en el build: la declaración en el `.h` (la clase entera, o la línea de la función) y su definición en el `.cpp`, sin guardas, `#include` ni comentarios; nada se escribe a mano. Cada tramo con su rótulo en mono `muted-paper` («Nodo.h · líneas 5–21 de 23») y el código sobre `ink` como el código completo, sin desplazamiento: las líneas largas se parten con sangría colgante. Los tramos van apilados (también en pantallas anchas). Sigue la notación guardada; sin copiar ni descargar. Desde 64rem ocupa lectura + margen. Se imprime solo desde Repaso rápido (en Completo no sale) y empieza en una hoja aparte; el código en `text-dark` sobre blanco con filete `paper-line` y sin colores. |
| Árbol de llamadas | Bloque vivo (cabecera «Experimenta · Árbol de llamadas» y el título). Controles como el simulador: «← Anterior \| Siguiente →» (Siguiente es el principal), «Reproducir» y *n* en «Tus datos» (de 1 a 6, con el tope escrito). Debajo, «Paso k de N · L llamadas de T · R repetidas» en `muted-paper` a 14 px y el mensaje del paso (reserva dos líneas y crece). El árbol sobre `panel` (radio 14 px): un nodo por llamada, en el orden en que ocurren (rectángulo de radio 8, `surface`, filete `text-dark` de 1,5 px) con «f(3)» y, cuando vuelve, «= 2» (antes, «…» en `muted-paper`); ramas en `muted-paper`. Los nodos que faltan son un hueco punteado `paper-line`: el árbol tiene su tamaño final desde el principio. Estados: en la pila, filete de 2 px en `materia-texto`; la llamada del paso, fondo `highlight` y filete de 3 px en `materia-texto`; repetida (ese *n* ya se calculó, también los casos base), filete discontinuo, fondo `panel` y «2.ª vez» escrito dentro del nodo, bajo el valor, en el color de la etiqueta de la cabecera (AA sobre el panel de noche). Debajo, «En la pila ahora: fib(5) → fib(4) → fib(2)» en mono y la leyenda. Desde 64rem, de arriba abajo (letra 14 px) y ocupa lectura + margen; por debajo, de izquierda a derecha (letra 11 px; relleno de 12 px a los lados en celular), sin desplazamiento, y la vez de las repetidas solo en la leyenda. Con JS se pinta desde el principio en el paso 0 con los controles inactivos (sin salto al montarse). Sin JS e impresión: el árbol terminado con valores, repetidas y recuento. |
| Torres de Hanói | Bloque vivo (cabecera «Experimenta · Torres de Hanói» y el título). Controles como el árbol (discos de 1 a 4). «Movimiento k de 2ⁿ − 1» y el mensaje («Mueve el disco 1 de C a B.»). El tablero sobre `panel`: tres postes en una fila, también a 320 px, con base de 4 px en `muted-paper` y varilla `paper-line`; debajo de cada uno su nombre («A origen», «B auxiliar», «C destino») y, en el movimiento, «sale» y «llega» en el color de la etiqueta de la cabecera (sobre el panel de noche, `materia-texto` no llega a AA). Discos: pastillas de 32 px, `surface`, filete `text-dark` de 1,5 px, su número en mono y el ancho según su tamaño; el que se movió, fondo `highlight` y filete de 3 px en `materia-texto`. Alto reservado para 4 discos. Debajo, «Llamadas en la pila», numeradas en mono, con la del movimiento en `materia-texto`, peso 600 y «← mueve». El disco no se anima: aparece en su poste nuevo. Con JS se pinta desde el principio al empezar, con los controles inactivos. Sin JS e impresión: el inicio, el final y la lista numerada de los movimientos. |
| Pila de expresiones | Bloque vivo (cabecera «Experimenta · Pila de expresiones» y el título). Pestañas como pastillas de 44 px: «Convertir» (con «Convertir a: postfija \| prefija»), «Evaluar postfija» y «Paréntesis». Debajo, los controles como el árbol, «Paso k de N · símbolo «x»» en `muted-paper` a 14 px y el mensaje (reserva dos líneas y crece). La escena sobre `panel` (radio 14 px): la tabla Paso \| Símbolo \| Pila (cima →) \| Salida (u «Operación» o «Qué pasa») en mono 13 px, con todas sus filas desde el principio (las que faltan, con filete punteado): la fila del paso con fondo `highlight`, negrita y filetes de 2 px `materia-texto` (3 px a la izquierda); la de error, en `error`, negrita, filetes de 3 px de error y el porqué escrito. Desde 48rem, a la izquierda de la tabla, la pila dibujada (celdas en `surface` apoyadas en «fondo»; la cima con contorno `materia-texto`, fondo `highlight` y «← cima»); en celular, solo la tabla y, por debajo de 30rem, sin la columna Paso. Debajo, el resultado en un panel con filete izquierdo de 2 px `materia-texto` y mono («Postfija: a b c d - * +»; con error, filete y texto de error). Al pie, «Tu expresión (hasta 60 caracteres)», el campo de ancho completo con «Usar», la ayuda de lo que se admite en `muted-paper` y «Ejemplos:» con pastillas; el error de entrada escrito como en «tus datos». Prefija: la misma tabla leyendo de derecha a izquierda con «(» y «)» cambiados, y «Salida invertida → prefija: …». Con JS se pinta desde el principio con el ejemplo en el paso 0 y los controles inactivos. Sin JS e impresión: la tabla terminada del ejemplo con su resultado. |
| Plantilla en el diagrama de clases | Una clase plantilla lleva su parámetro («T») en un recuadro discontinuo (filete `text-dark` de 1,5 px, guiones 6/4, fondo `paper`) centrado sobre la esquina superior derecha de la caja; el encabezado lleva solo el nombre y los miembros usan `T`. Descripción accesible: «Conjunto, plantilla de T». En el Estudio, el recuadro es parte de la clase. |

- «Mayúsculas pequeñas» del botón principal: mayúsculas a 14 px, espaciado de 0,06 em y peso 600 (IBM Plex Sans no trae versalitas reales).

## 6. Movimiento

- Transiciones de página que conservan el objeto: el cuaderno que se toca en la portada es el mismo que aparece en la ficha (transición compartida).
- Curvas suaves y con peso (ease-out de 400–700 ms); nada de rebotes exagerados.
- El estante usa resortes amortiguados en vez de curvas fijas, sin rebote visible (sobrepaso ≤ 3 %); se detiene en reposo y nunca se mueve solo.
- Las animaciones de scroll se reproducen una sola vez y nunca bloquean la lectura.
- Con `prefers-reduced-motion`: sin 3D, parallax ni ola; cambios con fundido simple.

## 7. Adaptación

- **Celular:** el estante pasa a un carrusel horizontal deslizable, sin avance automático; el cuaderno centrado queda alzado; la ficha apila el cuaderno arriba y los datos abajo; las notas al margen se vuelven notas desplegables dentro del texto; las pestañas pasan a un selector fijo abajo.
- **Página de unidad:** índice fijo desde 80rem, con la lectura en el eje de la pantalla y el avance de la visita (§4.4); entre 64 y 80rem y en celular, enlace fijo "Subtemas ↑" de 44 px que nunca tapa el elemento con foco. Al saltar a un subtema, el título queda con un respiro bajo el borde superior. Estudio: apilado en celular, con la explicación bajo la línea tocada o, en el diagrama, justo debajo del diagrama. Simulador de memoria: apilado en celular, con los controles arriba y el código (unas 6 líneas) encima del dibujo. La Pila va sobre el Heap hasta 30rem; entre 30 y 48rem, lado a lado; por encima de 48rem, memoria y código en dos columnas, con la Pila otra vez sobre el Heap dentro de la de memoria (§5).
- Zonas táctiles de al menos 44 px. Todo navegable con teclado y con foco visible.
- Contraste AA mínimo en todo el texto. Única excepción: el texto de un control deshabilitado (`muted-paper` sobre `paper-line`, 3,5:1), que WCAG 2.1 exime por estar inactivo; sigue siendo legible y no es la única señal del estado. En el papel de noche, `muted-noche` sobre `paper-line-noche` ya llega a 4,6:1.
- El papel de noche cumple AA con los mismos pares (§2); un test mide cada par en los dos modos, también con el grano en el peor caso.

## 8. Contenido

- Cada materia vive en su propia carpeta de contenido (datos de la materia + un archivo por unidad), así agregar una materia o una unidad no requiere tocar el diseño.
- Tono: primera persona, claro y directo, como apuntes bien hechos; nada de frases de marketing.

## 9. Prohibido

- Degradados morados o azules genéricos, glassmorphism en todo, brillos de neón.
- Íconos genéricos de librería usados como decoración, emojis en títulos.
- Frases de marketing ("Desbloquea tu potencial", "El futuro del aprendizaje").
- Copiar diseños ajenos completos o su texto de ejemplo.
- Animaciones que no aportan nada o que tapan el contenido (excepción: la ola del estante puede pasar por delante del título mientras el usuario mueve el cursor; en reposo nada lo tapa).

## 10. Diseño congelado (desde el Hito 4)

- **Qué queda fijo:** los tokens (§2), el layout de la página de unidad (§4.4 y §7) y los componentes base (§5), con las reglas de escaneabilidad de la teoría (índice limpio, «La frase» y «Claves» en tarjeta, línea del modo, rótulos de «La idea» y código en línea en cápsula) y del simulador (dos columnas, Heap condicional, mensaje sin alto reservado).
- **Qué agrega una unidad nueva:** solo contenido: su `.mdx` (con su frontmatter), los ejercicios en `.h`/`.cpp` con sus `.huecos` y `.bug`, y los datos de sus escenarios y trazas. Todo lo visual lo hereda de los componentes; no lleva estilos propios ni excepciones de layout.
- **Si algo no encaja:** primero se intenta resolver con el contenido (un texto más corto, otro escenario, otro bloque de los que ya existen). Si de verdad hace falta cambiar el diseño, se propone aparte, se aprueba y se anota en esta guía antes de tocar el CSS.
- Los arreglos de accesibilidad, rendimiento o un fallo visual no cambian el diseño: se corrigen sin esperar, conservando estas reglas.
