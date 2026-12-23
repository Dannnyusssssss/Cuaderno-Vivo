#ifndef CAMBIOMONEDAS_H
#define CAMBIOMONEDAS_H

// Pagar un monto m con la menor cantidad de monedas, por cinco caminos.
// Precondicion de todas: el arreglo monedas tiene k valores de menor a mayor y empieza
// en 1 (asi todo monto se puede pagar); m >= 0.

// Mas que cualquier cantidad de monedas posible: "todavia no se sabe".
const int INF = 100000;

// Busqueda exhaustiva: prueba todas las formas de pagar m. En llamadas suma las que hace.
int exhaustiva(int* monedas, int k, int m, int& llamadas);

// Voraz: toma siempre la mayor moneda que cabe. Rapida, pero no siempre da lo minimo.
int voraz(int* monedas, int k, int m);

// Memoizacion: la busqueda exhaustiva, pero cada monto se calcula una sola vez y se guarda.
int memoizacion(int* monedas, int k, int m, int& llamadas);
// La parte recursiva de memoizacion: tabla tiene m + 1 celdas, en INF las que faltan calcular.
int resolver(int* monedas, int k, int m, int* tabla, int& llamadas);

// Programacion dinamica: llena la tabla dp desde el monto 0 hasta m, sin recursion.
int dinamica(int* monedas, int k, int m);

// Vuelta atras con poda: prueba de la moneda mayor a la menor y deja lo que no puede mejorar.
int vueltaAtras(int* monedas, int k, int m, int& llamadas);
// La parte recursiva de vueltaAtras: solo usa las monedas de la posicion 0 a la ultima.
void probar(int* monedas, int ultima, int m, int usadas, int& mejor, int& llamadas);

#endif
