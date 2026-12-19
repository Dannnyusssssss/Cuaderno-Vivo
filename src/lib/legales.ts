// Datos que comparten las páginas legales: los enlaces de contacto y la línea
// que dice desde cuándo valen.
import { SITE } from '../config/site.ts';

/** Mensajes públicos del repositorio («Issues»). */
export const URL_MENSAJES = `${SITE.repositorio}/issues`;

const MESES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
] as const;

/**
 * «Vale desde el 5 de enero de 2027.» Sin fecha (antes de publicar), lo dice sin
 * inventarla. Una fecha mal escrita o que no existe detiene el build.
 */
export function vigencia(fecha: string | undefined = SITE.legalesDesde): string {
  if (fecha === undefined) return 'Vale desde el día en que se publica el sitio.';
  const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fecha);
  const dia = new Date(`${fecha}T00:00:00Z`);
  if (partes === null || Number.isNaN(dia.getTime()) || dia.toISOString().slice(0, 10) !== fecha) {
    throw new Error(`legalesDesde: «${fecha}» no es una fecha AAAA-MM-DD válida.`);
  }
  const mes = MESES[dia.getUTCMonth()] ?? '';
  return `Vale desde el ${String(dia.getUTCDate())} de ${mes} de ${String(dia.getUTCFullYear())}.`;
}
