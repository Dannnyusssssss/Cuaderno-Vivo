consumo <- c(182, 175, 190, 175, 201, 168, 175, 188, 194, 179)

mean(consumo)
median(consumo)
tabla <- table(consumo)
names(tabla)[tabla == max(tabla)]  # moda (todas, si hay empate)
diff(range(consumo))               # rango
round(sd(consumo), 4)
