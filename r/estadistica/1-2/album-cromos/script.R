# (a) Con k cromos ya conseguidos, el siguiente nuevo sale con p = (6 - k) / 6.
#     La espera esperada (en sobres) es 1 / p, y las esperanzas se suman.
p <- (6 - 0:5) / 6
round(1 / p, 4)
sum(1 / p)

# (b) Simulación con semilla.
sobres_hasta_completar <- function() {
  faltan <- 1:6
  sobres <- 0
  while (length(faltan) > 0) {
    faltan <- setdiff(faltan, sample(6, 1))
    sobres <- sobres + 1
  }
  sobres
}
set.seed(606)
veces <- replicate(10000, sobres_hasta_completar())
mean(veces)

# (c) Proporción de álbumes completos con 10 sobres o menos.
mean(veces <= 10)
