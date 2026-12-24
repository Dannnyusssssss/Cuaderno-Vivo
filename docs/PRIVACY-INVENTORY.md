# Inventario de privacidad

Qué datos toca Cuaderno Vivo, dónde quedan y por cuánto tiempo.

**Estado actual: tres preferencias, las cajas de las tarjetas de repaso, las unidades marcadas como estudiadas y el último intento de cada simulacro en el navegador, nada en ningún servidor.**

| Dato                                                                                                                                                                 | Dónde                                                                                                                                       | Para qué                                                                             | Cuánto tiempo                                                                                          |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------ |
| Preferencia «Reducir movimiento» (`auto` o `reducido`)                                                                                                               | `localStorage` del navegador, clave `cuaderno:v1:movimiento`                                                                                | Quitar animaciones y transiciones en todo el sitio, además de lo que pida el sistema | Hasta que se borre con «Borrar datos guardados en este navegador» (pie de página) o desde el navegador |
| Modo de lectura de las unidades (`completo`, `esencial` o `repaso`)                                                                                                  | `localStorage` del navegador, clave `cuaderno:v1:modo`                                                                                      | Mostrar todas las unidades en el modo elegido                                        | Hasta que se borre con «Borrar datos guardados en este navegador» (pie de página) o desde el navegador |
| Notación del código (`punteros` o `corchetes`)                                                                                                                       | `localStorage` del navegador, clave `cuaderno:v1:notacion`                                                                                  | Mostrar el código de todo el sitio con `*(a + i)` o con `a[i]`                       | Hasta que se borre con «Borrar datos guardados en este navegador» (pie de página) o desde el navegador |
| En qué caja está cada tarjeta de repaso (tres listas de identificadores de 8 cifras; sin fechas ni textos)                                                           | `localStorage` del navegador, clave `cuaderno:v1:tarjetas:<materia>` (hoy, con `estructura-de-datos` o `estadistica`)                       | Sacar antes las tarjetas marcadas con «Repasar» y mostrar cuántas hay en cada caja   | Hasta que se borre con «Borrar datos guardados en este navegador» (pie de página) o desde el navegador |
| Qué unidades se marcaron como estudiadas (lista de números como «1.1»; sin fechas ni el orden en que se marcaron)                                                    | `localStorage` del navegador, clave `cuaderno:v1:progreso:<materia>` (hoy, con `estructura-de-datos` o `estadistica`)                       | Mostrar en el mapa del sílabo lo estudiado y lo que falta                            | Hasta que se borre con «Borrar datos guardados en este navegador» (pie de página) o desde el navegador |
| Qué preguntas se acertaron y cuáles no en el último intento de un simulacro (dos listas de identificadores de 8 cifras; nunca lo escrito, ni la fecha, ni el tiempo) | `localStorage` del navegador, clave `cuaderno:v1:simulacro:<materia>:<parcial>` (hoy, `cuaderno:v1:simulacro:estructura-de-datos:1` y `:2`) | Decir, al volver al simulacro, cuántas se acertaron y cuáles conviene repasar        | Hasta que se borre con «Borrar datos guardados en este navegador» (pie de página) o desde el navegador |

- **Dónde se explica:** la página «Privacidad» del sitio, enlazada en todos los pies, dice lo mismo en
  palabras sencillas. Un test exige que las claves de esta tabla, las del código y las de esa página
  coincidan.
- **Recolección:** ninguna. El sitio es estático: no tiene servidor propio, cuentas, formularios,
  cookies ni analítica. Nada de lo guardado sale del dispositivo.
- **Almacenamiento en el navegador:** solo quedan guardadas las claves de la tabla, y solo si se usa
  el botón «Reducir movimiento», se cambia el modo de lectura de una unidad, se cambia la notación de un
  bloque de código, se responde «Lo sé» o «Repasar» en una tarjeta, se pulsa «Estudiado» en una
  unidad o se corrige un simulacro. Se validan al leerlas: un
  valor extraño se descarta y se usa el valor por defecto («auto», «completo», «punteros», las
  tres cajas vacías, ninguna unidad estudiada o ningún intento). El botón «Copiar» de los bloques de código solo
  escribe en el portapapeles; nunca lo lee. El botón
  de borrado elimina únicamente las claves que empiezan por `cuaderno:`. Lo que se escribe en la
  práctica (huecos, código de memoria, trazas, quiz) y en los simulacros se corrige en el propio
  navegador y no se guarda ni se envía. El temporizador de un simulacro y el filtro de los
  trabajos tampoco se guardan. Nunca se guardan datos
  personales ni lo que se escriba en los simuladores. Toda clave nueva se anotará en esta tabla
  antes de publicarse.
- **Marca de prueba:** para saber si el navegador permite guardar, cada página escribe
  `cuaderno:prueba` con el valor `1` y la borra al instante. No lleva ningún dato de la persona y no
  queda guardada.
- **Recursos de terceros:** ninguno. Fuentes, estilos e imágenes se sirven desde el propio sitio. El
  pie enlaza al perfil de GitHub del autor, y las páginas legales, a GitHub, a la licencia de las
  fuentes y a un trámite de la Superintendencia de Protección de Datos Personales; solo se visitan si
  se pulsa el enlace. Los
  trabajos pueden enlazar a otros sitios (solo `https`); hoy no hay ninguno publicado.
- **Contacto:** por el perfil de GitHub del autor y los mensajes («Issues») del repositorio. Son
  públicos y los guarda GitHub; el sitio pide no escribir datos personales en ellos.
- **Alojamiento:** el sitio se sirve desde GitHub Pages
  (<https://dannnyusssssss.github.io/Cuaderno-Vivo/>) desde el 19 de diciembre de 2026, fecha desde
  la que vale la página «Privacidad»; los «Términos» actuales valen desde el 24 de diciembre de 2026.
  GitHub Pages registra la dirección IP de cada
  visita por seguridad, según su propia política; el autor no recibe esos registros. Otros sitios publicados
  en el mismo dominio de GitHub Pages pueden leer, cambiar o borrar el almacenamiento del navegador;
  por eso no se guarda nada personal y todo lo leído se valida antes de usarlo.
