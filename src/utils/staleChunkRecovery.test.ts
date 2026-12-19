import { describe, expect, it, vi } from 'vitest'
import {
  attemptStaleChunkReload,
  installStaleChunkRecovery,
  isStaleChunkError,
} from './staleChunkRecovery'

describe('staleChunkRecovery', () => {
  it('detects dynamic import and preload chunk mismatch errors', () => {
    expect(
      isStaleChunkError(
        new TypeError('Failed to fetch dynamically imported module: /assets/TeamPlan-old.js'),
      ),
    ).toBe(true)
    expect(isStaleChunkError(new Error('Importing a module script failed.'))).toBe(true)
    expect(isStaleChunkError(new Error('Unable to preload CSS for /assets/style.css'))).toBe(true)
    expect(isStaleChunkError(new Error('Normal application error'))).toBe(false)
    expect(isStaleChunkError(null)).toBe(false)
  })

  it('leaves a mounted app alone and never loops without writable storage', () => {
    const reload = vi.fn()
    expect(attemptStaleChunkReload({ storage: null, reload })).toBe(false)
    expect(
      attemptStaleChunkReload({ storage: { getItem: () => null, setItem: vi.fn() }, reload }),
    ).toBe(false)
    expect(reload).not.toHaveBeenCalled()
    installStaleChunkRecovery()
    const event = Object.assign(new Event('vite:preloadError', { cancelable: true }), {
      payload: new Error('Unable to preload CSS'),
    })
    window.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(false)
  })

  it('reloads at most once within the 30-second cooldown window', () => {
    const map = new Map<string, string>()
    const storage = {
      getItem: (key: string) => map.get(key) ?? null,
      setItem: (key: string, value: string) => {
        map.set(key, value)
      },
    }
    const reload = vi.fn()
    expect(attemptStaleChunkReload({ now: 100_000, storage, reload })).toBe(true)
    expect(reload).toHaveBeenCalledTimes(1)
    expect(attemptStaleChunkReload({ now: 110_000, storage, reload })).toBe(false)
    expect(reload).toHaveBeenCalledTimes(1)
    expect(attemptStaleChunkReload({ now: 135_000, storage, reload })).toBe(true)
    expect(reload).toHaveBeenCalledTimes(2)
  })
})
