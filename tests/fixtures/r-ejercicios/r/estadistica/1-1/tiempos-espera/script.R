# Tiempos de espera (minutos) de una muestra propia de prueba.
tiempos <- read.csv("tiempos.csv")$minutos
mean(tiempos)
median(tiempos)
quantile(tiempos, 0.25, type = 6)
round(psych::describe(tiempos)$skew, 4)
