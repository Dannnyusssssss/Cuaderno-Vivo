datos <- read.csv("soporte.csv")

# Conteos con sus totales por fila y por columna.
tabla <- table(datos$canal, datos$resuelta)
addmargins(tabla)

# Marginal y conjunta: se divide entre el gran total.
total <- sum(tabla)
sum(tabla[, "si"]) / total          # P(resuelta)
tabla["Telefono", "si"] / total     # P(Telefono y resuelta)

# Condicional: se divide entre el total de la fila (la condición).
round(prop.table(tabla, margin = 1), 4)
