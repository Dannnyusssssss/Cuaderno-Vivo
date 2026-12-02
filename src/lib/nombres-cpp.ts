// Formas válidas de los nombres de cpp/ (listas blancas). Módulo sin
// dependencias: lo usan el esquema de meta.json, el de las unidades y el acceso a
// los ejercicios sin crear ciclos de importación.

/** Ruta de un ejercicio dentro de cpp/: «estructura-de-datos/00-bases/nodo-cadena». */
export const RUTA_EJERCICIO = /^[a-z0-9]+(-[a-z0-9]+)*(\/[a-z0-9]+(-[a-z0-9]+)*){2}$/;

/** Nombre de archivo de un ejercicio: «Nodo.h», «ListaSimple.cpp», «main.cpp». */
export const NOMBRE_ARCHIVO_CPP = /^[A-Za-z][A-Za-z0-9_]{0,40}\.(h|cpp)$/;
