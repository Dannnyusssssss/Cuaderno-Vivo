consumo <- c(182, 175, 190, 175, 201, 168, 175, 188, 194, 179)

mean(consumo)
median(consumo)
names(which.max(table(consumo)))   # moda
diff(range(consumo))               # rango
round(sd(consumo), 4)
