// Renders a piece to video: every frame is seeked in the page, captured with Playwright and encoded by ffmpeg.
//
//   npm run render -- <piece>              out/<piece>/<piece>.mp4
//   npm run still  -- <piece> 12.5 [...]   out/<piece>/still-12.50.png, one per time in seconds
//   npm run check  -- <piece>              re-encodes the MP4 at a phone-feed bitrate, for a legibility check
//
// Needs Google Chrome (or a Playwright Chromium) and ffmpeg on the PATH.
import { chromium } from 'playwright-core'
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, rm } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { serve } from './serve.mjs'

const root = resolve(fileURLToPath(import.meta.url), '../..')
const argv = process.argv.slice(2)
const mode = argv[0] === '--still' ? 'still' : argv[0] === '--check' ? 'check' : 'video'
const rest = mode === 'video' ? argv : argv.slice(1)
const piece = rest[0] ?? 'mar-de-fondo'
if (!existsSync(resolve(root, 'pieces', piece, 'index.html'))) {
  console.error(`No piece at pieces/${piece}/index.html`)
  process.exit(1)
}
const out = resolve(root, 'out', piece)
const video = resolve(out, `${piece}.mp4`)
const ffmpeg = (args) => {
  const run = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', ...args], { stdio: 'inherit' })
  if (run.status !== 0) throw new Error('ffmpeg failed')
}

if (mode === 'check') {
  // Instagram re-encodes uploads; about 3.5 Mbps is the range a 1080p reel ends up in.
  const feed = resolve(out, `${piece}-feed.mp4`)
  ffmpeg(['-i', video, '-c:v', 'libx264', '-b:v', '3500k', '-maxrate', '3500k', '-bufsize', '7000k', '-pix_fmt', 'yuv420p', feed])
  for (const t of rest.slice(1).length ? rest.slice(1) : ['3', '9', '13']) {
    ffmpeg(['-ss', t, '-i', feed, '-frames:v', '1', resolve(out, `feed-${Number(t).toFixed(2)}.png`)])
  }
  console.log(feed)
  process.exit(0)
}

const { server, port } = await serve()
const browser = await chromium.launch({ channel: 'chrome' }).catch(() => chromium.launch())
try {
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 })
  page.on('pageerror', (e) => console.error('page:', e.message))
  await page.goto(`http://127.0.0.1:${port}/pieces/${piece}/`)
  await page.waitForFunction(() => window.piece?.ready)
  const { fps, frames } = await page.evaluate(() => ({ fps: window.piece.fps, frames: window.piece.frames }))
  await mkdir(out, { recursive: true })

  if (mode === 'still') {
    for (const t of rest.slice(1).length ? rest.slice(1) : ['0']) {
      await page.evaluate((i) => window.piece.seek(i), Math.round(Number(t) * fps))
      const file = resolve(out, `still-${Number(t).toFixed(2)}.png`)
      await page.screenshot({ path: file })
      console.log(file)
    }
  } else {
    const dir = resolve(out, 'frames')
    await rm(dir, { recursive: true, force: true })
    await mkdir(dir, { recursive: true })
    for (let i = 0; i < frames; i++) {
      await page.evaluate((n) => window.piece.seek(n), i)
      await page.screenshot({ path: resolve(dir, String(i).padStart(5, '0') + '.png') })
      if (i % 60 === 0) console.log(`frame ${i} / ${frames}`)
    }
    ffmpeg([
      '-framerate', String(fps), '-i', resolve(dir, '%05d.png'),
      '-c:v', 'libx264', '-preset', 'slow', '-crf', '12', '-pix_fmt', 'yuv420p',
      '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709',
      '-movflags', '+faststart', '-an', video,
    ])
    console.log(video)
  }
} finally {
  await browser.close()
  server.close()
}
