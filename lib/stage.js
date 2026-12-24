// The stage every piece shares: a grid of characters drawn by the piece's own source, and an editor that types
// that source. Nothing here is specific to one piece.
//
// The picture on screen is always computed by the lines the editor shows as complete. A line that is still being
// typed does nothing yet; when it is finished the grid dissolves from the old function to the new one.

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const clamp = (v) => Math.max(0, Math.min(1, v))
const smooth = (v) => v * v * (3 - 2 * v)
const hash = (x, y) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return s - Math.floor(s)
}

function highlight(line) {
  const at = line.indexOf('//')
  const code = esc(at < 0 ? line : line.slice(0, at))
    .replace(/\b(\d+(\.\d+)?)\b/g, '<span class="d">$1</span>')
    .replace(/\b(const|let|function|return|if|else)\b/g, '<span class="k">$1</span>')
  return code + (at < 0 ? '' : `<span class="c">${esc(line.slice(at))}</span>`)
}

/**
 * @param {object} o
 * @param {string} o.source     The piece's source. It must define a function with the name in `o.entry`.
 * @param {string} o.entry      Name of the cell function: (x, y, t, f) => [character, colour].
 * @param {object} o.scope      Names the source may use (maths helpers, palette, constants).
 * @param {object} o.grid       { cols, rows, cell: [w, h], font, bloom: 0..1 strength of the glow pass }
 * @param {number} o.window     Lines the editor shows at once; it scrolls to keep the line being typed in view.
 * @param {number} o.duration   Seconds. `f` runs from 0 to 2π over it, so anything written in `f` loops.
 * @param {Array}  o.edits      [{ line, type: [from, to], erase }] lines (1-based) that get typed and later erased.
 * @param {number} o.rest       Line where the cursor waits when nothing is being typed.
 * @param {Array}  o.dials      [{ line, value: (t) => number, digits, range: [min, max], el, label }] a number in
 *                              the source that changes over time. The line is rewritten with the current value
 *                              before it runs, and `el` (a slider) gets --v, 0 to 1, and its <output> the label.
 * @param {Array}  o.texts      [{ el, show: [[from, to], ...] }] elements faded in and out.
 */
