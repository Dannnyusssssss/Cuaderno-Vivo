# Datos sintéticos de la unidad 1.2 (inventados para el cuaderno, no son de clase).
# Semilla fija: con R 4.x y el generador por defecto (Mersenne-Twister), volver a
# correr este archivo produce exactamente el mismo CSV. check:r lo comprueba.
set.seed(20261224)

# 200 solicitudes de soporte técnico: canal por el que llegaron y si se
# resolvieron en el primer contacto (más probable por teléfono que por correo).
canal <- sample(c("Chat", "Correo", "Telefono"), 200, replace = TRUE,
                prob = c(0.45, 0.30, 0.25))
p_resuelta <- c(Chat = 0.65, Correo = 0.45, Telefono = 0.80)[canal]
resuelta <- ifelse(runif(200) < p_resuelta, "si", "no")
write.csv(data.frame(canal, resuelta), "soporte.csv", row.names = FALSE, quote = FALSE)
