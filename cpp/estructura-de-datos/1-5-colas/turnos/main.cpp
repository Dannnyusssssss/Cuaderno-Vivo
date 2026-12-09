#include <iostream>
#include "Banco.h"

using namespace std;

// Pide un entero hasta que se escriba uno valido. Devuelve false si se acaba la entrada.
bool leerEntero(const char* mensaje, int& valor) {
    while (true) {
        cout << mensaje;
        if (cin >> valor) {
            return true;
        }
        if (cin.eof()) {
            return false;
        }
        cout << "Entrada invalida: escribe un numero entero." << endl;
        cin.clear();
        cin.ignore(10000, '\n');
    }
}

// Pide una prioridad de 0 a PRIORIDAD_MAX. Devuelve false si se acaba la entrada.
bool leerPrioridad(int& prioridad) {
    while (true) {
        if (!leerEntero("Prioridad (0 = la mas urgente, 9 = la menos): ", prioridad)) {
            return false;
        }
        if (prioridad >= 0 && prioridad <= PRIORIDAD_MAX) {
            return true;
        }
        cout << "La prioridad va de 0 (la mas urgente) a " << PRIORIDAD_MAX
             << " (la menos urgente)." << endl;
    }
}

int main() {
    Banco banco;
    int opcion = -1;
    int turno = 0;
    int prioridad = 0;
    cout << "Pasan primero los turnos con prioridad (0 = el mas urgente); los normales" << endl
         << "esperan en una sala de " << MAX_CIRCULAR << " sillas." << endl;
    do {
        cout << endl
             << "1. Llega un cliente normal  2. Llega un cliente con prioridad  3. Atender"
             << "  4. Mostrar  0. Salir" << endl;
        if (!leerEntero("Opcion: ", opcion)) {
            cout << endl << "No hay mas datos." << endl;
            return 0;
        }
        switch (opcion) {
        case 1:
            turno = banco.llegaNormal();
            if (turno == -1) {
                cout << "La sala esta llena: el cliente no recibe turno." << endl;
            } else {
                cout << "Turno " << turno << " (normal): espera en la sala." << endl;
            }
            break;
        case 2:
            if (!leerPrioridad(prioridad)) {
                cout << endl << "No hay mas datos." << endl;
                return 0;
            }
            // leerPrioridad ya dejo la prioridad entre 0 y 9: el turno nunca es -1.
            turno = banco.llegaConPrioridad(prioridad);
            cout << "Turno " << turno << " (prioridad " << prioridad << "): espera." << endl;
            break;
        case 3:
            if (!banco.atender(turno, prioridad)) {
                cout << "No hay nadie esperando." << endl;
            } else if (prioridad == -1) {
                cout << "Pasa el turno " << turno << " (normal)." << endl;
            } else {
                cout << "Pasa el turno " << turno << " (prioridad " << prioridad << ")." << endl;
            }
            break;
        case 4:
            banco.mostrar();
            cout << "Esperando: " << banco.getEsperando() << "; atendidos: "
                 << banco.getAtendidos() << "." << endl;
            break;
        case 0:
            cout << "Fin. Atendidos: " << banco.getAtendidos() << "; quedaron "
                 << banco.getEsperando() << " esperando." << endl;
            break;
        default:
            cout << "Opcion invalida: elige de 0 a 4." << endl;
        }
    } while (opcion != 0);
    return 0;
}
