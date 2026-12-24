// Mar de fondo: the timeline. The drawing itself is mar.js, the file the editor types on screen.
import { stage } from '/lib/stage.js'

const source = await (await fetch('./mar.js')).text()
const { sin, abs, floor, max, hypot } = Math
const CARBON = '#131413', SAL = '#F2F0E9', OXIDO = '#FF5228', BRUMA = '#8E9BA3'

stage({
  source,
  entry: 'celda',
  // Everything mar.js can name. `suave` eases from 0 to 1 between two moments, in seconds.
  scope: {
    sin, abs, floor, max, hypot,
    suave: (t, a, b) => { const v = Math.max(0, Math.min(1, (t - a) / (b - a))); return v * v * (3 - 2 * v) },
    H: 25,
    MAR: ' ..-~=^',
    SAL, OXIDO, BRUMA,
  },
  grid: { cols: 75, rows: 40, cell: [14.4, 24], font: '24px "DM Mono"', glow: [OXIDO] },
  background: CARBON,
  duration: 16,
  rest: 10,
  edits: [
    { line: 11, type: [1.0, 2.5], erase: 15.5 },   // mar de fondo
    { line: 13, type: [3.0, 4.2], erase: 15.2 },   // espuma
    { line: 8, type: [4.7, 6.2], erase: 14.9 },    // costa
    { line: 9, type: [6.3, 7.6], erase: 14.9 },
    { line: 14, type: [8.1, 9.6], erase: 14.6 },   // reflejo
    { line: 5, type: [9.9, 10.6], erase: 14.3 },   // amanece
  ],
  texts: [
    { el: '#titulo', show: [[-1, 9.6], [15.3, 99]] },
    { el: '#cierre', show: [[12.2, 14.2]] },
  ],
})
