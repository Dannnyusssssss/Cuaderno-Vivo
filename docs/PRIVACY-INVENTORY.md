# Inventario de privacidad

Qué datos toca Cuaderno Vivo, dónde quedan y por cuánto tiempo.

**Estado actual: tres preferencias en el navegador, nada en ningún servidor.**

| Dato                                                                | Dónde                                                        | Para qué                                                                             | Cuánto tiempo                                                                                          |
| ------------------------------------------------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------ |
| Preferencia «Reducir movimiento» (`auto` o `reducido`)              | `localStorage` del navegador, clave `cuaderno:v1:movimiento` | Quitar animaciones y transiciones en todo el sitio, además de lo que pida el sistema | Hasta que se borre con «Borrar datos guardados en este navegador» (pie de página) o desde el navegador |
| Modo de lectura de las unidades (`completo`, `esencial` o `repaso`) | `localStorage` del navegador, clave `cuaderno:v1:modo`       | Mostrar todas las unidades en el modo elegido                                        | Hasta que se borre con «Borrar datos guardados en este navegador» (pie de página) o desde el navegador |
| Notación del código (`punteros` o `corchetes`)                      | `localStorage` del navegador, clave `cuaderno:v1:notacion`   | Mostrar el código de todo el sitio con `*(a + i)` o con `a[i]`                       | Hasta que se borre con «Borrar datos guardados en este navegador» (pie de página) o desde el navegador |

- **Recolección:** ninguna. El sitio es estático: no tiene servidor propio, cuentas, formularios,
  cookies ni analítica. Las preferencias nunca salen del dispositivo.
- **Almacenamiento en el navegador:** solo las claves de la tabla, y solo si se usa el botón
  «Reducir movimiento», se cambia el modo de lectura de una unidad o se cambia la notación de un
  bloque de código. Se validan al leerlas: un valor extraño se descarta y se usa el valor por
  defecto («auto», «completo» o «punteros»). El botón «Copiar» de los bloques de código solo
  escribe en el portapapeles; nunca lo lee. El botón
  de borrado elimina únicamente las claves que empiezan por `cuaderno:`. Lo que se escribe en la
  práctica (huecos, código de memoria, trazas, quiz) se corrige en el propio navegador y no se
  guarda ni se envía. Nunca se guardan datos
  personales ni lo que se escriba en los simuladores. Toda clave nueva se anotará en esta tabla
  antes de publicarse.
- **Recursos de terceros:** ninguno. Fuentes, estilos e imágenes se sirven desde el propio sitio. El
  pie enlaza al perfil de GitHub del autor; solo se visita si se pulsa el enlace.
- **Alojamiento:** cuando el sitio se publique en GitHub Pages, ese servicio puede registrar datos
  técnicos de las visitas (como la dirección IP) según su propia política. Otros sitios publicados
  en el mismo dominio de GitHub Pages pueden leer el almacenamiento del navegador; por eso no se
  guarda nada personal.
