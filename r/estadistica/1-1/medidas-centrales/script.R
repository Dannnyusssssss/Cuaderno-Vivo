# Tiempos de carga de una página web (segundos): datos propios de ejemplo.
x <- c(2.1, 1.8, 2.4, 1.8, 3.0, 2.2, 1.9, 1.8)

# Media: la suma entre la cantidad de datos.
sum(x) / length(x)
mean(x)

# Mediana: el dato del centro de los datos ordenados (aquí, el promedio de dos).
sort(x)
median(x)

# Moda: el valor que más se repite (si hay empate, salen todos).
tabla <- table(x)
tabla
names(tabla)[tabla == max(tabla)]

# Las desviaciones respecto de la media suman cero (salvo el redondeo de la máquina).
round(sum(x - mean(x)), 10)
