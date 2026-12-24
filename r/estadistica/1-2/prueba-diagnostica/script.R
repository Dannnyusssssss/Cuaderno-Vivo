p_d <- 0.02            # P(D): archivos dañados
aviso_si_d <- 0.95     # P(aviso | D)
aviso_si_sano <- 0.10  # P(aviso | no D)

# Probabilidad total del aviso.
p_aviso <- p_d * aviso_si_d + (1 - p_d) * aviso_si_sano
p_aviso

# Camino «dañado y con aviso».
p_d * aviso_si_d

# Bayes: P(D | aviso) y P(sano | sin aviso).
round(p_d * aviso_si_d / p_aviso, 4)
round((1 - p_d) * (1 - aviso_si_sano) / (1 - p_aviso), 4)

# Lo mismo, contando 10000 archivos imaginarios.
c(danados_con_aviso = 10000 * p_d * aviso_si_d,
  sanos_con_aviso = 10000 * (1 - p_d) * aviso_si_sano)