export async function stage(o) {
  const { cols, rows, cell, font, bloom = 0 } = o.grid
  const fps = o.fps ?? 30
  const dissolve = o.dissolve ?? 0.3
  const lines = o.source.replace(/\s+$/, '').split('\n')
  const edits = new Map((o.edits ?? []).map((e) => [e.line, e]))
  const dials = new Map((o.dials ?? []).map((d) => [d.line, d]))
  const dialText = (d, t) => d.value(t).toFixed(d.digits ?? 1)
  // The text of line i (0-based) at time t: as written, or with its first number replaced by the dial's value.
  const lineAt = (i, t) => (dials.has(i + 1) ? lines[i].replace(/\d+(\.\d+)?/, dialText(dials.get(i + 1), t)) : lines[i])
  const canvas = document.querySelector('#art')
  canvas.width = Math.ceil(cols * cell[0])
  canvas.height = rows * cell[1]
  const ctx = canvas.getContext('2d')
  const pre = document.querySelector('.editor pre')
  const visible = o.window ?? lines.length
  await Promise.all([document.fonts.load(font, 'Aa'), document.fonts.ready])

  // 'absent' | 'typing' | 'active' for every line at time t.
  const state = (n, t) => {
    const e = edits.get(n)
    if (!e) return 'active'
    if (t < e.type[0] || t >= e.erase) return 'absent'
    return t < e.type[1] ? 'typing' : 'active'
  }
  const compiled = new Map()
  const compile = (t) => {
    const text = lines.map((_, i) => (state(i + 1, t) === 'active' ? lineAt(i, t) : null)).filter((l) => l !== null).join('\n')
    if (!compiled.has(text))
      compiled.set(text, new Function(...Object.keys(o.scope), `${text}\nreturn ${o.entry}`)(...Object.values(o.scope)))
    return compiled.get(text)
  }
  const changes = [...edits.values()].flatMap((e) => [e.type[1], e.erase]).sort((a, b) => a - b)

  function draw(t) {
    const f = (t / o.duration) * Math.PI * 2
    const last = changes.filter((c) => c <= t).pop()
    const mix = last === undefined ? 1 : smooth(clamp((t - last) / dissolve))
    const now = compile(t)
    const before = mix < 1 ? compile(last - 1e-6) : now
    ctx.filter = 'none'
    ctx.globalAlpha = 1
    ctx.globalCompositeOperation = 'source-over'
    ctx.fillStyle = o.background
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.font = font
    ctx.textBaseline = 'top'
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < cols; x++) {
        const [c, ink] = (hash(x, y) < mix ? now : before)(x, y, t, f)
        if (!c || c === ' ') continue
        ctx.fillStyle = ink
        ctx.fillText(c, x * cell[0], y * cell[1])
      }
    if (bloom) {
      // One blurred copy added on top: bright characters glow, dark ones stay dark.
      ctx.filter = 'blur(9px)'
      ctx.globalAlpha = bloom
      ctx.globalCompositeOperation = 'lighter'
      ctx.drawImage(canvas, 0, 0)
    }
  }

  // Index, among the lines shown at time t, of the line the editor should keep in view.
  function focus(t) {
    let index = 0, shown = -1, best = -1, bestAge = Infinity
    for (let i = 0; i < lines.length; i++) {
      const n = i + 1, s = state(n, t)
      if (s === 'absent') continue
      shown++
      if (s === 'typing') return shown
      const e = edits.get(n)
      const age = e ? Math.min(Math.abs(t - e.type[1]), Math.abs(e.erase - t)) : n === o.rest ? 1e3 : Infinity
      if (age < bestAge) (bestAge = age), (best = shown)
    }
    return best < 0 ? index : best
  }
  const count = (t) => lines.filter((_, i) => state(i + 1, t) !== 'absent').length
  const target = (t) => Math.max(0, Math.min(count(t) - visible, focus(t) - Math.floor(visible / 2)))
  // Averaging the target over the last 0.3 s makes the scroll glide and keeps every frame seekable.
  const scroll = (t) => {
    let sum = 0
    for (let k = 0; k < 6; k++) sum += target(Math.max(0, t - k * 0.05))
    return sum / 6
  }

  function write(t) {
    let html = ''
    let number = 0
    const typing = lines.findIndex((_, i) => state(i + 1, t) === 'typing') + 1
    for (let i = 0; i < lines.length; i++) {
      const n = i + 1
      const s = state(n, t)
      if (s === 'absent') continue
      number++
      const e = edits.get(n)
      let text = lineAt(i, t)
      const dial = dials.get(n)
      let cls = dial && dialText(dial, t) !== dialText(dial, Math.max(0, t - 1 / fps)) ? 'on' : ''
      let cursor = ''
      if (s === 'typing') {
        const indent = text.length - text.trimStart().length
        const shown = indent + Math.floor(clamp((t - e.type[0]) / (e.type[1] - e.type[0] - 0.15)) * (text.length - indent))
        text = text.slice(0, shown)
        cls = 'on'
        cursor = '<span class="cur"></span>'
      } else if (e && t - e.type[1] < 0.6) cls = 'on'
      else if (e && e.erase - t < 0.22) cls = 'sel'
      else if (!typing && n === o.rest && t % 1 < 0.5) cursor = '<span class="cur"></span>'
      html += `<div class="${cls}"><span class="n">${number}</span>${highlight(text)}${cursor}</div>`
    }
    pre.innerHTML = html
    pre.style.transform = `translateY(${-scroll(t) * parseFloat(getComputedStyle(pre).lineHeight)}px)`
  }

  function turn(t) {
    for (const d of dials.values()) {
      if (!d.el) continue
      const node = document.querySelector(d.el)
      const [min, max] = d.range
      node.style.setProperty('--v', clamp((d.value(t) - min) / (max - min)))
      const out = node.querySelector('output')
      if (out) out.textContent = d.label ? d.label(d.value(t)) : dialText(d, t)
    }
  }

  function fade(t) {
    for (const { el, show, time = 0.4 } of o.texts ?? []) {
      const node = document.querySelector(el)
      node.style.opacity = Math.max(...show.map(([a, b]) => smooth(clamp((t - a) / time)) * smooth(clamp((b - t) / time))))
    }
  }

  const seek = (i) => {
    const t = (i % Math.round(o.duration * fps)) / fps
    draw(t)
    write(t)
    turn(t)
    fade(t)
  }
  seek(0)
  window.piece = { ready: true, fps, frames: Math.round(o.duration * fps), seek }

  // Opened by hand (npm run dev): play in real time. The renderer never takes this path.
  if (!navigator.webdriver) {
    const start = performance.now()
    const loop = () => {
      seek(Math.floor(((performance.now() - start) / 1000) * fps))
      requestAnimationFrame(loop)
    }
    loop()
  }
}
