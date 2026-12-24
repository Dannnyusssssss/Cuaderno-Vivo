// Props de los componentes de Estadística sin los atributos de alcance de Astro:
// un componente con estilos con alcance que usa otro le pasa `data-astro-cid-…`
// como prop. Solo se quitan esos; cualquier otra prop desconocida sigue
// deteniendo el build (sinPropsDesconocidas).

const ATRIBUTO_DE_ALCANCE = /^data-astro-cid-[a-z0-9]+$/;

export function sinAtributosDeAlcance(props: object): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(props).filter(([clave]) => !ATRIBUTO_DE_ALCANCE.test(clave)),
  );
}
