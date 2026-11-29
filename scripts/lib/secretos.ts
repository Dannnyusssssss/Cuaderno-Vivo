// Detección de secretos en texto. Informa el tipo y la línea, nunca el valor.

export interface PatronSecreto {
  readonly nombre: string;
  readonly regex: RegExp;
}

// Patrones sin cuantificadores anidados (sin retroceso catastrófico).
export const PATRONES: readonly PatronSecreto[] = [
  {
    nombre: 'clave privada',
    regex: /-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP |ENCRYPTED )?PRIVATE KEY( BLOCK)?-----/,
  },
  { nombre: 'clave de acceso de AWS', regex: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/ },
  { nombre: 'token de GitHub', regex: /\bgh[pousr]_[A-Za-z0-9]{36,255}\b/ },
  { nombre: 'token de GitHub (fine-grained)', regex: /\bgithub_pat_[A-Za-z0-9_]{60,255}\b/ },
  // Un \b final no sirve si la clave puede terminar en «-»: se usa un lookahead.
  { nombre: 'token de Slack', regex: /\bxox[abprs]-[A-Za-z0-9-]{10,250}(?![A-Za-z0-9-])/ },
  { nombre: 'clave de API de Google', regex: /\bAIza[0-9A-Za-z_-]{35}(?![A-Za-z0-9_-])/ },
  { nombre: 'clave secreta de Stripe', regex: /\b(?:sk|rk)_live_[0-9A-Za-z]{16,247}\b/ },
  { nombre: 'clave de API con prefijo sk-', regex: /\bsk-[A-Za-z0-9_-]{32,256}(?![A-Za-z0-9_-])/ },
  { nombre: 'token de npm', regex: /\bnpm_[A-Za-z0-9]{36}\b/ },
  {
    nombre: 'JWT',
    regex: /\beyJ[A-Za-z0-9_-]{10,4096}\.eyJ[A-Za-z0-9_-]{10,4096}\.[A-Za-z0-9_-]{10,4096}/,
  },
  {
    nombre: 'asignación de secreto',
    // Sin \b inicial: AWS_SECRET_ACCESS_KEY, DB_PASSWORD o GITHUB_TOKEN llevan «_» delante.
    regex:
      /(?<![a-z0-9])(?:api[_-]?key|secret|token|passw(?:or)?d|client[_-]?secret|access[_-]?key)[a-z0-9_-]{0,32}["']?\s{0,4}[:=]\s{0,4}["'][^"'\s]{12,512}["']/i,
  },
  {
    nombre: 'URL con credenciales',
    regex: /\b[a-z][a-z0-9+.-]{1,20}:\/\/[^/\s:@]{1,64}:[^/\s:@]{1,128}@[^\s/]{1,255}/i,
  },
];

export interface SecretoEncontrado {
  readonly linea: number;
  readonly tipo: string;
}

/** Busca secretos en un texto; devuelve la línea y el tipo de cada uno. */
export function buscarSecretos(texto: string): SecretoEncontrado[] {
  const encontrados: SecretoEncontrado[] = [];
  texto.split('\n').forEach((linea, i) => {
    for (const patron of PATRONES) {
      if (patron.regex.test(linea)) {
        encontrados.push({ linea: i + 1, tipo: patron.nombre });
      }
    }
  });
  return encontrados;
}

/** Nombres de archivo que nunca deben publicarse, aunque estén vacíos. */
export function esArchivoProhibido(ruta: string): boolean {
  const nombre = ruta.slice(ruta.lastIndexOf('/') + 1).toLowerCase();
  return (
    (nombre.startsWith('.env') && nombre !== '.env.example') ||
    /\.(?:pem|key|p12|pfx)$/.test(nombre) ||
    nombre === 'credentials.json' ||
    /^service-account.*\.json$/.test(nombre) ||
    nombre === 'id_rsa' ||
    nombre === 'id_ed25519'
  );
}
