export type ShareCardTheme = 'light' | 'dark'

export type ElementPalette = {
  accent: string
  accentDark: string
  accentSoftLight: string
  accentSoftDark: string
  accentBorderLight: string
  accentBorderDark: string
  headerEnd: string
  glow: string
  waveHi: string
  waveLo: string
}

const DEFAULT_PALETTE: ElementPalette = {
  accent: '#5945b7',
  accentDark: '#a896ff',
  accentSoftLight: '#eeebff',
  accentSoftDark: '#2a2448',
  accentBorderLight: '#cfc7f5',
  accentBorderDark: '#4d4185',
  headerEnd: '#332956',
  glow: '#7f69f0',
  waveHi: '#84e5ed',
  waveLo: '#b5a4f8',
}

const ELEMENT_PALETTES: Record<string, ElementPalette> = {
  ether: {
    accent: '#6d3fd4',
    accentDark: '#c09eff',
    accentSoftLight: '#f1ebff',
    accentSoftDark: '#2f214f',
    accentBorderLight: '#d8c7fb',
    accentBorderDark: '#5b3f96',
    headerEnd: '#3a225c',
    glow: '#a06bff',
    waveHi: '#e39dff',
    waveLo: '#a78bfa',
  },
  ice: {
    accent: '#0c7fa8',
    accentDark: '#6fd8ff',
    accentSoftLight: '#e7f7fd',
    accentSoftDark: '#163142',
    accentBorderLight: '#b8e3f4',
    accentBorderDark: '#2b6687',
    headerEnd: '#193b52',
    glow: '#38bdf8',
    waveHi: '#8ef0ff',
    waveLo: '#60b8e8',
  },
  frost: {
    accent: '#0d74a8',
    accentDark: '#7dd3fc',
    accentSoftLight: '#e8f5fe',
    accentSoftDark: '#172e45',
    accentBorderLight: '#b9ddf6',
    accentBorderDark: '#2e628f',
    headerEnd: '#193554',
    glow: '#38a8f8',
    waveHi: '#a5f3fc',
    waveLo: '#70b7f4',
  },
  fire: {
    accent: '#c84b26',
    accentDark: '#ff8e6b',
    accentSoftLight: '#fff0eb',
    accentSoftDark: '#3f221d',
    accentBorderLight: '#f6cbc0',
    accentBorderDark: '#874536',
    headerEnd: '#4b2323',
    glow: '#fb6b42',
    waveHi: '#ffd08a',
    waveLo: '#f98866',
  },
  blazeforge: {
    accent: '#b8531b',
    accentDark: '#ffa963',
    accentSoftLight: '#fff2e6',
    accentSoftDark: '#3e2718',
    accentBorderLight: '#f4d0b2',
    accentBorderDark: '#85512e',
    headerEnd: '#4a291a',
    glow: '#f5842e',
    waveHi: '#ffe08a',
    waveLo: '#f59e56',
  },
  electric: {
    accent: '#2759cf',
    accentDark: '#7ea8ff',
    accentSoftLight: '#ebf1ff',
    accentSoftDark: '#1c294b',
    accentBorderLight: '#c4d6fb',
    accentBorderDark: '#3d5ea8',
    headerEnd: '#1e2f5c',
    glow: '#4f82ff',
    waveHi: '#7ee8ff',
    waveLo: '#7da4ff',
  },
  physical: {
    accent: '#a96b14',
    accentDark: '#f6c365',
    accentSoftLight: '#fdf5e4',
    accentSoftDark: '#3b2e19',
    accentBorderLight: '#eed6a7',
    accentBorderDark: '#7d602c',
    headerEnd: '#453520',
    glow: '#e5a43b',
    waveHi: '#ffe594',
    waveLo: '#e5b665',
  },
  wind: {
    accent: '#158068',
    accentDark: '#5eead4',
    accentSoftLight: '#e7f8f3',
    accentSoftDark: '#163532',
    accentBorderLight: '#b5e7db',
    accentBorderDark: '#2c6f66',
    headerEnd: '#173d3a',
    glow: '#2dd4bf',
    waveHi: '#99f6e4',
    waveLo: '#56ceb9',
  },
  lumiflux: {
    accent: '#8a52c4',
    accentDark: '#d8b4fe',
    accentSoftLight: '#f6eeff',
    accentSoftDark: '#332248',
    accentBorderLight: '#e0c9fb',
    accentBorderDark: '#694496',
    headerEnd: '#3b2556',
    glow: '#c084fc',
    waveHi: '#fde68a',
    waveLo: '#d1a4ff',
  },
}

