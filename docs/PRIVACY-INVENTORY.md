# Inventario de privacidad

Qué datos toca Cuaderno Vivo, dónde quedan y por cuánto tiempo.

**Estado actual: una preferencia en el navegador, nada en ningún servidor.**

| Dato                                                   | Dónde                                                        | Para qué                                                                             | Cuánto tiempo                                                                                          |
| ------------------------------------------------------ | ------------------------------------------------------------ | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------ |
| Preferencia «Reducir movimiento» (`auto` o `reducido`) | `localStorage` del navegador, clave `cuaderno:v1:movimiento` | Quitar animaciones y transiciones en todo el sitio, además de lo que pida el sistema | Hasta que se borre con «Borrar datos guardados en este navegador» (pie de página) o desde el navegador |

- **Recolección:** ninguna. El sitio es estático: no tiene servidor propio, cuentas, formularios,
  cookies ni analítica. La preferencia nunca sale del dispositivo.
- **Almacenamiento en el navegador:** solo la clave de la tabla, y solo si se usa el botón
  «Reducir movimiento». Se valida al leerla: un valor extraño se descarta y se usa «auto». El botón
  de borrado elimina únicamente las claves que empiezan por `cuaderno:`. Nunca se guardan datos
  personales ni lo que se escriba en los simuladores. Toda clave nueva se anotará en esta tabla
  antes de publicarse.
- **Recursos de terceros:** ninguno. Fuentes, estilos e imágenes se sirven desde el propio sitio. El
  pie enlaza al perfil de GitHub del autor; solo se visita si se pulsa el enlace.
- **Alojamiento:** cuando el sitio se publique en GitHub Pages, ese servicio puede registrar datos
  técnicos de las visitas (como la dirección IP) según su propia política. Otros sitios publicados
  en el mismo dominio de GitHub Pages pueden leer el almacenamiento del navegador; por eso no se
  guarda nada personal.
