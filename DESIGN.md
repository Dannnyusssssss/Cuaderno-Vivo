# DESIGN.md — Cuaderno Vivo

Guía de diseño del sitio. Toda página o componente nuevo debe salir de aquí.

## 1. Concepto

**Cada materia es un cuaderno.** El sitio es un estante oscuro de cuadernos; al abrir uno, la pantalla pasa de la oscuridad al papel y empiezas a leer el contenido de la materia, que está vivo: diagramas que se mueven, ejemplos que se pueden tocar, notas al margen.

Tres ideas guían todo:
1. **Cerrado = oscuro y editorial; abierto = papel y cálido.** El cambio de fondo es la metáfora de abrir el cuaderno.
2. **"Vivo" significa interactivo.** Cada materia tiene al menos un elemento que se manipula, no solo texto.
3. **Hecho a mano, con criterio.** Detalles físicos (espiral, grano de papel, resaltador, notas adhesivas) en lugar de efectos genéricos.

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

### Color por materia (tapa del cuaderno, pestañas, acentos de su sección)
| Materia | Color | Texto y bordes sobre `ink` |
|---|---|---|
| Estructura de Datos | `#1F4E5F` azul petróleo | `#378CAA` |
| Estadística | `#C8962E` mostaza | Pendiente |
| Usabilidad | `#B5523B` terracota | Pendiente |
| Modelos de Procesos | `#3E6B48` verde botella | Pendiente |
| Materia 5 | `#5B3A5E` ciruela | Pendiente |
| Materia 6 | `#4A5560` pizarra | Pendiente |

- Dentro de una materia, su color es el único acento. No se mezclan colores de materias en la misma vista, salvo en la portada.
- El color de la tapa sirve como fondo (tapa, botón principal) y como texto sobre `paper`. Sobre `ink` o `ink-soft`, el texto y los bordes usan la columna «sobre `ink`», que cumple contraste AA en los dos fondos.
- **Contraste pendiente** (se resuelve antes de dar contenido a cada materia): sobre `ink`, Usabilidad, Modelos de Procesos, Materia 5 y Materia 6 no llegan a 4,5:1 y necesitan su variante; en el botón principal, `text-light` sobre mostaza (Estadística) no llega a 4,5:1 y conviene `text-dark`, y sobre terracota (Usabilidad) queda justo por debajo.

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

### Tipografía (licencias libres para web)
| Rol | Fuente sugerida | Uso |
|---|---|---|
| Display | Instrument Serif (o Fraunces) | Título del sitio, nombres de materias, títulos de unidad |
| Texto | IBM Plex Sans (o Geist) | Cuerpo, interfaz |
| Código | JetBrains Mono | Código, datos, etiquetas técnicas |
| Mano | Caveat | Solo notas al margen y notas adhesivas, con moderación |

- Escala: display 96–160 px en la portada, 56 px en títulos de materia, 36 px en unidades; cuerpo de 18 px con línea de 1,65; ancho de lectura máximo de 68 caracteres.
- Pesos que se cargan: IBM Plex Sans 400, 400 cursiva y 600; Instrument Serif 400; JetBrains Mono 400; Caveat 500 (solo en páginas con notas a mano). Solo el subconjunto latino.
- En celular, el título de la portada es fluido de 56 a 160 px: a 96 px no cabe en una pantalla de 375 px sin desplazamiento horizontal.

### Texturas y detalles físicos
- Grano de papel muy sutil sobre `paper` (ruido al 3–4 %).
- Espiral o costura en el lomo de los cuadernos, dibujada en SVG o CSS.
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
- **Hero:** título "Cuaderno Vivo" enorme en serif sobre `ink`. Debajo, los cuadernos de todas las materias en abanico con perspectiva 3D. Al pasar el cursor, el cuaderno se adelanta y se inclina hacia el usuario; al hacer clic, vuela al centro y se pasa a la ficha.
- **Presentación:** un párrafo en primera persona (quién eres, qué es el sitio) que se revela palabra por palabra al hacer scroll.
- **Línea del semestre:** una línea horizontal con hitos (inicio, parciales, proyectos, finales) y un marcador de "hoy" que avanza solo.
- **Accesos:** "Últimas unidades agregadas" (3 tarjetas) y enlace a Trabajos.

### 4.2 Ficha de la materia
- A la izquierda, el cuaderno cerrado de la materia, girando lento en 3D (se puede arrastrar para rotarlo).
- A la derecha, en columna: nombre, docente, créditos, horario y una descripción breve del sílabo.
- Un anillo de progreso con el porcentaje de unidades documentadas.
- Botón principal "Abrir cuaderno". Al pulsarlo, la tapa se abre, el fondo pasa de `ink` a `paper` y aparece el índice.

### 4.3 Cuaderno abierto (índice)
- Una doble página: a la izquierda, el resumen de la materia y los objetivos del sílabo; a la derecha, el índice de unidades en renglones.
- **Pestañas de colores** salen del borde derecho, una por unidad, para saltar directo.
- Vista alternativa **"Mapa del sílabo"**: las unidades como paradas conectadas por un camino; al tocar una parada se abre un panel lateral con su resumen.

