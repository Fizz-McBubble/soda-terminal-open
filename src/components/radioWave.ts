// Keep samples off the React render path. One source and graph per mounted audio element.
export function connectRadio(audio: HTMLAudioElement) {
  if (typeof AudioContext === 'undefined') return null
  let context: AudioContext | undefined
  try {
    context = new AudioContext()
    // Native media may play when Web Audio is still blocked. Keep native output in that case.
    if (context.state === 'suspended' && !navigator.userActivation?.hasBeenActive) {
      void context.close()
      return null
    }
    if (context.state === 'suspended') void context.resume().catch(() => {})
    const analyser = context.createAnalyser()
    analyser.fftSize = 2048
    analyser.minDecibels = -88
    analyser.maxDecibels = -20
    analyser.smoothingTimeConstant = 0.48
    const volume = context.createGain()
    analyser.connect(volume).connect(context.destination)
    context.createMediaElementSource(audio).connect(analyser)
    return { context, analyser, volume }
  } catch {
    void context?.close()
    return null
  }
}

// The full song stays in time order. Only the small live pulse uses the playback analyser.
// Paint in physical pixels so narrow bars also stay clean at fractional browser zoom.
export function followRadio(
  canvas: HTMLCanvasElement,
  audio: HTMLAudioElement,
  envelope: string,
  analyser: AnalyserNode | null,
  palette: 'light' | 'dark' = 'dark',
) {
  const light = palette === 'light'
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const peaks = Array.from(envelope, (v) => (parseInt(v, 36) / 35) ** 2.6)
  const spectrum = new Uint8Array(analyser?.frequencyBinCount ?? 0)
  let bins = new Uint16Array(0)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let levels = new Float32Array(0)
  let lavender: CanvasGradient
  let cyan: CanvasGradient
  let scale = 1
  let frame = 0
  let last = -Infinity

  function paint(context: CanvasRenderingContext2D, elapsed = 16) {
    const { width, height } = canvas
    const count = levels.length
    if (!count) return
    const progress = audio.duration > 0 ? Math.min(1, audio.currentTime / audio.duration) : 0
    const head = Math.round(width * progress)
    const bar = Math.max(1, Math.round((width / count) * 0.54))
    const live = analyser && !reduced.matches
    if (live) analyser.getByteFrequencyData(spectrum)
    context.clearRect(0, 0, width, height)
    // Fast attack, soft release. Use time rather than frame counts on 60/120 Hz displays.
    const attack = 1 - Math.exp(-elapsed / 28)
    const release = 1 - Math.exp(-elapsed / 160)
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count
      const x = Math.round(t * width - bar / 2)
      const base = peaks[Math.floor(t * peaks.length)]!
      let level = 0
      if (live) {
        const first = bins[i]!
        const stop = Math.max(first + 1, bins[i + 1]!)
        let sum = 0
        for (let n = first; n < stop; n++) sum += spectrum[n]!
        const energy = (sum / (stop - first) / 255) ** 2
        const prev = levels[i]!
        level = prev + (energy - prev) * (energy > prev ? attack : release)
        levels[i] = level
      }
      const strength = Math.min(1, 0.1 + base * (live ? 0.41 : 0.72) + level * (0.49 + 0.2 * t))
      const half = Math.max(1, Math.round(height * strength * 0.4))
      const y = Math.round(height / 2) - half
      const accent = live && i % 3 === 1
      context.fillStyle = accent || (x < head && i % 3 === 2) ? cyan : lavender
      context.globalAlpha = x < head ? 1 : 0.6 + strength * 0.39
      context.beginPath()
      context.roundRect(x, y, bar, half * 2, bar / 2)
      context.fill()
    }
    context.globalAlpha = 1
    if (audio.duration > 0) {
      const line = Math.max(1, Math.round(scale * 1.5))
      context.fillStyle = light ? '#5b3ad32e' : '#cdbefa26'
      context.fillRect(0, height - line, width, line)
      context.fillStyle = cyan
      context.fillRect(0, height - line, head, line)
    }
    if (progress > 0) {
      const line = Math.max(2, Math.round(2 * scale))
      context.fillStyle = light ? '#291564' : '#f2fbff'
      context.beginPath()
      context.roundRect(
        Math.min(width - line, Math.max(0, head - Math.floor(line / 2))),
        0,
        line,
        height,
        line / 2,
      )
      context.fill()
    }
  }

  const tick = (now: number) => {
    const elapsed = now - last
    if (elapsed >= 16) {
      last = now
      paint(ctx, Math.min(80, elapsed))
    }
    frame = requestAnimationFrame(tick)
  }
  const refresh = () => {
    cancelAnimationFrame(frame)
    const { clientWidth, clientHeight } = canvas
    // Desktop layout also uses CSS zoom. Measure the rendered width, independent of the route's Y pulse.
    const zoom = clientWidth ? canvas.getBoundingClientRect().width / clientWidth : 1
    scale = (window.devicePixelRatio || 1) * zoom
    const count = Math.min(peaks.length, Math.floor(clientWidth / 6))
    levels = new Float32Array(count)
    canvas.width = Math.round(clientWidth * scale)
    canvas.height = Math.round(clientHeight * scale)
    if (document.hidden || !count) return
    if (analyser) {
      // Read low to high on a log scale. The recorded song envelope stays in place.
      const hzPerBin = analyser.context.sampleRate / analyser.fftSize
      const high = Math.min(14000, analyser.context.sampleRate / 2)
      bins = Uint16Array.from({ length: count + 1 }, (_, i) =>
        Math.min(spectrum.length - 1, Math.floor((50 * (high / 50) ** (i / count)) / hzPerBin)),
      )
    }
    lavender = ctx.createLinearGradient(0, 0, 0, canvas.height)
    lavender.addColorStop(0.1, light ? '#5543b2' : '#ede9ff')
    lavender.addColorStop(0.95, light ? '#9274dd' : '#9182da')
    cyan = ctx.createLinearGradient(0, 0, 0, canvas.height)
    cyan.addColorStop(0, light ? '#6a3fcb' : '#d0c6ff')
    cyan.addColorStop(0.9, light ? '#2762bc' : '#91e7ff')
    paint(ctx)
    if (analyser && !reduced.matches) frame = requestAnimationFrame(tick)
  }
  const onTime = () => {
    if ((!analyser || reduced.matches) && !document.hidden) paint(ctx)
  }
  // The first resize notification paints the waveform before presentation. Reading
  // clientWidth here would force layout while the shell is still mounting.
  const resize = typeof ResizeObserver === 'function' ? new ResizeObserver(refresh) : null
  if (resize) resize.observe(canvas)
  else refresh()
  window.addEventListener('resize', refresh)
  document.addEventListener('visibilitychange', refresh)
  reduced.addEventListener('change', refresh)
  audio.addEventListener('timeupdate', onTime)
  return () => {
    cancelAnimationFrame(frame)
    resize?.disconnect()
    window.removeEventListener('resize', refresh)
    document.removeEventListener('visibilitychange', refresh)
    reduced.removeEventListener('change', refresh)
    audio.removeEventListener('timeupdate', onTime)
  }
}
