import { throwIfAborted, waitForAbortable } from './visualAssetCacheRuntimeSupport'

// A browser profile shares the verified cache. Wait before checking it so a
// second tab can reuse the first fill. On-demand thumbnails never take this lock.
export async function withCatalogLock(signal: AbortSignal, fill: () => Promise<void>) {
  let acquired = false
  try {
    const locks = typeof navigator === 'undefined' ? undefined : navigator.locks
    if (locks) {
      return await locks.request('soda-terminal:catalog-fill', { signal }, async () => {
        acquired = true
        throwIfAborted(signal)
        await fill()
      })
    }
  } catch (error) {
    // Some browsers expose Web Locks but disallow them in this context.
    if (
      acquired ||
      signal.aborted ||
      !(error instanceof DOMException) ||
      !['SecurityError', 'NotAllowedError'].includes(error.name)
    )
      throw error
  }
  throwIfAborted(signal)
  return fill()
}

type State = { until: number; probe?: Promise<void> }
const cooldowns = new WeakMap<typeof fetch, State>()

// Coordinate pack, foreground and batched requests. After a 429 let one
// request test the route before the other callers resume.
export async function catalogRequest(
  fetcher: typeof fetch,
  signal: AbortSignal | undefined,
  send: () => Promise<Response>,
  attempt = 1,
) {
  let state = cooldowns.get(fetcher)
  if (!state) {
    state = { until: 0 }
    cooldowns.set(fetcher, state)
  }
  let release: (() => void) | undefined
  while (state.until) {
    if (signal) throwIfAborted(signal)
    const remaining = state.until - Date.now()
    if (remaining > 0) {
      let timer: ReturnType<typeof setTimeout>
      const delay = new Promise<void>((resolve) => {
        timer = setTimeout(resolve, remaining)
      })
      try {
        await (signal ? waitForAbortable(delay, signal) : delay)
      } finally {
        clearTimeout(timer!)
      }
    } else if (state.probe) {
      await (signal ? waitForAbortable(state.probe, signal) : state.probe)
    } else {
      state.probe = new Promise<void>((resolve) => {
        release = resolve
      })
      break
    }
  }
  try {
    if (signal) throwIfAborted(signal)
    const response = await send()
    if (response.status === 429) {
      const seconds = Number(response.headers.get('retry-after'))
      const delay =
        Number.isFinite(seconds) && seconds > 0
          ? Math.min(2_147_483_647, seconds * 1000)
          : 500 * attempt
      state.until = Math.max(state.until, Date.now() + delay)
    } else if (release && state.until <= Date.now()) {
      state.until = 0
    }
    return response
  } finally {
    if (release) {
      state.probe = undefined
      release()
    }
  }
}
