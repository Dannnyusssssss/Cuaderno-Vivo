// Tipos de Astro para el cliente (import.meta.env y módulos como «?raw»).
// Hace falta en un clon limpio: .astro/types.d.ts se genera recién con el build.
/// <reference types="astro/client" />

// Tipo de un componente .astro importado desde TypeScript (los tests). Lo que
// hay dentro de cada .astro lo revisa `astro check`; esto es para que ESLint con
// tipos no lo vea como «error». Se toma de la API pública del contenedor.
declare module '*.astro' {
  const componente: Parameters<
    import('astro/container').experimental_AstroContainer['renderToString']
  >[0];
  export default componente;
}
