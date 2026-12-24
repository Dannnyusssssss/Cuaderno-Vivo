x <- c(7, 3, 9, 4, 6, 8, 10, 2)

cuantil_clase <- function(x, p) {
  x <- sort(x)
  n <- length(x)
  h <- p * (n + 1)
  if (h <= 1) return(x[1])
  if (h >= n) return(x[n])
  k <- floor(h)
  x[k] + (h - k) * (x[k + 1] - x[k])
}

p <- seq(0.1, 0.9, by = 0.1)
mios <- sapply(p, function(pi) cuantil_clase(x, pi))
mios
all.equal(mios, quantile(x, p, type = 6, names = FALSE))

# Dónde difiere de la regla por defecto de R (type = 7).
por_defecto <- quantile(x, p, names = FALSE)
data.frame(p, clase = mios, r = por_defecto)[abs(mios - por_defecto) > 1e-9, ]
