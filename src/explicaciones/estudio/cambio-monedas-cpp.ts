// Estudio de CambioMonedas.cpp (ejercicio cambio-monedas, Unidad 3.1): el mismo
// problema por cinco caminos. La receta de «Del dibujo al código» enlaza las
// líneas de cada uno. Cada línea guarda su texto: si el archivo cambia, el build
// se detiene hasta revisarla.

import type { DefinicionEstudioCodigo } from '../../lib/estudio.ts';

export const ESTUDIO_CAMBIO_MONEDAS_CPP: DefinicionEstudioCodigo = {
  ejercicio: 'estructura-de-datos/3-1-metodologias/cambio-monedas',
  archivo: 'CambioMonedas.cpp',
  tramos: [
    {
      lineas: [{ n: 1, texto: '#include "CambioMonedas.h"' }],
      tipo: 'directiva',
      corta:
        'Trae las declaraciones y la constante `INF`, que vale 100000: más monedas de las que hacen falta para cualquier monto del programa.',
    },
    {
      lineas: [
        { n: 3, texto: 'int exhaustiva(int* monedas, int k, int m, int& llamadas) {' },
        { n: 19, texto: '}' },
      ],
      tipo: 'funcion',
      corta:
        'Búsqueda exhaustiva: la menor cantidad de monedas que pagan `m`, probando todo. Recibe los `k` tipos de moneda, de menor a mayor.',
      mas: {
        memoria:
          'La recursión más larga usa solo monedas de 1: `m + 1` marcos en la pila a la vez. `llamadas` llega por referencia, así que todos los marcos suman en la misma variable.',
      },
    },
    {
      lineas: [{ n: 4, texto: '    llamadas++;' }],
      tipo: 'sentencia',
      corta: 'Cuenta esta llamada. Con 1, 3 y 4 y `m = 6`, al terminar vale 24.',
    },
    {
      lineas: [
        { n: 5, texto: '    if (m == 0) {' },
        { n: 6, texto: '        return 0;' },
        { n: 7, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'El caso base: pagar 0 no necesita ninguna moneda.',
    },
    {
      lineas: [{ n: 8, texto: '    int mejor = INF;' }],
      tipo: 'sentencia',
      corta: '`INF` significa «todavía no se sabe»: la primera opción que se pruebe será menor.',
    },
    {
      lineas: [
        { n: 9, texto: '    for (int i = 0; i < k; i++) {' },
        { n: 10, texto: '        if (*(monedas + i) <= m) { // monedas[i] <= m' },
        { n: 16, texto: '        }' },
        { n: 17, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'Prueba todos los tipos de moneda, menos los que valen más que lo que falta por pagar.',
    },
    {
      lineas: [
        {
          n: 12,
          texto:
            '            int total = exhaustiva(monedas, k, m - *(monedas + i), llamadas) + 1; // m - monedas[i]',
        },
      ],
      tipo: 'sentencia',
      corta:
        'Pone una moneda (el `+ 1`) y pregunta, con otra llamada, cuánto cuesta pagar el resto.',
      mas: {
        como: 'Es la recurrencia tal cual: c(m) es 1 más el menor c de los restos. Al escribirla se confía en que la llamada con el monto menor ya devuelve lo correcto (1.2.2).',
      },
    },
    {
      lineas: [
        { n: 13, texto: '            if (total < mejor) {' },
        { n: 14, texto: '                mejor = total;' },
        { n: 15, texto: '            }' },
      ],
      tipo: 'sentencia',
      corta: 'Se queda con la opción que usa menos monedas.',
    },
    {
      lineas: [{ n: 18, texto: '    return mejor;' }],
      tipo: 'sentencia',
      corta:
        'Como hay moneda de 1, siempre cabe al menos una: aquí `mejor` ya no vale `INF`. El resultado no se guarda: si otra rama pide el mismo monto, se calcula de nuevo.',
    },
    {
      lineas: [
        { n: 21, texto: 'int voraz(int* monedas, int k, int m) {' },
        { n: 31, texto: '}' },
      ],
      tipo: 'funcion',
      corta:
        'Voraz: toma siempre la mayor moneda que cabe y no vuelve atrás. Sin recursión y sin tabla.',
      mas: {
        como: 'Cuesta O(k + monedas entregadas): el `for` pasa una vez por cada tipo y el `while` da una vuelta por cada moneda que entrega.',
      },
    },
    {
      lineas: [
        { n: 22, texto: '    int usadas = 0;' },
        { n: 23, texto: '    int queda = m;' },
      ],
      tipo: 'sentencia',
      corta: '`usadas` cuenta las monedas entregadas y `queda`, lo que falta por pagar.',
    },
    {
      lineas: [
        { n: 24, texto: '    for (int i = k - 1; i >= 0; i--) {' },
        { n: 29, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'El arreglo va de menor a mayor, así que se recorre desde el final: primero la moneda más grande.',
    },
    {
      lineas: [
        { n: 25, texto: '        while (*(monedas + i) <= queda) { // monedas[i] <= queda' },
        { n: 26, texto: '            queda = queda - *(monedas + i); // queda - monedas[i]' },
        { n: 27, texto: '            usadas++;' },
        { n: 28, texto: '        }' },
      ],
      tipo: 'sentencia',
      corta:
        'Mientras la moneda quepa, la entrega: resta su valor y suma 1. Lo entregado no se devuelve nunca.',
      mas: {
        porque:
          'Es un `while` y no un `if` porque la misma moneda puede entrar varias veces: con 1, 3 y 4, el monto 9 toma dos veces la de 4.',
      },
    },
    {
      lineas: [{ n: 30, texto: '    return usadas;' }],
      tipo: 'sentencia',
      corta:
        'El pago siempre es exacto, porque hay moneda de 1, pero no siempre es el mínimo: con 1, 3 y 4 y `m = 6` devuelve 3 y alcanza con 2.',
    },
    {
      lineas: [
        { n: 33, texto: 'int memoizacion(int* monedas, int k, int m, int& llamadas) {' },
        { n: 41, texto: '}' },
      ],
      tipo: 'funcion',
      corta:
        'Memoización: prepara la tabla, llama a la parte recursiva y libera la tabla. Quien la usa no se entera de que existe.',
    },
    {
      lineas: [
        { n: 34, texto: '    int* tabla = new int[m + 1];' },
        { n: 35, texto: '    for (int j = 0; j <= m; j++) {' },
        { n: 36, texto: '        *(tabla + j) = INF; // tabla[j] = INF;' },
        { n: 37, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'Una celda por monto, de 0 a `m`: son `m + 1`. `INF` marca los que faltan calcular.',
      mas: {
        memoria:
          'La tabla vive en el heap y se crea una sola vez, aquí. Todas las llamadas reciben su dirección, así que comparten lo que cada una guarda.',
        error:
          'Creada dentro de `resolver`, cada llamada tendría su propia tabla vacía: no se ahorraría nada.',
      },
    },
    {
      lineas: [{ n: 38, texto: '    int minimo = resolver(monedas, k, m, tabla, llamadas);' }],
      tipo: 'sentencia',
      corta: 'La primera llamada, con el monto entero.',
    },
    {
      lineas: [
        { n: 39, texto: '    delete[] tabla;' },
        { n: 40, texto: '    return minimo;' },
      ],
      tipo: 'sentencia',
      corta: 'El resultado ya está copiado en `minimo`: se libera la tabla y se devuelve.',
    },
    {
      lineas: [
        {
          n: 43,
          texto: 'int resolver(int* monedas, int k, int m, int* tabla, int& llamadas) {',
        },
        { n: 44, texto: '    llamadas++;' },
        { n: 63, texto: '}' },
      ],
      tipo: 'funcion',
      corta:
        'La misma búsqueda de `exhaustiva`, con la tabla como parámetro. Con 1, 3 y 4 y `m = 6` hace 14 llamadas en vez de 24.',
    },
    {
      lineas: [
        { n: 46, texto: '    if (m == 0) {' },
        { n: 47, texto: '        return 0;' },
        { n: 48, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'El caso base va primero: el monto 0 se responde sin mirar la tabla.',
    },
    {
      lineas: [
        { n: 49, texto: '    if (*(tabla + m) != INF) { // tabla[m] != INF' },
        { n: 50, texto: '        return *(tabla + m); // return tabla[m];' },
        { n: 51, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'Si la celda ya no vale `INF`, ese monto se calculó antes: se devuelve sin abrir ramas.',
    },
    {
      lineas: [
        { n: 52, texto: '    int mejor = INF;' },
        { n: 53, texto: '    for (int i = 0; i < k; i++) {' },
        { n: 54, texto: '        if (*(monedas + i) <= m) { // monedas[i] <= m' },
        {
          n: 55,
          texto:
            '            int total = resolver(monedas, k, m - *(monedas + i), tabla, llamadas) + 1; // m - monedas[i]',
        },
        { n: 56, texto: '            if (total < mejor) {' },
        { n: 57, texto: '                mejor = total;' },
        { n: 58, texto: '            }' },
        { n: 59, texto: '        }' },
        { n: 60, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'El mismo ciclo de `exhaustiva`: solo se recorre la primera vez que se pide cada monto.',
    },
    {
      lineas: [
        { n: 61, texto: '    *(tabla + m) = mejor; // tabla[m] = mejor;' },
        { n: 62, texto: '    return mejor;' },
      ],
      tipo: 'sentencia',
      corta: 'Guarda antes de devolver: la próxima vez que se pida `m`, la respuesta ya está.',
    },
    {
      lineas: [
        { n: 65, texto: 'int dinamica(int* monedas, int k, int m) {' },
        { n: 82, texto: '}' },
      ],
      tipo: 'funcion',
      corta:
        'Programación dinámica de abajo hacia arriba: resuelve todos los montos, del 1 a `m`, sin recursión.',
      mas: {
        como: 'Cuesta Θ(k · m) de tiempo, por los dos ciclos, y Θ(m) de memoria, por la tabla.',
      },
    },
    {
      lineas: [
        { n: 66, texto: '    int* dp = new int[m + 1];' },
        { n: 67, texto: '    *(dp + 0) = 0; // dp[0] = 0;' },
      ],
      tipo: 'sentencia',
      corta: 'La tabla, en el heap, y el caso base: pagar 0 usa 0 monedas.',
    },
    {
      lineas: [
        { n: 68, texto: '    for (int j = 1; j <= m; j++) {' },
        { n: 69, texto: '        *(dp + j) = INF; // dp[j] = INF;' },
        { n: 70, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'Los demás montos empiezan en `INF`: todavía no se sabe pagarlos.',
    },
    {
      lineas: [
        { n: 71, texto: '    for (int j = 1; j <= m; j++) {' },
        { n: 78, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'Los montos, de menor a mayor: al llegar a `j`, todos los anteriores ya son definitivos.',
    },
    {
      lineas: [
        { n: 72, texto: '        for (int i = 0; i < k; i++) {' },
        { n: 77, texto: '        }' },
      ],
      tipo: 'sentencia',
      corta: 'Para cada monto, prueba cada moneda como la última que se pone.',
    },
    {
      lineas: [
        {
          n: 74,
          texto:
            '            if (*(monedas + i) <= j && *(dp + j - *(monedas + i)) + 1 < *(dp + j)) { // dp[j - monedas[i]] + 1 < dp[j]',
        },
        {
          n: 75,
          texto:
            '                *(dp + j) = *(dp + j - *(monedas + i)) + 1; // dp[j] = dp[j - monedas[i]] + 1;',
        },
        { n: 76, texto: '            }' },
      ],
      tipo: 'sentencia',
      corta:
        'Si la moneda cabe y, sumada a lo que cuesta el resto, usa menos que lo anotado, se anota la cantidad nueva.',
      mas: {
        como: 'El resto, `j` menos la moneda, es un monto menor: su celda ya está resuelta. Se lee, no se vuelve a calcular.',
        error:
          'La pregunta de si cabe va antes del `&&`: si la moneda no cabe, la segunda parte no se evalúa y no se lee una celda con índice negativo.',
      },
    },
    {
      lineas: [
        { n: 79, texto: '    int minimo = *(dp + m); // dp[m]' },
        { n: 80, texto: '    delete[] dp;' },
        { n: 81, texto: '    return minimo;' },
      ],
      tipo: 'sentencia',
      corta: 'La respuesta está en la última celda. Se copia antes de liberar la tabla.',
    },
    {
      lineas: [
        { n: 84, texto: 'int vueltaAtras(int* monedas, int k, int m, int& llamadas) {' },
        { n: 85, texto: '    int mejor = INF;' },
        { n: 86, texto: '    probar(monedas, k - 1, m, 0, mejor, llamadas);' },
        { n: 87, texto: '    return mejor;' },
        { n: 88, texto: '}' },
      ],
      tipo: 'funcion',
      corta:
        'Vuelta atrás: empieza sin solución (`INF`), desde la moneda mayor (`k - 1`) y con 0 monedas usadas.',
    },
    {
      lineas: [
        {
          n: 90,
          texto:
            'void probar(int* monedas, int ultima, int m, int usadas, int& mejor, int& llamadas) {',
        },
        { n: 91, texto: '    llamadas++;' },
        { n: 106, texto: '}' },
      ],
      tipo: 'funcion',
      corta:
        'Un nodo del árbol con poda: faltan `m` por pagar y ya van `usadas` monedas. No devuelve nada: la mejor cantidad queda en `mejor`.',
      mas: {
        memoria:
          '`usadas` y `m` van por valor: al volver de una llamada, el marco conserva los suyos y no hay nada que deshacer. `mejor` va por referencia: todos los marcos miran y cambian la misma.',
      },
    },
    {
      lineas: [
        { n: 92, texto: '    if (m == 0) {' },
        { n: 94, texto: '        mejor = usadas;' },
        { n: 95, texto: '        return;' },
        { n: 96, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'Se pagó todo: es una solución, y mejor que la que había.',
    },
    {
      lineas: [
        { n: 98, texto: '    if (usadas + 1 >= mejor) {' },
        { n: 99, texto: '        return;' },
        { n: 100, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'La poda: falta pagar algo, así que hace falta al menos una moneda más. Si con ella ya no mejora, vuelve sin seguir.',
      mas: {
        porque:
          'No se pierde ninguna solución mejor: por este camino, cualquier pago usa `usadas + 1` monedas o más.',
      },
    },
    {
      lineas: [
        { n: 101, texto: '    for (int i = ultima; i >= 0; i--) {' },
        { n: 102, texto: '        if (*(monedas + i) <= m) { // monedas[i] <= m' },
        {
          n: 103,
          texto:
            '            probar(monedas, i, m - *(monedas + i), usadas + 1, mejor, llamadas); // m - monedas[i]',
        },
        { n: 104, texto: '        }' },
        { n: 105, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'Prueba las monedas de la mayor a la menor, sin pasar de la última puesta (`ultima`); a la llamada siguiente le pasa `i`. Al volver, sigue con la próxima.',
      mas: {
        porque:
          'Así no repite el mismo pago en otro orden (4 + 1 + 1 y 1 + 4 + 1 son iguales), y las monedas grandes encuentran pronto una solución corta: cuanto antes haya una, más se poda.',
      },
    },
  ],
};
