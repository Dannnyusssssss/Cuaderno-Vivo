#include <iostream>

using namespace std;

// Ejemplo de la teoria de 3.1.4: pagar 3 con monedas de 1 y 3, un monto por celda.
int main() {
    int* dp = new int[4];
    *(dp + 0) = 0;  // dp[0] = 0;
    *(dp + 1) = *(dp + 0) + 1;  // dp[1] = dp[0] + 1;
    *(dp + 2) = *(dp + 1) + 1;  // dp[2] = dp[1] + 1;
    *(dp + 3) = *(dp + 0) + 1;  // dp[3] = dp[0] + 1;
    cout << *(dp + 3) << endl;  // dp[3]
    delete[] dp;
    return 0;
}
