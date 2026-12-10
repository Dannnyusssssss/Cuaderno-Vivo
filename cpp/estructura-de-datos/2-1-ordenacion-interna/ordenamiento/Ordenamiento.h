#ifndef ORDENAMIENTO_H
#define ORDENAMIENTO_H

// Algoritmos de ordenacion interna. La clase no guarda datos: cada metodo
// ordena de menor a mayor el arreglo que recibe (a apunta a su primera celda).
class Ordenamiento {
public:
    // Compara cada celda i con todas las de su derecha y cambia si estan al reves.
    void intercambio(int* a, int n);
    // Pasadas de vecinos; para cuando una pasada no cambia nada.
    void burbuja(int* a, int n);
    // Parte el tramo [izq, der] alrededor del pivote del medio y ordena cada lado.
    void quicksort(int* a, int izq, int der);
    // Insercion con saltos que se parten a la mitad hasta llegar a 1.
    void shellsort(int* a, int n);
    // Cada valor entra en la cola de su numero; valores de 0 a rango - 1.
    void distribucion(int* a, int n, int rango);
    // Reparte por unidades, decenas, centenas...; enteros >= 0 y n >= 1.
    void radix(int* a, int n);
};

#endif
