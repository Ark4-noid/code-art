let exposicion = 3.50 // horas con el obturador abierto
const polo = 23.65 // grados sobre el horizonte: la latitud
function celda(x, y, t, f) {
  const giro = exposicion * 15 * PI / 180 // el cielo gira 15° por hora
  const dx = (x - 50) * 0.6, dy = y - SUR + polo, r = hypot(dx, dy)
  let luz = 0, tinta = SAL
  for (const e of estrellas(floor(r), f)) {
    const arco = (atan2(dy, dx) - e.angulo + TAU) % TAU
    if (arco > giro + 1 / r) continue
    luz = e.brillo * (1 - 0.7 * (giro - arco) / (giro + 0.2))
    tinta = e.tinta
  }
  return suelo(x, y) || [letra(luz), tinta]
}
