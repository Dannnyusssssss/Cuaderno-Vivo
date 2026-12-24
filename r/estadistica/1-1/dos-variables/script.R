datos <- read.csv("transporte.csv")

# Numérica con numérica: correlación lineal y diagrama de dispersión.
round(cor(datos$distancia_km, datos$trayecto_min), 4)
plot(datos$distancia_km, datos$trayecto_min, xlab = "Distancia (km)", ylab = "Minutos")

# Categórica con categórica: tabla de contingencia.
cruce <- table(datos$medio, datos$carrera)
cruce
round(prop.table(cruce, margin = 1), 3)   # proporciones por fila
barplot(t(cruce), beside = TRUE, legend.text = TRUE, ylab = "Estudiantes")

# Numérica por subgrupos de una categórica.
round(tapply(datos$trayecto_min, datos$medio, mean), 2)
tapply(datos$trayecto_min, datos$medio, median)
boxplot(trayecto_min ~ medio, data = datos, ylab = "Minutos")
