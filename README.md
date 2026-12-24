# code-art

Scenes drawn with text, by [Daniel Suares](https://danielsuares.com). Each piece is a small JavaScript file that
decides one character at a time; the editor on screen types that same file, and the picture changes as each line
lands.

<p align="center">
  <img src="pieces/mar-de-fondo/still.png" width="320" alt="Mar de fondo: an ASCII sea with an orange sun rising beside a coastline, above an editor showing the code that draws it" />
</p>

## Pieces

| Piece | What it is |
| --- | --- |
| [`mar-de-fondo`](pieces/mar-de-fondo) | The sea that closes my portfolio, rewritten as 24 lines of text-mode JavaScript: a sea in perspective, swell, foam, a coastline, a sun with its halo and reflection, and a sunrise. 16 s, seamless loop. |

## How it works

A piece is a folder in `pieces/` with three files:

- `mar.js` (any name): the drawing. One function, `celda(x, y, t, f)`, returns a character and a colour for a
  cell of the grid. `t` is seconds; `f` runs from 0 to 2π over the loop, so anything written in `f` repeats
  without a seam.
- `piece.js`: the timeline. Which lines get typed, when, and which words fade in.
- `index.html`: the layout, 1080 × 1920.

`lib/stage.js` is shared. It compiles **only the lines the editor shows as finished** and draws the grid with
that function, so the code on screen is the code that is running. A half-typed line does nothing yet.

## Run it

Needs Node 20+, Google Chrome and `ffmpeg` on the PATH.

```sh
npm install
npm run dev                          # live preview at http://127.0.0.1:4173/pieces/mar-de-fondo/
npm run render -- mar-de-fondo       # out/mar-de-fondo/mar-de-fondo.mp4 (H.264, 30 fps, silent)
npm run still  -- mar-de-fondo 13.5  # one PNG at 13.5 s
npm run check  -- mar-de-fondo       # re-encode at a phone-feed bitrate to check the glyphs survive
```

Rendering is deterministic: the page is seeked frame by frame and captured with Playwright, then encoded by
ffmpeg. The same command gives the same video.

## Adding a piece

Copy `pieces/mar-de-fondo`, write a new cell function, and list the lines to type in `piece.js`. The layout keeps
text out of the top 12 %, the bottom 20 % and the right 140 px of the frame, where a vertical video player puts its
own interface.

## Licence

Code: [MIT](LICENSE). Fonts are installed from npm and keep their own licence (SIL Open Font License): Inter,
DM Mono and Instrument Serif.

---

**En español.** Escenas dibujadas con texto. Cada pieza es un archivo de JavaScript que decide un carácter a la
vez; el editor en pantalla escribe ese mismo archivo y la imagen cambia con cada línea. Más trabajo en
[danielsuares.com](https://danielsuares.com).
