# Datos sintéticos de la unidad 1.1 (inventados para el cuaderno, no son de clase).
# Semilla fija: con R 4.x y el generador por defecto (Mersenne-Twister), volver a
# correr este archivo produce exactamente los mismos CSV. check:r lo comprueba.
set.seed(20261209)

# 1. Tiempos de atención (minutos) en una ventanilla de servicio, por turno.
#    Asimétricos a la derecha, con dos esperas muy largas (atípicos).
minutos <- round(c(rgamma(38, shape = 4, rate = 0.5), 31.5, 36.2), 1)
turno <- sample(c("matutino", "vespertino"), 40, replace = TRUE)
orden <- sample(40)
write.csv(
  data.frame(minutos = minutos[orden], turno = turno),
  "tiempos-atencion.csv", row.names = FALSE, quote = FALSE
)

# 2. Encuesta de transporte de 120 estudiantes: medio, carrera, distancia y tiempo.
medio <- sample(c("Bus", "Auto", "Bicicleta", "A pie"), 120, replace = TRUE,
                prob = c(0.45, 0.25, 0.10, 0.20))
carrera <- sample(c("Sistemas", "Civil", "Industrial"), 120, replace = TRUE)
distancia_km <- round(ifelse(medio == "A pie", runif(120, 0.3, 2.5), runif(120, 1, 15)), 1)
velocidad <- c(Bus = 18, Auto = 28, Bicicleta = 14, "A pie" = 5)[medio]
trayecto_min <- round(60 * distancia_km / velocidad + rnorm(120, 6, 3))
trayecto_min <- pmax(trayecto_min, 3)
write.csv(
  data.frame(medio, carrera, distancia_km, trayecto_min),
  "transporte.csv", row.names = FALSE, quote = FALSE
)

# 3. Días de entrega de pedidos de una tienda en línea, por zona (60 pedidos).
zona <- rep(c("Norte", "Centro", "Sur"), each = 20)
base <- c(Norte = 3, Centro = 2, Sur = 4)[zona]
dias <- round(base + rexp(60, rate = 0.8), 1)
dias[c(17, 58)] <- c(14.5, 16.8)
write.csv(data.frame(zona, dias), "entregas.csv", row.names = FALSE, quote = FALSE)
