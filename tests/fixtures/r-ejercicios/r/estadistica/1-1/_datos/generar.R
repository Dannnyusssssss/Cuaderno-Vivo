# Datos de prueba de los tests de check:r (no son de clase).
set.seed(1)
write.csv(
  data.frame(minutos = c(12, 15, 15, 17, 18, 19, 21, 22, 22, 22, 25, 41)),
  "tiempos.csv", row.names = FALSE, quote = FALSE
)
