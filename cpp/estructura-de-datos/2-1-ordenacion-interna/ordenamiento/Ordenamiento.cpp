#include "Ordenamiento.h"
#include "Cola.h"

void Ordenamiento::intercambio(int* a, int n) {
    for (int i = 0; i < n - 1; i++)
        for (int j = i + 1; j < n; j++)
            if (*(a + i) > *(a + j)) {            // a[i] > a[j]
                int aux = *(a + i);               // int aux = a[i];
                *(a + i) = *(a + j);              // a[i] = a[j];
                *(a + j) = aux;                   // a[j] = aux;
            }
}

void Ordenamiento::burbuja(int* a, int n) {
    bool cambio = true;
    for (int p = 0; p < n - 1 && cambio; p++) {
        cambio = false;
        for (int j = 0; j < n - 1 - p; j++)
            if (*(a + j) > *(a + j + 1)) {        // a[j] > a[j + 1]
                int aux = *(a + j);               // int aux = a[j];
                *(a + j) = *(a + j + 1);          // a[j] = a[j + 1];
                *(a + j + 1) = aux;               // a[j + 1] = aux;
                cambio = true;
            }
    }
}

void Ordenamiento::quicksort(int* a, int izq, int der) {
    int i = izq, j = der;
    int pivote = *(a + (izq + der) / 2);          // int pivote = a[(izq + der) / 2];
    do {
        while (*(a + i) < pivote) i++;            // while (a[i] < pivote) i++;
        while (*(a + j) > pivote) j--;            // while (a[j] > pivote) j--;
        if (i <= j) {
            int aux = *(a + i);                   // int aux = a[i];
            *(a + i) = *(a + j);                  // a[i] = a[j];
            *(a + j) = aux;                       // a[j] = aux;
            i++;
            j--;
        }
    } while (i <= j);
    if (izq < j) quicksort(a, izq, j);
    if (i < der) quicksort(a, i, der);
}

void Ordenamiento::shellsort(int* a, int n) {
    for (int salto = n / 2; salto > 0; salto /= 2)
        for (int i = salto; i < n; i++) {
            int temp = *(a + i);                  // int temp = a[i];
            int j = i;
            while (j >= salto && *(a + j - salto) > temp) {  // j >= salto && a[j - salto] > temp
                *(a + j) = *(a + j - salto);      // a[j] = a[j - salto];
                j -= salto;
            }
            *(a + j) = temp;                      // a[j] = temp;
        }
}

void Ordenamiento::distribucion(int* a, int n, int rango) {
    Cola** cubetas = new Cola*[rango];
    for (int k = 0; k < rango; k++)
        *(cubetas + k) = new Cola();              // cubetas[k] = new Cola();
    for (int i = 0; i < n; i++) {
        int v = *(a + i);                         // int v = a[i];
        (*(cubetas + v))->encolar(v);             // cubetas[v]->encolar(v);
    }
    int pos = 0;
    for (int k = 0; k < rango; k++)
        while (!(*(cubetas + k))->estaVacia()) {  // !cubetas[k]->estaVacia()
            *(a + pos) = (*(cubetas + k))->desencolar();  // a[pos] = cubetas[k]->desencolar();
            pos++;
        }
    for (int k = 0; k < rango; k++)
        delete *(cubetas + k);                    // delete cubetas[k];
    delete[] cubetas;
}

void Ordenamiento::radix(int* a, int n) {
    int mayor = *a;                               // int mayor = a[0];
    for (int i = 1; i < n; i++)
        if (*(a + i) > mayor) mayor = *(a + i);   // if (a[i] > mayor) mayor = a[i];
    Cola* cubetas[10];
    for (int k = 0; k < 10; k++)
        *(cubetas + k) = new Cola();              // cubetas[k] = new Cola();
    for (int exp = 1; mayor / exp > 0; exp *= 10) {
        for (int i = 0; i < n; i++) {
            int d = (*(a + i) / exp) % 10;        // int d = (a[i] / exp) % 10;
            (*(cubetas + d))->encolar(*(a + i));  // cubetas[d]->encolar(a[i]);
        }
        int pos = 0;
        for (int k = 0; k < 10; k++)
            while (!(*(cubetas + k))->estaVacia()) {  // !cubetas[k]->estaVacia()
                *(a + pos) = (*(cubetas + k))->desencolar();  // a[pos] = cubetas[k]->desencolar();
                pos++;
            }
    }
    for (int k = 0; k < 10; k++)
        delete *(cubetas + k);                    // delete cubetas[k];
}
