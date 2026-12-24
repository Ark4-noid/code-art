// Mar de fondo: the timeline. The drawing itself is mar.js, the file the editor types on screen.
import { stage } from '/lib/stage.js'

const source = await (await fetch('./mar.js')).text()
const { sin, abs, floor, max, hypot, log } = Math
const CARBON = '#131413', SAL = '#F2F0E9', OXIDO = '#FF5228', BRUMA = '#8E9BA3'
const RAMPA = ' .:-=+*#%@'

stage({
  source,
  entry: 'celda',
  // Everything mar.js can name.
  scope: {
    sin, abs, floor, max, hypot, log,
    // Eases from 0 to 1 between two moments, in seconds.
    suave: (t, a, b) => { const v = Math.max(0, Math.min(1, (t - a) / (b - a))); return v * v * (3 - 2 * v) },
    // A fixed random number per cell, 0 to 1.
    ruido: (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s) },
    // Light, 0 to 1, as a character: the brighter the cell, the denser the glyph.
    letra: (luz) => RAMPA[Math.floor(Math.max(0, Math.min(0.999, luz)) * RAMPA.length)],
    H: 30,
    SAL, OXIDO, BRUMA,
  },
  grid: { cols: 100, rows: 107, cell: [10.8, 18], font: '18px "DM Mono"', bloom: 0.5 },
  background: CARBON,
  duration: 16,
  window: 14,
  rest: 15,
  edits: [
    { line: 16, type: [0.8, 2.2], erase: 15.6 },   // mar de fondo
    { line: 18, type: [2.7, 3.9], erase: 15.35 },  // espuma
    { line: 11, type: [4.4, 5.7], erase: 15.1 },   // costa
    { line: 12, type: [5.8, 7.0], erase: 15.1 },
    { line: 9, type: [7.5, 8.8], erase: 14.85 },   // halo
    { line: 5, type: [9.3, 10.2], erase: 14.6 },   // amanece
  ],
  texts: [{ el: '#cierre', show: [[12.5, 14.4]] }],
})
