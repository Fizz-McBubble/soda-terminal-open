const mutePreference = 'soda-radio-muted-v1'
const volumePreference = 'soda-radio-volume-v1'

/**
 * Community ambient BGM default: 48% slider -> ~0.27 linear gain (~-11.5 dB),
 * clearly audible yet gentle on first visit without startling headphone listeners.
 */
export const DEFAULT_RADIO_VOLUME_LEVEL = 0.48
export const RADIO_ENTRY_FADE_MS = 1600
export const RADIO_ACTION_FADE_MS = 750
export const RADIO_MUTE_FADE_MS = 140

export function clampRadioVolumeLevel(level: number): number {
  if (!Number.isFinite(level)) return DEFAULT_RADIO_VOLUME_LEVEL
  return Math.max(0, Math.min(1, level))
}

/** Perceptual curve (level^1.8) gives fine control in the quiet ambient range while still reaching 1.0 at max. */
export function radioPerceptualGain(level: number): number {
  const clamped = clampRadioVolumeLevel(level)
  if (clamped <= 0) return 0
  return Math.min(1, Number((clamped ** 1.8).toFixed(4)))
}

export function radioVolumeLevel(): number {
  try {
    const raw = localStorage.getItem(volumePreference)
    if (raw === null) return DEFAULT_RADIO_VOLUME_LEVEL
    const parsed = Number.parseFloat(raw)
    return Number.isFinite(parsed) ? clampRadioVolumeLevel(parsed) : DEFAULT_RADIO_VOLUME_LEVEL
  } catch {
    return DEFAULT_RADIO_VOLUME_LEVEL
  }
}

export function rememberRadioVolume(level: number) {
  try {
    localStorage.setItem(volumePreference, clampRadioVolumeLevel(level).toFixed(2))
  } catch {
    // In private browsing the player still holds the choice for this visit.
  }
}

export function radioMuted() {
  try {
    return localStorage.getItem(mutePreference) === '1'
  } catch {
    return false
  }
}

export function rememberRadioMute(muted: boolean) {
  try {
    localStorage.setItem(mutePreference, muted ? '1' : '0')
  } catch {
    // In private browsing the player still holds the choice for this visit.
  }
}

/**
 * Smoothly ramps playback output gain (Web Audio GainNode when attached, or native
 * HTMLAudioElement.volume fallback) so playback fades in gently without clicks or blasts.
 */
export function rampRadioOutputGain({
  audio,
  gainNode,
  context,
  from,
  to,
  durationMs,
}: {
  audio: HTMLAudioElement
  gainNode?: GainNode | null
  context?: AudioContext | null
  from?: number
  to: number
  durationMs: number
}): () => void {
  const target = Math.max(0, Math.min(1, to))
  if (gainNode && context) {
    // Keep native element at unity when GainNode owns attenuation so analyser spectrum stays vibrant.
    audio.volume = 1
    const now = context.currentTime
    const startVal = from !== undefined ? Math.max(0, Math.min(1, from)) : gainNode.gain.value
    try {
      gainNode.gain.cancelScheduledValues(now)
      gainNode.gain.setValueAtTime(startVal, now)
      if (durationMs <= 0 || Math.abs(target - startVal) < 0.0005) {
        gainNode.gain.setValueAtTime(target, now)
      } else {
        gainNode.gain.linearRampToValueAtTime(target, now + durationMs / 1000)
      }
    } catch {
      gainNode.gain.value = target
    }
    return () => {
      try {
        const t = context.currentTime
        gainNode.gain.cancelScheduledValues(t)
        gainNode.gain.setValueAtTime(gainNode.gain.value, t)
      } catch {
        // Context already closed.
      }
    }
  }

  // Native fallback when Web Audio is not attached yet.
  const startVal = from !== undefined ? Math.max(0, Math.min(1, from)) : audio.volume
  if (
    durationMs <= 0 ||
    Math.abs(target - startVal) < 0.0005 ||
    typeof requestAnimationFrame !== 'function'
  ) {
    audio.volume = target
    return () => undefined
  }
  audio.volume = startVal
  let rafId = 0
  let cancelled = false
  const startedAt = typeof performance !== 'undefined' ? performance.now() : Date.now()
  const step = (now: number) => {
    if (cancelled) return
    const elapsed = Math.max(0, now - startedAt)
    const progress = Math.min(1, elapsed / durationMs)
    // Gentle ease-out quad curve feels natural for rising ambient audio.
    const eased = 1 - (1 - progress) * (1 - progress)
    audio.volume = Math.max(0, Math.min(1, startVal + (target - startVal) * eased))
    if (progress < 1) {
      rafId = requestAnimationFrame(step)
    }
  }
  rafId = requestAnimationFrame(step)
  return () => {
    cancelled = true
    if (rafId && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(rafId)
  }
}

// Only touch the first stream, and never route it through a blocked AudioContext.
// An explicit transport action or unmount cancels every outstanding entry attempt.
export function playRadioOnEntry(audio: HTMLAudioElement, source: string, unavailable: () => void) {
  let stopped = false
  let activatedAttempted = false

  function disarmGestureListeners() {
    document.removeEventListener('pointerdown', activate, true)
    document.removeEventListener('click', activate, true)
    document.removeEventListener('keydown', activate, true)
  }

  function armGestureListeners() {
    document.addEventListener('pointerdown', activate, true)
    document.addEventListener('click', activate, true)
    document.addEventListener('keydown', activate, true)
  }

  function cancel() {
    stopped = true
    document.removeEventListener('visibilitychange', enter)
    disarmGestureListeners()
  }

  function activate(event: PointerEvent | MouseEvent | KeyboardEvent) {
    if (stopped || activatedAttempted) return
    if (!event.isTrusted || document.hidden || event.altKey || event.ctrlKey || event.metaKey)
      return
    if (
      'key' in event &&
      (event.repeat || ['Tab', 'Escape', 'Shift', 'Control', 'Alt', 'Meta'].includes(event.key))
    )
      return
    if (event.target instanceof Element && event.target.closest('.soda-radio')) return
    activatedAttempted = true
    disarmGestureListeners()
    void play(true)
  }

  async function play(activated: boolean) {
    if (activated) disarmGestureListeners()
    try {
      await audio.play()
      disarmGestureListeners()
    } catch (error) {
      if (stopped) return
      if (error instanceof DOMException && error.name === 'NotAllowedError') {
        if (!activated) {
          activatedAttempted = false
          armGestureListeners()
        }
        return
      }
      if (!(error instanceof DOMException && error.name === 'AbortError')) unavailable()
    }
  }

  function enter() {
    if (stopped || !audio.canPlayType('audio/mpeg')) return
    if (document.hidden) {
      document.addEventListener('visibilitychange', enter)
      return
    }
    document.removeEventListener('visibilitychange', enter)
    audio.src = source
    // Arm gesture listeners immediately so an early click/tap while initial play() is pending
    // on a brand-new machine is never missed.
    armGestureListeners()
    void play(false)
  }

  // An abandoned mount (including Strict Mode replay) must not fetch a second stream.
  queueMicrotask(enter)
  return cancel
}
