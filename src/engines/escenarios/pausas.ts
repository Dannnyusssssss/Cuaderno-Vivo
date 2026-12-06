// Pausas de predicción (PRIMM) de los simuladores de la Unidad 0 (Hito 3.3 A2).
// Cada una va antes del primer paso de su línea, pregunta qué pasará en la
// memoria y trae tres opciones con su porqué. El texto no depende de «tus
// datos» (los números cambian; la idea no), las opciones tienen largos
// parecidos (la correcta no se delata por ser la más larga) y la pregunta no la
// responde el comentario que el código tiene encima. Las valida
// src/lib/pausas.ts contra el código y los pasos del escenario.

import type { PausaPrediccion } from './index.ts';

export const PAUSAS_MEMORIA_BASICA: readonly PausaPrediccion[] = [
  {
    linea: 43,
    pregunta: 'Después de int* p = new int(x), ¿cuántas copias del valor de x hay y dónde están?',
    opciones: [
      {
        texto: 'Una sola: x se mueve al heap y p apunta a ella',
        porque:
          'Nada se mueve: x se queda en la pila. new crea otro int en el heap, aparte, y lo inicializa con una copia del valor de x.',
      },
      {
        texto: 'Dos: x en la pila y un int nuevo en el heap',
        porque:
          'new reserva un int nuevo en el heap y lo inicializa con el valor de x. x sigue en la pila, y p, también en la pila, guarda la dirección del nuevo.',
      },
      {
        texto: 'Dos: x en la pila y otra copia guardada en p',
        porque:
          'p no guarda valores sino una dirección: la del int nuevo del heap. La copia del valor está en ese int, no en p.',
      },
    ],
    correcta: 1,
  },
  {
    linea: 46,
    pregunta: '¿Qué guarda p después de *p = *p * 2?',
    opciones: [
      {
        texto: 'El doble de la dirección que guardaba',
        porque:
          'Con * delante se trabaja con el int apuntado, no con p. La dirección que guarda p no cambia.',
      },
      {
        texto: 'El nuevo valor del int, el doble del anterior',
        porque:
          'El nuevo valor se guarda en el int del heap, no en p. p sigue guardando solo dónde está ese int.',
      },
      {
        texto: 'La misma dirección de antes: p no cambia',
        porque:
          '*p es el int del heap: se lee, se multiplica por 2 y se escribe ahí mismo. p sigue apuntando al mismo lugar, y x tampoco cambia.',
      },
    ],
    correcta: 2,
  },
  {
    linea: 49,
    pregunta: 'Justo después de delete p, ¿qué guarda p?',
    opciones: [
      {
        texto: 'La misma dirección, ahora de un bloque liberado',
        porque:
          'delete libera el bloque pero no toca a p: queda colgante (apunta a memoria liberada) hasta que la línea siguiente le asigna NULL.',
      },
      {
        texto: 'NULL: delete lo deja en NULL al liberar el bloque',
        porque:
          'delete no cambia el valor de p. Por eso el programa escribe p = NULL en la línea siguiente, a mano.',
      },
      {
        texto: 'Nada: p deja de existir junto con el bloque',
        porque:
          'p es una variable de la pila y sigue existiendo hasta que termina main. delete solo libera el bloque del heap.',
      },
    ],
    correcta: 0,
  },
];

