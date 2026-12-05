// Carga de una isla con import() dinámico (la descarga perezosa de los bloques
// vivos). Si el módulo no llega (red caída, despliegue a medias) o falla al
// montar, el bloque se queda con su versión estática: `alFallar` deja la página
// como sin JS y el error se avisa en la consola, nunca en silencio.

export function cargarIsla<M>(
  carga: Promise<M>,
  montar: (modulo: M) => void,
  alFallar?: () => void,
): void {
  carga.then(montar).catch((error: unknown) => {
    // Primero el aviso: aunque alFallar fallara, el error no se pierde.
    console.error('No se pudo cargar la parte interactiva; queda la versión estática.', error);
    try {
      alFallar?.();
    } catch (otro: unknown) {
      console.error('Tampoco se pudo volver a la versión estática.', otro);
    }
  });
}
