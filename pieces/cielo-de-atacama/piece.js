// Cielo de Atacama: the timeline. The drawing itself is cielo.js, the file the editor shows on screen.
// Nothing is typed here: one number in that file, the exposure in hours, is turned by a slider.
import { stage } from '/lib/stage.js'

const source = await (await fetch('./cielo.js')).text()
const { sin, floor, hypot, atan2, PI } = Math
const CARBON = '#131413', SAL = '#F2F0E9', OXIDO = '#FF5228', BRUMA = '#8E9BA3'
const RAMPA = ' .:-=+*#%@'
const SUR = 53 // The row of the horizon, looking south. One row is one degree of sky.
const ruido = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s) }
const letra = (luz) => RAMPA[Math.floor(Math.max(0, Math.min(0.999, luz)) * RAMPA.length)]
const suave = (v) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v) }

// The stars at each distance from the pole. Positions are random, not a catalogue; what is real is how they turn.
const anillos = new Map()
function estrellas(anillo, f) {
  if (!anillos.has(anillo)) {
    const lista = []
    for (let k = 0; k < anillo / 6; k++) {
      if (ruido(anillo, k + 40) < 0.3) continue
      lista.push({ angulo: (ruido(anillo, k) - 0.5) * PI * 2, base: 0.3 + 0.7 * ruido(k, anillo) ** 2, tinta: ruido(anillo + 9, k) > 0.88 ? OXIDO : SAL, brillo: 0 })
    }
    anillos.set(anillo, lista)
  }
  const lista = anillos.get(anillo)
  // Twinkle: written in f, so it loops.
  for (const e of lista) e.brillo = e.base * (0.82 + 0.18 * sin(f * 6 + e.angulo * 50))
  return lista
}

// The hills under the sky: a bright ridge line and a dim slope that fades toward the viewer.
const cerro = (x) => SUR - (3 + 2 * sin(x * 0.13) + 1.5 * sin(x * 0.41 + 1) + 6 * Math.max(0, 1 - Math.abs(x - 76) / 18) ** 2)
function suelo(x, y) {
  const hondo = y - cerro(x)
  if (hondo < 0) return null
  if (hondo < 1) return [letra(0.62), BRUMA]
  return [letra(Math.max(0.12, 0.3 - hondo * 0.012) * (0.5 + ruido(x, y))), BRUMA]
}

// Hours of exposure at time t. It unwinds from 6 to 0 across the loop point, rests, then climbs back to 6.
function exposicion(t) {
  const u = t < 2.4 ? t + 14 : t
  if (u >= 12.4) return 6 * (1 - suave((u - 12.4) / 4))
  if (t < 4.2) return 0
  return 6 * suave((t - 4.2) / 6)
}

stage({
  source,
  entry: 'celda',
  // Everything cielo.js can name.
  scope: { PI, TAU: PI * 2, floor, hypot, atan2, estrellas, suelo, letra, SUR, SAL },
  grid: { cols: 100, rows: 107, cell: [10.8, 18], font: '18px "DM Mono"', bloom: 0.55 },
  background: CARBON,
  duration: 14,
  dials: [{
    line: 1, value: exposicion, digits: 2, range: [0, 6], el: '#exposicion',
    label: (v) => `exposición · ${v.toFixed(1).replace('.', ',')} h`,
  }],
  texts: [{ el: '#cierre', show: [[10.5, 12.3]] }],
})
