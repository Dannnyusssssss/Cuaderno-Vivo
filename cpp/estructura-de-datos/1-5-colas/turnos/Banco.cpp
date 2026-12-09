#include <iostream>
#include "Banco.h"

using namespace std;

Banco::Banco() {
    siguienteTurno = 1;
    atendidos = 0;
}

int Banco::llegaNormal() {
    int turno = siguienteTurno;
    if (!normales.encolar(turno)) {
        return -1;
    }
    siguienteTurno++;
    return turno;
}

int Banco::llegaConPrioridad(int prioridad) {
    int turno = siguienteTurno;
    if (!preferentes.encolar(turno, prioridad)) {
        return -1;
    }
    siguienteTurno++;
    return turno;
}

bool Banco::atender(int& turno, int& prioridad) {
    // Primero los que tienen prioridad; la cola ya los tiene en orden.
    if (preferentes.desencolar(turno, prioridad)) {
        atendidos++;
        return true;
    }
    if (normales.desencolar(turno)) {
        prioridad = -1;
        atendidos++;
        return true;
    }
    return false;
}

int Banco::getEsperando() const {
    return normales.getCantidad() + preferentes.getCantidad();
}

int Banco::getAtendidos() const {
    return atendidos;
}

void Banco::mostrar() const {
    cout << "Con prioridad: ";
    preferentes.mostrar();
    cout << "Normales: ";
    normales.mostrar();
}
