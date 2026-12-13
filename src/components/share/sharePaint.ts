const ink = '#1c192b'
const violet = '#5945b7'
const grey = '#615d79'
const white = '#ffffff'
const fog = '#f0eff8'
export function createSheet() {
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = 1350
  const ctx = canvas.getContext('2d')!
  const font = (size: number, weight: number) => {
    ctx.font =
      weight +
      ' ' +
      size +
      'px "Soda Inter", Inter, "Microsoft YaHei UI", "PingFang SC", Arial, sans-serif'
  }
  function rect(
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
    fill: string | CanvasGradient = white,
    border?: string,
  ) {
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, r)
    ctx.fillStyle = fill
    ctx.fill()
    if (border) {
      ctx.strokeStyle = border
      ctx.lineWidth = 2
      ctx.stroke()
    }
  }
  function type(
    label: string,
    x: number,
    y: number,
    max: number,
    size = 27,
    color = ink,
    weight = 700,
    align: CanvasTextAlign = 'left',
  ) {
    ctx.textAlign = align
    ctx.fillStyle = color
    ctx.textBaseline = 'middle'
    let px = size
    font(px, weight)
    while (px > 19 && ctx.measureText(label).width > max) font(--px, weight)
    let fitted = label
    if (ctx.measureText(fitted).width > max) {
      const chars = Array.from(label)
      while (chars.length && ctx.measureText(chars.join('') + '…').width > max) chars.pop()
      fitted = chars.join('').trimEnd() + '…'
    }
    ctx.fillText(fitted, x, y)
  }
  function paragraph(label: string, x: number, y: number, width: number, rows: number) {
    // Keep Latin words, numbers with units and trailing punctuation together.
    const parts =
      label.match(/[“「（(【]*([a-zA-Z0-9%.+'’-]+|.)[。，；：、！？）)」”】,.!?]*/gu) ?? []
    const wrap = (limit: number) => {
      const lines: string[] = []
      let line = ''
      for (const part of parts) {
        const next = line + part
        if (line && ctx.measureText(next).width > limit) {
          lines.push(line.trim())
          line = part.trimStart()
        } else line = next
      }
      if (line) lines.push(line.trim())
      return lines
    }
    let px = 27
    font(px, 500)
    let lines = wrap(width)
    while (px > 21 && (lines.length > rows || (lines.length > 1 && lines.at(-1)!.length < 5))) {
      font(--px, 500)
      lines = wrap(width)
    }
    if (lines.length > 1 && lines.length <= rows) {
      const balanced = wrap(Math.min(width, ctx.measureText(label).width / lines.length + px * 1.5))
      if (balanced.length === lines.length) lines = balanced
    }
    const shown = lines.slice(0, rows)
    const height = Math.min(px + 8, rows === 3 ? 30 : 34)
    shown.forEach((line, i) =>
      type(
        line + (i === rows - 1 && lines.length > rows ? '…' : ''),
        x,
        y + (i - (shown.length - 1) / 2) * height,
        width,
        px,
        ink,
        500,
      ),
    )
  }
  // A cross-origin portrait must never taint the actual export. Reuse only
  // browser-decoded, readable pixels. No extra network request on export.
  function portrait(
    img: HTMLImageElement | null,
    label: string,
    x: number,
    y: number,
    size: number,
  ) {
    rect(x, y, size, size, size * 0.22, '#e9e5fa')
    if (img?.complete && img.naturalWidth) {
      const part = document.createElement('canvas')
      part.width = part.height = size
      const c = part.getContext('2d')!
      const edge = Math.min(img.naturalHeight, img.naturalWidth)
      try {
        c.drawImage(
          img,
          (img.naturalWidth - edge) / 2,
          (img.naturalHeight - edge) * 0.15,
          edge,
          edge,
          0,
          0,
          size,
          size,
        )
        c.getImageData(0, 0, 1, 1)
        ctx.save()
        ctx.beginPath()
        ctx.roundRect(x, y, size, size, size * 0.22)
        ctx.clip()
        ctx.drawImage(part, x, y)
        ctx.restore()
        return
      } catch {
        /* Local initials are the offline fallback. */
      }
    }
    type(
      Array.from(label)[0]?.toUpperCase() ?? '?',
      x + size / 2,
      y + size / 2,
      size * 0.78,
      size * 0.47,
      violet,
      900,
      'center',
    )
  }
  function stripe(x: number, y: number, w: number, h: number, base: string) {
    const grad = ctx.createLinearGradient(x, y, x + w, y)
    grad.addColorStop(0, base)
    grad.addColorStop(1, '#332951')
    rect(x, y, w, h, 28, grad)
    ctx.save()
    ctx.clip()
    ctx.rotate(0.58)
    for (let i = -2000; i < 2000; i += 22) rect(i, -1100, 3, 2700, 0, '#ffffff09')
    ctx.restore()
  }
  function frame(title: string, mark: string, foot: string) {
    rect(0, 0, 1080, 1350, 0, '#f1f0f8')
    for (let y = 18; y < 1350; y += 26)
      for (let x = 16; x < 1080; x += 26) rect(x, y, 2, 2, 1, '#d2cee6')
    stripe(28, 26, 1024, 166, ink)
    ;[0, 1, 2].forEach((i) =>
      rect(64 + i * 16, 56, 10, 25, 5, ['#b2a1ff', '#9280f3', '#76e4e9'][i]!),
    )
    type('SODA  TERMINAL', 128, 69, 455, 25, '#ddd7ff', 850)
    type(title, 63, 135, 708, 54, white, 900)
    type(mark, 1014, 70, 396, 23, '#c6bdff', 800, 'right')
    ;[16, 20, 38, 26, 8, 22, 46, 65, 30, 20, 45, 35, 19, 10, 25, 35].forEach((h, i) =>
      rect(806 + i * 13, 132 - h / 2, 8, h, 4, i === 7 || i === 10 ? '#84e5ed' : '#b5a4f8'),
    )
    rect(30, 1258, 1020, 66, 24, ink)
    type(foot, 58, 1292, 617, 23, '#e1dcfc', 600)
    type('sodaterminal.com', 1019, 1292, 342, 28, white, 800, 'right')
  }
  return { canvas, rect, type, paragraph, portrait, stripe, frame, ink, violet, grey, white, fog }
}
export type Sheet = ReturnType<typeof createSheet>
