# Los mismos tiempos de carga (segundos).
x <- c(2.1, 1.8, 2.4, 1.8, 3.0, 2.2, 1.9, 1.8)
n <- length(x)

range(x)                 # mínimo y máximo
diff(range(x))           # rango = máximo - mínimo

# Varianza muestral a mano: desviaciones al cuadrado entre n - 1.
d <- x - mean(x)
data.frame(x, d, d2 = round(d^2, 6))
sum(d^2)
sum(d^2) / (n - 1)
var(x)                   # var() divide entre n - 1

# Desviación estándar: la raíz de la varianza, en segundos.
sqrt(var(x))
sd(x)

# Dividir entre n da un valor menor: no es la varianza muestral.
sum(d^2) / n
