#ifndef MEZCLA_H
#define MEZCLA_H

// Ordenación externa por mezcla con tres archivos de texto: F.txt (los datos),
// F1.txt y F2.txt (auxiliares). Los nombres son fijos: se crean o se
// sobrescriben en la carpeta donde corre el programa, y F1 y F2 no se borran.
class Mezcla {
public:
    // Escribe los n números de a en F.txt (lo vacía antes). Devuelve false si
    // no se pudo (por ejemplo, una carpeta sin permiso para escribir).
    bool escribirF(const int* a, int n);
    // Muestra F.txt en una línea, separado por espacios.
    void mostrarF() const;
    // Ordenan F.txt y devuelven cuántas pasadas hicieron.
    // Directa: tramos de 1, 2, 4... mientras sean menos que los n números.
    int directa(int n);
    // Natural: aprovecha los tramos que ya vienen ordenados; para con un solo tramo.
    int natural();

private:
    // Reparte F en F1 y F2: tramos de t, uno a cada archivo por turno.
    void repartirDirecta(int t);
    // Mezcla de a dos los tramos de t de F1 y F2 en tramos de 2t en F.
    void mezclarDirecta(int t);
    // Reparte F en F1 y F2: cambia de archivo donde un valor baja.
    void repartirNatural();
    // Mezcla los tramos de F1 y F2 en F; devuelve cuántos tramos escribió.
    int mezclarNatural();
};

#endif
