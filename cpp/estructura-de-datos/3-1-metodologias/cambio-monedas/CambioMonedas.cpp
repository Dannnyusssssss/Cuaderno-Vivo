#include "CambioMonedas.h"

int exhaustiva(int* monedas, int k, int m, int& llamadas) {
    llamadas++;
    if (m == 0) {
        return 0;
    }
    int mejor = INF;
    for (int i = 0; i < k; i++) {
        if (*(monedas + i) <= m) {                       // monedas[i] <= m
            // Una moneda, mas lo que cueste pagar el resto.
            int total = exhaustiva(monedas, k, m - *(monedas + i), llamadas) + 1;  // m - monedas[i]
            if (total < mejor) {
                mejor = total;
            }
        }
    }
    return mejor;
}

int voraz(int* monedas, int k, int m) {
    int usadas = 0;
    int queda = m;
    for (int i = k - 1; i >= 0; i--) {
        while (*(monedas + i) <= queda) {                // monedas[i] <= queda
            queda = queda - *(monedas + i);              // queda - monedas[i]
            usadas++;
        }
    }
    return usadas;
}

int memoizacion(int* monedas, int k, int m, int& llamadas) {
    int* tabla = new int[m + 1];
    for (int j = 0; j <= m; j++) {
        *(tabla + j) = INF;                              // tabla[j] = INF;
    }
    int minimo = resolver(monedas, k, m, tabla, llamadas);
    delete[] tabla;
    return minimo;
}

int resolver(int* monedas, int k, int m, int* tabla, int& llamadas) {
    llamadas++;
    // El caso base va antes de mirar la tabla.
    if (m == 0) {
        return 0;
    }
    if (*(tabla + m) != INF) {                           // tabla[m] != INF
        return *(tabla + m);                             // return tabla[m];
    }
    int mejor = INF;
    for (int i = 0; i < k; i++) {
        if (*(monedas + i) <= m) {                       // monedas[i] <= m
            int total = resolver(monedas, k, m - *(monedas + i), tabla, llamadas) + 1;  // m - monedas[i]
            if (total < mejor) {
                mejor = total;
            }
        }
    }
    *(tabla + m) = mejor;                                // tabla[m] = mejor;
    return mejor;
}

int dinamica(int* monedas, int k, int m) {
    int* dp = new int[m + 1];
    *(dp + 0) = 0;                                       // dp[0] = 0;
    for (int j = 1; j <= m; j++) {
        *(dp + j) = INF;                                 // dp[j] = INF;
    }
    for (int j = 1; j <= m; j++) {
        for (int i = 0; i < k; i++) {
            // La moneda i cabe en j y, con ella, se usan menos.
            if (*(monedas + i) <= j && *(dp + j - *(monedas + i)) + 1 < *(dp + j)) {  // dp[j - monedas[i]] + 1 < dp[j]
                *(dp + j) = *(dp + j - *(monedas + i)) + 1;  // dp[j] = dp[j - monedas[i]] + 1;
            }
        }
    }
    int minimo = *(dp + m);                              // dp[m]
    delete[] dp;
    return minimo;
}

int vueltaAtras(int* monedas, int k, int m, int& llamadas) {
    int mejor = INF;
    probar(monedas, k - 1, m, 0, mejor, llamadas);
    return mejor;
}

void probar(int* monedas, int ultima, int m, int usadas, int& mejor, int& llamadas) {
    llamadas++;
    if (m == 0) {
        // Solo se llega aqui con menos monedas que la mejor.
        mejor = usadas;
        return;
    }
    // Falta al menos una moneda mas: si con ella ya no mejora, se poda.
    if (usadas + 1 >= mejor) {
        return;
    }
    for (int i = ultima; i >= 0; i--) {
        if (*(monedas + i) <= m) {                       // monedas[i] <= m
            probar(monedas, i, m - *(monedas + i), usadas + 1, mejor, llamadas);  // m - monedas[i]
        }
    }
}
