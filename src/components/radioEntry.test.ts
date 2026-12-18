import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  DEFAULT_RADIO_VOLUME_LEVEL,
  RADIO_ENTRY_FADE_MS,
  radioPerceptualGain,
  radioVolumeLevel,
  rampRadioOutputGain,
  rememberRadioVolume,
} from './radioEntry'

describe('radioEntry gentle volume & fade-in', () => {
  afterEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
  })

  it('defaults to a gentle ambient background level and maps perceptually', () => {
    expect(radioVolumeLevel()).toBe(DEFAULT_RADIO_VOLUME_LEVEL)
    expect(DEFAULT_RADIO_VOLUME_LEVEL).toBeGreaterThanOrEqual(0.4)
    expect(DEFAULT_RADIO_VOLUME_LEVEL).toBeLessThanOrEqual(0.55)
    expect(radioPerceptualGain(DEFAULT_RADIO_VOLUME_LEVEL)).toBeGreaterThan(0.2)
    expect(radioPerceptualGain(DEFAULT_RADIO_VOLUME_LEVEL)).toBeLessThan(0.35)
    expect(radioPerceptualGain(0)).toBe(0)
    expect(radioPerceptualGain(1)).toBe(1)

    rememberRadioVolume(0.6)
    expect(radioVolumeLevel()).toBe(0.6)
    rememberRadioVolume(2.5)
    expect(radioVolumeLevel()).toBe(1)
  })

  it('ramps Web Audio GainNode smoothly while keeping native audio element at unity for analyser', () => {
    const audio = { volume: 0 } as HTMLAudioElement
    const cancelScheduledValues = vi.fn()
    const setValueAtTime = vi.fn()
    const linearRampToValueAtTime = vi.fn()
    const gainNode = {
      gain: {
        value: 0,
        cancelScheduledValues,
        setValueAtTime,
        linearRampToValueAtTime,
      },
    } as unknown as GainNode
    const context = { currentTime: 10 } as AudioContext

    const cancel = rampRadioOutputGain({
      audio,
      gainNode,
      context,
      from: 0,
      to: radioPerceptualGain(DEFAULT_RADIO_VOLUME_LEVEL),
      durationMs: RADIO_ENTRY_FADE_MS,
    })

    expect(audio.volume).toBe(1)
    expect(cancelScheduledValues).toHaveBeenCalledWith(10)
    expect(setValueAtTime).toHaveBeenCalledWith(0, 10)
    expect(linearRampToValueAtTime).toHaveBeenCalledWith(
      radioPerceptualGain(DEFAULT_RADIO_VOLUME_LEVEL),
      10 + RADIO_ENTRY_FADE_MS / 1000,
    )
    cancel()
  })

  it('applies immediate native fallback volume when durationMs is 0', () => {
    const audio = { volume: 1 } as HTMLAudioElement
    rampRadioOutputGain({ audio, to: 0.15, durationMs: 0 })
    expect(audio.volume).toBe(0.15)
  })
})
