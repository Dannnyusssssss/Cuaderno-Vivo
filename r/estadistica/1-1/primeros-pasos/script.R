# Primeros pasos: objetos, vectores y un data frame leído de un CSV.
n <- 5                       # un objeto con un número
espera <- c(4.5, 7.2, 3.8, 9.1, 6.0)   # un vector numérico (minutos)
length(espera)
espera * 60                  # la operación se aplica a cada elemento
sum(espera) / n

# Leer los datos: cada columna del CSV es una variable del data frame.
datos <- read.csv("tiempos-atencion.csv")
str(datos)
head(datos, 3)
nrow(datos)
datos$minutos[1:5]           # una columna, con $
table(datos$turno)
