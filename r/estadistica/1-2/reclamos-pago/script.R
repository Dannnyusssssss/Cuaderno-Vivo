pago <- c(tarjeta = 0.55, transferencia = 0.35, efectivo = 0.10)
reclamo <- c(tarjeta = 0.02, transferencia = 0.04, efectivo = 0.06)

caminos <- pago * reclamo
caminos
total <- sum(caminos)
total                              # (a) probabilidad total

round(caminos / total, 4)          # (b) Bayes
names(which.max(caminos))
