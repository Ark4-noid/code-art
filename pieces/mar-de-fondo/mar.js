// mar.js · el mar donde termina mi portafolio
function celda(x, y, t, f) {
  let luz = 0, tinta = BRUMA
  const d = y - H, sol = { x: 50, y: H, r: 11 }
  sol.y -= floor(12 * suave(t, 10.2, 12.4)) // amanece
  const r = hypot((x - sol.x) * 0.6, y - sol.y) / sol.r
  if (d <= 0) {
    if (r < 1) luz = 1.3 - r * r, tinta = OXIDO
    else luz = (1 + ruido(x, y)) / r ** 4 / 3, tinta = OXIDO // halo
    if (r < 1 && y == sol.y + 6) luz = 0
    const costa = (11 + 2 * sin(x / 2)) * max(0, 1 - x / 36) ** 2
    if (-d < costa) luz = costa + d < 1 ? 0.6 : 0.15, tinta = BRUMA
  } else {
    const z = log(d + 2), lado = (x - sol.x) / (d + 8)
    let ola = sin(z * 20 - f * 6 + 2 * sin(lado * 7 + f * 2))
    ola += 1.5 * sin(z * 6 + lado * 5 - f * 3) // mar de fondo
    luz = 0.3 + 0.22 * ola
    if (ola > 2.1) luz = 0.75, tinta = SAL // espuma
    const eje = x - sol.x + (1 + d / 10) * sin(z * 12 - f * 5)
    const brilla = abs(eje) < 9 + d / 4 && sin(z * 45 - f * 9 + x) > 0
    if (brilla) luz += 0.45, tinta = OXIDO // reflejo
  }
  return [letra(luz), tinta]
}