### 4.4 Página de unidad
- Diseño editorial de lectura: columna central de texto y columna de margen a la derecha para notas a mano, definiciones y referencias.
- Encabezado con número grande de unidad ("03") en el color de la materia, título y sello de última revisión.
- **Bloques disponibles:** texto, definición (con borde en el color de la materia), nota adhesiva, código (fondo `ink`, tipografía mono, con botón de copiar), fórmula, tabla, figura con pie y el **bloque vivo**.
- **Bloque vivo por materia** (al menos uno en cada unidad donde tenga sentido):
  - Estructura de Datos: visualizador paso a paso (pilas, colas, listas, árboles) con botones para insertar y quitar.
  - Estadística: simulador de distribuciones con controles deslizantes (media, desviación, tamaño de muestra).
  - Usabilidad: tarjetas de heurísticas que se voltean con un ejemplo bueno y uno malo.
  - Modelos de Procesos: diagrama de proceso que se anima tarea por tarea.
- Al final: "Unidad anterior / siguiente" como esquinas de página que se doblan al pasar el cursor.

### 4.5 Repaso
- Preguntas tipo examen en acordeón sobre fondo oscuro con textura de semitono.
- Modo tarjetas: pregunta en el frente, respuesta al voltear, con "Lo sé / Repasar" (guardado en el navegador).

### 4.6 Trabajos
- Galería oscura de tarjetas, una por trabajo o proyecto, filtrable por materia. Al pasar el cursor, la tarjeta se ilumina con el color de su materia.
- Cada trabajo abre una ficha con descripción, qué aprendiste y enlaces.

### 4.7 Navegación y pie
- **Barra superior** mínima y transparente sobre la portada. "Materias" despliega tarjetas con la tapa de cada cuaderno y su progreso.
- **Pie de página:** un cajón de escritorio que se abre al llegar al final y muestra enlaces, contacto y el archivo de semestres anteriores.
- **Carga entre vistas:** una espiral de cuaderno que se dibuja trazo a trazo (máx. 1 s; si carga antes, no se muestra).

## 5. Componentes base

| Componente | Reglas |
|---|---|
| Cuaderno (tapa) | Proporción 3:4, color de la materia, espiral a la izquierda, etiqueta de papel con el nombre en serif, sombra suave. Se reutiliza en portada, menú, ficha y tarjetas. |
| Pestaña de unidad | Sale del borde, número en mono, se adelanta al pasar el cursor. |
| Tarjeta | Sin bordes duros: fondo `ink-soft` o `paper` y sombra; radio 14 px. |
| Botón principal | Fondo del color de la materia (o `text-light` en la portada), texto en mayúsculas pequeñas, radio total. |
| Nota adhesiva | Amarilla pálida, fuente a mano, giro de ±2°, sombra ligera. |
| Resaltador | Se pinta de izquierda a derecha en 600 ms al entrar en pantalla, una sola vez. |
| Estados del botón | Cursor encima: el fondo se mezcla al 85 % con `ink`, sube 1 px y toma la sombra suave. Pulsado: baja 1 px, sin sombra. Deshabilitado: fondo `paper-line` y texto `muted-paper` (sobre `ink`: `ink-soft` y `muted`), cursor de prohibido. Con reducir movimiento, sin desplazamiento. Zona táctil mínima de 44 px. |
| Foco | Contorno de 3 px separado 3 px: `focus-paper` sobre papel y `focus-ink` sobre `ink`. Solo al usar el teclado (`:focus-visible`). Nunca se quita sin reemplazo. |
| Acierto y error | Color de apoyo más un icono (✓ o ✗) y un texto que dice qué pasó; nunca solo color. |

- «Mayúsculas pequeñas» del botón principal: mayúsculas a 14 px, espaciado de 0,06 em y peso 600 (IBM Plex Sans no trae versalitas reales).

## 6. Movimiento

- Transiciones de página que conservan el objeto: el cuaderno que se toca en la portada es el mismo que aparece en la ficha (transición compartida).
- Curvas suaves y con peso (ease-out de 400–700 ms); nada de rebotes exagerados.
- Las animaciones de scroll se reproducen una sola vez y nunca bloquean la lectura.
- Con `prefers-reduced-motion`: sin 3D ni parallax; cambios con fundido simple.

## 7. Adaptación

- **Celular:** el abanico de la portada pasa a un carrusel horizontal deslizable; la ficha apila el cuaderno arriba y los datos abajo; las notas al margen se vuelven notas desplegables dentro del texto; las pestañas pasan a un selector fijo abajo.
- Zonas táctiles de al menos 44 px. Todo navegable con teclado y con foco visible.
- Contraste AA mínimo en todo el texto. Única excepción: el texto de un control deshabilitado (`muted-paper` sobre `paper-line`, 3,5:1), que WCAG 2.1 exime por estar inactivo; sigue siendo legible y no es la única señal del estado.

## 8. Contenido

- Cada materia vive en su propia carpeta de contenido (datos de la materia + un archivo por unidad), así agregar una materia o una unidad no requiere tocar el diseño.
- Tono: primera persona, claro y directo, como apuntes bien hechos; nada de frases de marketing.

## 9. Prohibido

- Degradados morados o azules genéricos, glassmorphism en todo, brillos de neón.
- Íconos genéricos de librería usados como decoración, emojis en títulos.
- Frases de marketing ("Desbloquea tu potencial", "El futuro del aprendizaje").
- Copiar diseños ajenos completos o su texto de ejemplo.
- Animaciones que no aportan nada o que tapan el contenido.
