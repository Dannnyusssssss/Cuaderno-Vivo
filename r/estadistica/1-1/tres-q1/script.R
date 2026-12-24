# Doce tiempos de espera (minutos), ya ordenados.
x <- c(12, 15, 15, 17, 18, 19, 21, 22, 22, 22, 25, 41)

# A mano (como en clase): posición h = p * (n + 1) e interpolación entre vecinos.
# Vale si h queda entre 1 y n; fuera de ahí se toma el mínimo o el máximo.
cuantil_mano <- function(x, p) {
  x <- sort(x)
  h <- p * (length(x) + 1)
  k <- floor(h)
  x[k] + (h - k) * (x[k + 1] - x[k])
}
0.25 * (length(x) + 1)     # la posición de Q1
cuantil_mano(x, 0.25)

# quantile() por defecto usa otra regla (type = 7).
quantile(x, 0.25)

# La regla de clase es type = 6.
quantile(x, 0.25, type = 6)

# boxplot() dibuja la caja con las bisagras de Tukey (fivenum).
fivenum(x)[2]
boxplot.stats(x)$stats[2]