export const PAUSAS_NODO_CADENA: readonly PausaPrediccion[] = [
  {
    linea: 50,
    pregunta: '¿Qué cambia al ejecutar primero->setSig(segundo)?',
    opciones: [
      {
        texto: 'primero pasa a guardar la dirección del segundo',
        porque:
          'primero no cambia: sigue guardando la dirección del primer nodo. Lo que cambia es el campo sig dentro de ese nodo.',
      },
      {
        texto: 'El sig del primer nodo apunta al segundo nodo',
        porque:
          'Con -> se llega al nodo al que apunta primero, y setSig cambia su campo sig. Así el primer nodo queda enlazado con el segundo.',
      },
      {
        texto: 'El segundo nodo se copia dentro del primero',
        porque:
          'No se copia ningún nodo: sig solo guarda una dirección. Los dos nodos siguen en su lugar del heap.',
      },
    ],
    correcta: 1,
  },
  {
    linea: 60,
    pregunta: 'En la primera vuelta, ¿qué queda en el heap después de delete aux?',
    opciones: [
      {
        texto: 'Nada: delete aux libera la cadena entera de una vez',
        porque:
          'delete libera un solo bloque, el nodo al que apunta aux. Los otros dos se liberan en las vueltas siguientes del ciclo.',
      },
      {
        texto: 'Los tres nodos: delete solo borra a aux',
        porque:
          'delete no borra el puntero: libera el bloque al que apunta. aux sigue en la pila, guardando una dirección ya liberada.',
      },
      {
        texto: 'El segundo y el tercero; el primero, liberado',
        porque:
          'Se libera solo el nodo al que apunta aux, el primero. La cadena no se pierde: siguiente ya guarda la dirección del segundo.',
      },
    ],
    correcta: 2,
  },
  {
    linea: 63,
    pregunta: '¿Qué guarda primero antes de primero = NULL, y qué cambia esta línea?',
    opciones: [
      {
        texto: 'Una dirección liberada; con NULL se puede comprobar',
        porque:
          'Tras el ciclo, primero sigue guardando la dirección del primer nodo, ya liberado (colgante). Con NULL, una comprobación como primero != NULL lo detecta antes de usarlo.',
      },
      {
        texto: 'El primer nodo; la línea lo libera del heap',
        porque:
          'El primer nodo ya se liberó en el ciclo. Asignar NULL no libera nada: solo cambia lo que guarda el puntero.',
      },
      {
        texto: 'NULL, porque delete ya lo dejó así al liberar el nodo',
        porque:
          'delete nunca cambia los punteros: el ciclo liberó con aux, y primero siguió guardando la dirección del primer nodo, ya liberado.',
      },
    ],
    correcta: 0,
  },
];

export const PAUSAS_ARREGLO_COPIA: readonly PausaPrediccion[] = [
  {
    linea: 53,
    pregunta:
      'Después de Arreglo copia = original, si se cambia un valor de copia, ¿qué pasa con original?',
    opciones: [
      {
        texto: 'Cambia también: los dos usan el mismo bloque',
        porque:
          'Eso pasaría con la copia por defecto, campo a campo. Este Arreglo tiene su constructor de copia, que pide un bloque propio para copia.',
      },
      {
        texto: 'Cambia también: copia es otro nombre de original',
        porque:
          'Sin & no hay referencia: copia es un objeto distinto, con su lugar en la pila y su propio bloque en el heap.',
      },
      {
        texto: 'No cambia: cada uno tiene su propio bloque',
        porque:
          'El constructor de copia pide un bloque nuevo y copia los valores uno por uno (copia profunda). Cambiar copia no toca el bloque de original.',
      },
    ],
    correcta: 2,
  },
  {
    linea: 83,
    pregunta: 'En otro = copia, ¿qué pasa con el bloque que otro ya tenía?',
    opciones: [
      {
        texto: 'Se libera después de pedir el nuevo y copiar',
        porque:
          'Este operator= pide primero el bloque nuevo y copia los valores; solo después libera el viejo con delete[]. Así otro nunca se queda sin datos válidos.',
      },
      {
        texto: 'Se libera antes de pedir el bloque nuevo y copiar',
        porque:
          'Otras versiones de operator= lo hacen así, pero esta no: aquí se pide el bloque nuevo y se copia primero, y el viejo se libera al final.',
      },
      {
        texto: 'Nada: sigue en el heap, sin liberar (fuga)',
        porque:
          'Eso sería una fuga. operator= libera con delete[] el bloque viejo de otro, después de copiar los valores al bloque nuevo.',
      },
    ],
    correcta: 0,
  },
  {
    linea: 94,
    pregunta: 'Al terminar main, ¿en qué orden se destruyen los tres objetos?',
    opciones: [
      {
        texto: 'original, copia y otro: en el orden en que se crearon',
        porque:
          'Los objetos de la pila se destruyen al revés de como se crearon: el último en crearse, otro, es el primero en destruirse.',
      },
      {
        texto: 'otro, copia y original: en orden inverso',
        porque:
          'Al cerrar la llave de main, los objetos de la pila se destruyen en orden inverso; cada ~Arreglo hace delete[] de su bloque.',
      },
      {
        texto: 'En cualquier orden: lo decide el sistema',
        porque:
          'El orden está fijado por C++: los objetos locales se destruyen siempre al revés de como se crearon.',
      },
    ],
    correcta: 1,
  },
];

