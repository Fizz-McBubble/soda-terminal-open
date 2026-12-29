import { afterEach, expect, it, vi } from 'vitest'
import { followRadio } from './radioWave'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it('uses the first resize delivery for the initial waveform and keeps zoom and cleanup intact', () => {
  let deliver = () => {}
  const disconnect = vi.fn()
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: () => void) {
        deliver = callback
      }
      observe() {}
      disconnect = disconnect
    },
  )
  vi.stubGlobal('devicePixelRatio', 2)
  vi.stubGlobal('matchMedia', () => ({
    matches: true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }))
  const audio = document.createElement('audio')
  const canvas = document.createElement('canvas')
  const width = vi.spyOn(canvas, 'clientWidth', 'get').mockReturnValue(120)
  vi.spyOn(canvas, 'clientHeight', 'get').mockReturnValue(20)
  vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue({ width: 90 } as DOMRect)
  const clearRect = vi.fn()
  const fill = vi.fn()
  vi.spyOn(canvas, 'getContext').mockReturnValue({
    clearRect,
    fill,
    createLinearGradient: () => ({ addColorStop: vi.fn() }),
    roundRect: vi.fn(),
    beginPath: vi.fn(),
  } as unknown as CanvasRenderingContext2D)
  const stop = followRadio(canvas, audio, '0123456789abcdefghijklmnopqrstuvwxyz', null)
  try {
    expect(width).not.toHaveBeenCalled()
    expect(clearRect).not.toHaveBeenCalled()
    deliver()
    expect([canvas.width, canvas.height]).toEqual([180, 30])
    expect(fill).toHaveBeenCalledTimes(20)
    expect(clearRect).toHaveBeenCalledTimes(1)
    audio.dispatchEvent(new Event('timeupdate'))
    expect(clearRect).toHaveBeenCalledTimes(2)
  } finally {
    stop?.()
  }
  expect(disconnect).toHaveBeenCalledOnce()
  audio.dispatchEvent(new Event('timeupdate'))
  window.dispatchEvent(new Event('resize'))
  expect(clearRect).toHaveBeenCalledTimes(2)
})