export function resolveElementPalette(element?: string | null): ElementPalette {
  if (!element) return DEFAULT_PALETTE
  return ELEMENT_PALETTES[element.toLowerCase()] ?? DEFAULT_PALETTE
}

export function createSheet(theme: ShareCardTheme = 'light', element?: string | null) {
  const dark = theme === 'dark'
  const palette = resolveElementPalette(element)
  const ink = dark ? '#f3f2fb' : '#1c192b'
  const violet = dark ? palette.accentDark : palette.accent
  const grey = dark ? '#a6a1c2' : '#615d79'
  const white = dark ? '#191727' : '#ffffff'
  const fog = dark ? '#242138' : '#f1eff9'
  const surfaceBorder = dark ? '#312c4b' : '#dedbea'
  const accentSoft = dark ? palette.accentSoftDark : palette.accentSoftLight
  const accentBorder = dark ? palette.accentBorderDark : palette.accentBorderLight
  const gold = dark ? '#fbbf24' : '#b4690e'
  const goldSoft = dark ? '#3d2f14' : '#fef3dc'
  const goldBorder = dark ? '#7d5c1e' : '#f0cf8b'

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
    lineWidth = 2,
  ) {
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, r)
    ctx.fillStyle = fill
    ctx.fill()
    if (border) {
      ctx.strokeStyle = border
      ctx.lineWidth = lineWidth
      ctx.stroke()
    }
  }

  function card(
    x: number,
    y: number,
    w: number,
    h: number,
    r = 24,
    options?: {
      fill?: string | CanvasGradient
      border?: string
      topAccent?: string
      leftAccent?: string
      elevated?: boolean
    },
  ) {
    ctx.save()
    if (options?.elevated !== false) {
      ctx.shadowColor = dark ? 'rgba(4, 3, 12, 0.45)' : 'rgba(28, 25, 43, 0.065)'
      ctx.shadowBlur = dark ? 22 : 16
      ctx.shadowOffsetY = dark ? 8 : 5
    }
    rect(x, y, w, h, r, options?.fill ?? white)
    ctx.restore()
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, r)
    ctx.strokeStyle = options?.border ?? surfaceBorder
    ctx.lineWidth = 1.75
    ctx.stroke()
    if (options?.topAccent) {
      ctx.save()
      ctx.beginPath()
      ctx.roundRect(x, y, w, h, r)
      ctx.clip()
      ctx.fillStyle = options.topAccent
      ctx.fillRect(x, y, w, 5)
      ctx.restore()
    }
    if (options?.leftAccent) {
      ctx.save()
      ctx.beginPath()
      ctx.roundRect(x, y, w, h, r)
      ctx.clip()
      ctx.fillStyle = options.leftAccent
      ctx.fillRect(x, y, 6, h)
      ctx.restore()
    }
  }

  function measure(label: string, size = 22, weight = 700) {
    font(size, weight)
    return ctx.measureText(label).width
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
    while (px > 17 && ctx.measureText(label).width > max) font(--px, weight)
    let fitted = label
    if (ctx.measureText(fitted).width > max) {
      const chars = Array.from(label)
      while (chars.length && ctx.measureText(chars.join('') + '…').width > max) chars.pop()
      fitted = chars.join('').trimEnd() + '…'
    }
    ctx.fillText(fitted, x, y)
  }

  function pill(
    label: string,
    x: number,
    y: number,
    options?: {
      height?: number
      size?: number
      weight?: number
      padX?: number
      maxWidth?: number
      fill?: string
      border?: string
      color?: string
      align?: 'left' | 'right' | 'center'
    },
  ) {
    const height = options?.height ?? 36
    const size = options?.size ?? 20
    const weight = options?.weight ?? 750
    const padX = options?.padX ?? 16
    const maxWidth = options?.maxWidth ?? 360
    const textW = Math.min(measure(label, size, weight), maxWidth - padX * 2)
    const width = Math.min(maxWidth, Math.ceil(textW + padX * 2))
    const left =
      options?.align === 'right' ? x - width : options?.align === 'center' ? x - width / 2 : x
    rect(
      left,
      y,
      width,
      height,
      height / 2,
      options?.fill ?? accentSoft,
      options?.border ?? accentBorder,
      1.5,
    )
    type(
      label,
      left + width / 2,
      y + height / 2 + 0.5,
      width - padX * 1.4,
      size,
      options?.color ?? violet,
      weight,
      'center',
    )
    return width
  }

  function divider(x: number, y: number, w: number) {
    const grad = ctx.createLinearGradient(x, y, x + w, y)
    grad.addColorStop(0, dark ? 'rgba(255,255,255,0.02)' : 'rgba(89,69,183,0.03)')
    grad.addColorStop(0.15, dark ? 'rgba(255,255,255,0.11)' : 'rgba(89,69,183,0.15)')
    grad.addColorStop(0.85, dark ? 'rgba(255,255,255,0.11)' : 'rgba(89,69,183,0.15)')
    grad.addColorStop(1, dark ? 'rgba(255,255,255,0.02)' : 'rgba(89,69,183,0.03)')
    ctx.fillStyle = grad
    ctx.fillRect(x, y, w, 1.5)
  }

  function progressBar(x: number, y: number, w: number, h: number, ratio: number, fill = violet) {
    const clamped = Math.max(0, Math.min(1, ratio))
    rect(x, y, w, h, h / 2, dark ? '#2a2642' : '#e5e2f3')
    if (clamped > 0) {
      rect(x, y, Math.max(h, w * clamped), h, h / 2, fill)
    }
  }

  function paragraph(
    label: string,
    x: number,
    y: number,
    width: number,
    rows: number,
    color = ink,
  ) {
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
    let px = 25
    font(px, 500)
    let lines = wrap(width)
    while (px > 20 && (lines.length > rows || (lines.length > 1 && lines.at(-1)!.length < 5))) {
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
        color,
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
    accentOverride?: string,
  ) {
    const pal = accentOverride ? resolveElementPalette(accentOverride) : palette
    const radius = size * 0.22
    const cx = x + size / 2
    const cy = y + size / 2
    // Soft element halo behind portrait frame
    const halo = ctx.createRadialGradient(cx, cy, size * 0.14, cx, cy, size * 0.66)
    halo.addColorStop(0, pal.glow + (dark ? '38' : '26'))
    halo.addColorStop(1, pal.glow + '00')
    ctx.fillStyle = halo
    ctx.beginPath()
    ctx.arc(cx, cy, size * 0.66, 0, Math.PI * 2)
    ctx.fill()

    const bgGrad = ctx.createLinearGradient(x, y, x + size, y + size)
    bgGrad.addColorStop(0, dark ? pal.accentSoftDark : pal.accentSoftLight)
    bgGrad.addColorStop(1, dark ? '#201c34' : '#e6e2f8')
    rect(x, y, size, size, radius, bgGrad, dark ? pal.accentBorderDark : pal.accentBorderLight, 2)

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
        ctx.roundRect(x, y, size, size, radius)
        ctx.clip()
        ctx.drawImage(part, x, y)
        ctx.restore()
        ctx.beginPath()
        ctx.roundRect(x, y, size, size, radius)
        ctx.strokeStyle = dark ? pal.accentBorderDark : pal.accentBorderLight
        ctx.lineWidth = 2.2
        ctx.stroke()
        return
      } catch {
        /* Local initials are the offline fallback. */
      }
    }
    type(
      Array.from(label)[0]?.toUpperCase() ?? '?',
      cx,
      cy,
      size * 0.78,
      size * 0.46,
      dark ? pal.accentDark : pal.accent,
      900,
      'center',
    )
  }

  function stripe(x: number, y: number, w: number, h: number) {
    const grad = ctx.createLinearGradient(x, y, x + w, y + h * 0.4)
    grad.addColorStop(0, dark ? '#110f1d' : '#181529')
    grad.addColorStop(0.68, palette.headerEnd)
    grad.addColorStop(1, dark ? '#231d3c' : '#2c224c')
    rect(x, y, w, h, 28, grad, dark ? palette.accentBorderDark : undefined, 1.5)
    ctx.save()
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, 28)
    ctx.clip()
    // Subtle diagonal editorial grid lines
    ctx.save()
    ctx.rotate(0.58)
    for (let i = -2000; i < 2000; i += 22) rect(i, -1100, 2.5, 2700, 0, '#ffffff08')
    ctx.restore()
    // Luminous element bloom in top-right of header
    const bloom = ctx.createRadialGradient(
      x + w - 130,
      y + h * 0.45,
      10,
      x + w - 130,
      y + h * 0.45,
      290,
    )
    bloom.addColorStop(0, palette.glow + '4a')
    bloom.addColorStop(0.55, palette.glow + '14')
    bloom.addColorStop(1, palette.glow + '00')
    ctx.fillStyle = bloom
    ctx.fillRect(x, y, w, h)
    // Bottom hairline gleam
    ctx.fillStyle = palette.waveHi + '33'
    ctx.fillRect(x, y + h - 3, w, 3)
    ctx.restore()
  }

  function frame(
    title: string,
    mark: string,
    foot: string,
    options?: { badges?: readonly string[]; rightPill?: string },
  ) {
    // Backdrop with subtle element atmosphere wash
    rect(0, 0, 1080, 1350, 0, dark ? '#0f0d1a' : '#f2f1f8')
    const wash = ctx.createRadialGradient(900, 160, 40, 900, 160, 620)
    wash.addColorStop(0, palette.glow + (dark ? '22' : '16'))
    wash.addColorStop(1, palette.glow + '00')
    ctx.fillStyle = wash
    ctx.fillRect(0, 0, 1080, 700)
    // Dot matrix texture
    const dotColor = dark ? '#ffffff0e' : '#cfcbe4'
    for (let y = 18; y < 1350; y += 26)
      for (let x = 16; x < 1080; x += 26) rect(x, y, 2, 2, 1, dotColor)

    // Hero Header Banner
    stripe(28, 24, 1024, 168)
    ;[0, 1, 2].forEach((i) =>
      rect(64 + i * 16, 52, 10, 24, 5, [palette.waveLo, palette.glow, palette.waveHi][i]!),
    )
    type('SODA  TERMINAL', 126, 65, 320, 22, '#e2dcff', 850)

    // Optional compact header identity badges (element · specialty / stage)
    let badgeX = 368
    for (const badge of (options?.badges ?? []).slice(0, 2)) {
      const w = pill(badge, badgeX, 49, {
        height: 30,
        size: 17,
        weight: 750,
        padX: 13,
        maxWidth: 230,
        fill: 'rgba(255,255,255,0.12)',
        border: 'rgba(255,255,255,0.22)',
        color: '#f4f2ff',
      })
      badgeX += w + 10
    }

    type(title, 63, 132, options?.rightPill ? 610 : 708, 52, '#ffffff', 900)
    type(mark, 1014, 65, 340, 21, '#d2c9ff', 800, 'right')

    if (options?.rightPill) {
      pill(options.rightPill, 1014, 104, {
        height: 52,
        size: 25,
        weight: 850,
        padX: 22,
        maxWidth: 280,
        fill: palette.glow + '30',
        border: palette.waveHi + '88',
        color: '#ffffff',
        align: 'right',
      })
    } else {
      ;[16, 20, 38, 26, 8, 22, 46, 65, 30, 20, 45, 35, 19, 10, 25, 35].forEach((h, i) =>
        rect(
          806 + i * 13,
          130 - h / 2,
          8,
          h,
          4,
          i === 7 || i === 10 ? palette.waveHi : palette.waveLo,
        ),
      )
    }

    // Editorial Footer Bar
    const footBg = dark ? '#161326' : '#1b182c'
    rect(30, 1260, 1020, 64, 22, footBg, dark ? surfaceBorder : undefined, 1.5)
    rect(52, 1282, 8, 20, 4, palette.waveHi)
    type(foot, 74, 1292, 620, 22, '#e1dcfc', 600)
    type('sodaterminal.com', 1018, 1292, 300, 25, '#ffffff', 800, 'right')
  }

  return {
    canvas,
    ctx,
    dark,
    palette,
    rect,
    card,
    measure,
    type,
    pill,
    divider,
    progressBar,
    paragraph,
    portrait,
    stripe,
    frame,
    ink,
    violet,
    grey,
    white,
    fog,
    surfaceBorder,
    accentSoft,
    accentBorder,
    gold,
    goldSoft,
    goldBorder,
  }
}

export type Sheet = ReturnType<typeof createSheet>
