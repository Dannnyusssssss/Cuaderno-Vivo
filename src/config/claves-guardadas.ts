// Lo que el sitio guarda en el navegador, dicho para quien lo lee: de aquí sale
// la lista de la página de Privacidad. Un test exige que coincida con las claves
// que define el código y con docs/PRIVACY-INVENTORY.md.

export interface ClaveGuardada {
  /** Clave completa; `<materia>` y `<parcial>` cambian según la página. */
  readonly clave: string;
  readonly que: string;
  readonly cuando: string;
  readonly para: string;
}

export const CLAVES_GUARDADAS: readonly ClaveGuardada[] = [
  {
    clave: 'cuaderno:v1:movimiento',
    que: 'Si elegiste reducir el movimiento',
    cuando: 'al pulsar «Reducir movimiento»',
    para: 'quitar las animaciones en todo el sitio',
  },
  {
    clave: 'cuaderno:v1:modo',
    que: 'El modo de lectura',
    cuando: 'al elegir Completo, Esencial o Repaso rápido en una unidad',
    para: 'abrir todas las unidades en ese modo',
  },
  {
    clave: 'cuaderno:v1:notacion',
    que: 'La notación del código',
    cuando: 'al cambiar entre *(a + i) y a[i]',
    para: 'mostrar todo el código con la que elegiste',
  },
  {
    clave: 'cuaderno:v1:tarjetas:<materia>',
    que: 'En qué caja está cada tarjeta de repaso',
    cuando: 'al responder «Lo sé» o «Repasar»',
    para: 'sacar antes las que te cuestan',
  },
  {
    clave: 'cuaderno:v1:progreso:<materia>',
    que: 'Las unidades que marcaste como estudiadas',
    cuando: 'al pulsar «Estudiado» en una unidad',
    para: 'mostrar en el mapa del sílabo lo que te falta',
  },
  {
    clave: 'cuaderno:v1:simulacro:<materia>:<parcial>',
    que: 'Qué preguntas acertaste y cuáles no en tu último simulacro',
    cuando: 'al corregir un simulacro',
    para: 'decirte, al volver, qué conviene repasar',
  },
];
