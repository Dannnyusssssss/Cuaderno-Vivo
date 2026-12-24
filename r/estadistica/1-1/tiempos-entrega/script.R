datos <- read.csv("entregas.csv")

# (a) Resumen por zona.
round(tapply(datos$dias, datos$zona, mean), 2)
tapply(datos$dias, datos$zona, median)
round(tapply(datos$dias, datos$zona, sd), 2)

# (b) Atípicos de toda la muestra con 1,5 * RIQ (cuartiles con la regla de clase).
q <- quantile(datos$dias, c(0.25, 0.75), type = 6, names = FALSE)
riq <- q[2] - q[1]
limites <- c(q[1] - 1.5 * riq, q[2] + 1.5 * riq)
limites
datos[datos$dias < limites[1] | datos$dias > limites[2], ]

# (c) La zona con mayor desviación estándar es la más variable; con atípicos,
#     la mediana describe mejor el centro.
names(which.max(tapply(datos$dias, datos$zona, sd)))
boxplot(dias ~ zona, data = datos, ylab = "Días")
