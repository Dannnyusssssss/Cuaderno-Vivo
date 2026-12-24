datos <- read.csv("tiempos-atencion.csv")
m <- datos$minutos

# Resumen completo de una variable numérica.
psych::describe(m)

# Con asimetría positiva, la media queda a la derecha de la mediana.
c(media = mean(m), mediana = median(m))

hist(m, xlab = "Minutos", main = "Tiempos de atención")
