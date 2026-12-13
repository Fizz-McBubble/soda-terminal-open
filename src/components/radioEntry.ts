const mutePreference = 'soda-radio-muted-v1'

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

// Only touch the first stream, and never route it through a blocked AudioContext.
// An explicit transport action or unmount cancels every outstanding entry attempt.
export function playRadioOnEntry(audio: HTMLAudioElement, source: string, unavailable: () => void) {
  let stopped = false
  function cancel() {
    stopped = true
    document.removeEventListener('visibilitychange', enter)
    document.removeEventListener('click', activate, true)
    document.removeEventListener('keydown', activate, true)
  }

  function activate(event: MouseEvent | KeyboardEvent) {
    if (!event.isTrusted || document.hidden || event.altKey || event.ctrlKey || event.metaKey)
      return
    if (
      'key' in event &&
      (event.repeat || ['Tab', 'Escape', 'Shift', 'Control', 'Alt', 'Meta'].includes(event.key))
    )
      return
    if (event.target instanceof Element && event.target.closest('.soda-radio')) return
    play(true)
  }

  async function play(activated: boolean) {
    document.removeEventListener('click', activate, true)
    document.removeEventListener('keydown', activate, true)
    try {
      await audio.play()
    } catch (error) {
      if (stopped) return
      if (error instanceof DOMException && error.name === 'NotAllowedError') {
        if (!activated) {
          document.addEventListener('click', activate, true)
          document.addEventListener('keydown', activate, true)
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
    void play(false)
  }

  // An abandoned mount (including Strict Mode replay) must not fetch a second stream.
  queueMicrotask(enter)
  return cancel
}
