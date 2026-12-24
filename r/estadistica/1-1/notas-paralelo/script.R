notas <- c(14, 16, 12, 15, 17, 13, 15, 18, 2, 14, 16, 15, 13, 17, 14)

# Cuartiles con la regla de clase (type = 6) y con la de R por defecto.
quantile(notas, c(0.25, 0.75), type = 6)
quantile(notas, c(0.25, 0.75))

# Vallas y atípicos con la regla de clase.
q <- quantile(notas, c(0.25, 0.75), type = 6, names = FALSE)
riq <- q[2] - q[1]
vallas <- c(q[1] - 1.5 * riq, q[2] + 1.5 * riq)
vallas
notas[notas < vallas[1] | notas > vallas[2]]

# Con un atípico, la mediana describe mejor el centro que la media.
c(media = round(mean(notas), 4), mediana = median(notas))