/** Vector que crece (Unidad 1.1): la copia profunda y operator= con el bloque viejo de otro. */
export const PAUSAS_VECTOR_CRECE: readonly PausaPrediccion[] = [
  {
    linea: 55,
    pregunta:
      'Después de copia = v, ¿cuántos bloques del heap siguen vivos, sin contar los liberados?',
    opciones: [
      {
        texto: 'Uno: copia y v comparten el mismo bloque',
        porque:
          'Eso haría la copia que pone C++ si Vector no tuviera constructor de copia: copiaría solo la dirección. Este constructor pide un bloque propio.',
      },
      {
        texto: 'Dos: el de v y uno nuevo para copia',
        porque:
          'El constructor de copia pide un bloque de la misma capacidad y copia cada elemento: copia y v no comparten nada.',
      },
      {
        texto: 'Tres: también se copia el bloque viejo de v',
        porque:
          'Los bloques viejos de v ya se liberaron al crecer. Solo se copia el bloque que v usa ahora.',
      },
    ],
    correcta: 1,
  },
  {
    linea: 64,
    pregunta: 'En otro = copia, ¿qué pasa con el bloque de 2 que tenía otro?',
    opciones: [
      {
        texto: 'Se agranda hasta la capacidad de copia',
        porque:
          'Un bloque del heap no cambia de tamaño: operator= pide uno nuevo con la capacidad de copia y libera el viejo.',
      },
      {
        texto: 'Queda en el heap hasta que termina main',
        porque:
          'Eso sería una fuga: nadie guardaría su dirección. operator= lo libera con delete[], porque otro ya no lo usa.',
      },
      {
        texto: 'Se libera con delete[] después de copiar',
        porque:
          'operator= pide el bloque nuevo, copia los elementos de copia y recién entonces libera el viejo con delete[].',
      },
    ],
    correcta: 2,
  },
  {
    linea: 77,
    pregunta: 'Al cerrar main, ¿cuántos delete[] hacen los destructores?',
    opciones: [
      {
        texto: 'Tres: uno por cada Vector que sigue vivo',
        porque:
          'v, copia y otro tienen un bloque cada uno, y cada destructor libera el suyo. mismo es otro nombre de otro: no tiene bloque propio.',
      },
      {
        texto: 'Seis: uno por cada bloque que se pidió',
        porque:
          'Los bloques viejos ya se liberaron en crecer y en operator=. Liberarlos otra vez sería una doble liberación.',
      },
      {
        texto: 'Cuatro: también uno por la referencia mismo',
        porque:
          'Una referencia no es un objeto nuevo: no tiene bloque ni destructor propio. Su destructor sería el de otro, otra vez.',
      },
    ],
    correcta: 0,
  },
];

/** factorial (1.2): al entrar en la primera llamada y en el caso base (las dos líneas se ejecutan con cualquier n). */
export const PAUSAS_FACTORIAL: readonly PausaPrediccion[] = [
  {
    linea: 5,
    pregunta: 'main acaba de llamar a factorial. ¿Dónde está el n que usa esta llamada?',
    opciones: [
      {
        texto: 'En main: factorial usa la misma variable n',
        porque:
          'n es un parámetro por valor: factorial recibe una copia en su propio marco. Lo que haga con ella no toca a main.',
      },
      {
        texto: 'En el heap, porque la función es recursiva',
        porque:
          'Aquí no hay ningún new: los parámetros viven en la pila, en el marco de la llamada, sea recursiva o no.',
      },
      {
        texto: 'En un marco nuevo, apilado encima del de main',
        porque:
          'Cada llamada apila un marco con sus parámetros. Este n es de esta llamada; las siguientes tendrán el suyo, cada una en su marco.',
      },
    ],
    correcta: 2,
  },
  {
    linea: 6,
    pregunta:
      'La recursión llegó al caso base y va a hacer return 1. ¿Qué pasa con los marcos que hay debajo?',
    opciones: [
      {
        texto: 'Siguen en la pila, cada uno esperando el valor que le falta',
        porque:
          'Ninguno terminó: cada uno se quedó esperando el resultado de la llamada que hizo. Ahora se resuelven de arriba abajo, cada uno con su propio n.',
      },
      {
        texto: 'Ya terminaron: se borraron al hacer su llamada',
        porque:
          'Un marco sale de la pila solo cuando su función termina con return. Al llamar, el marco se queda y el nuevo se apila encima.',
      },
      {
        texto: 'Se vuelven a ejecutar desde la primera línea',
        porque:
          'Cada marco recuerda en qué línea iba (su línea de retorno) y sigue desde ahí, con su propio n. No empieza de nuevo.',
      },
    ],
    correcta: 0,
  },
];
