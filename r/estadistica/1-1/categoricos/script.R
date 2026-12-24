datos <- read.csv("transporte.csv")

# Frecuencias absolutas (conteos).
frecuencias <- table(datos$medio)
frecuencias

# Frecuencias relativas (proporciones) y porcentajes.
prop.table(frecuencias)
round(100 * prop.table(frecuencias), 2)

barplot(frecuencias, ylab = "Estudiantes")
pie(frecuencias)
