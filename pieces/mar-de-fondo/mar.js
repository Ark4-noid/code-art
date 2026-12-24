// mar.js · el mar donde termina mi portafolio
function celda(x, y, t, f) {
  let c = ' ', tinta = BRUMA
  const d = y - H, sol = { x: 53, y: H + 3 }
  sol.y -= floor(11 * suave(t, 10.6, 12.8)) // amanece
  const r = hypot((x - sol.x) * 0.6, y - sol.y)
  if (d <= 0 && r < 7 && y != sol.y + 4) c = '@', tinta = OXIDO
  const cerro = (5 + sin(x * 0.8)) * max(0, 1 - x / 30) ** 2
  if (d <= 0 && -d < cerro) c = (x + y) % 2 ? '/' : '\\' // costa
  let ola = sin(x * 0.6 / (1 + d * 0.15) + d * 1.4 - f * 5)
  ola += 1.5 * sin(x * 0.09 + d * 0.5 + f * 2) // mar de fondo
  if (d > 0) c = MAR[floor(ola * 1.2 + 3.5)]
  if (d > 0 && ola > 1.5) tinta = SAL // espuma
  if (d > 0 && abs(x - sol.x) < 2 + d * 0.3 + ola) tinta = OXIDO
  return [c, tinta]
}
