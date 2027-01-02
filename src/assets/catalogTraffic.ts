import { throwIfAborted, waitForAbortable } from './visualAssetCacheRuntimeSupport'

// A browser profile shares the verified cache. Wait before checking it so a
// second tab can reuse the first fill. On-demand thumbnails never take this lock.
export async function withCatalogLock(
  signal: AbortSignal,
  fill: () => Promise<void>,
  name = 'soda-terminal:catalog-fill',
) {
  let acquired = false
  try {
    const locks = typeof navigator === 'undefined' ? undefined : navigator.locks
    if (locks) {
      return await locks.request(name, { signal }, async () => {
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

export async function waitForCatalogRetry(remaining: number, signal?: AbortSignal) {
  let timer: ReturnType<typeof setTimeout>
  const delay = new Promise<void>((resolve) => {
    timer = setTimeout(resolve, remaining)
  })
  try {
    await (signal ? waitForAbortable(delay, signal) : delay)
  } finally {
    clearTimeout(timer!)
  }
}

type State = { until: number; probe?: Promise<void> }
const cooldowns = new WeakMap<typeof fetch, Map<string, State>>()

// Coordinate pack, foreground and batched requests. After a 429 or 503 let one
// request test the route before the other callers resume.
export async function catalogRequest(
  fetcher: typeof fetch,
  signal: AbortSignal | undefined,
  send: () => Promise<Response>,
  attempt = 1,
  origin = '',
) {
  let states = cooldowns.get(fetcher)
  if (!states) {
    states = new Map()
    cooldowns.set(fetcher, states)
  }
  const stateFor = (key: string) => {
    const state = states.get(key) ?? { until: 0 }
    states.set(key, state)
    return state
  }
  // Site limits apply to every request. A vendor throttle only affects
  // that origin and must not hold the shared probe while it waits.
  const site = () => throughCooldown(stateFor(''), signal, send, attempt, false)
  return origin ? throughCooldown(stateFor(origin), signal, site, attempt, true) : site()
}

async function throughCooldown(
  state: State,
  signal: AbortSignal | undefined,
  send: () => Promise<Response>,
  attempt: number,
  upstream: boolean,
) {
  let release: (() => void) | undefined
  while (state.until) {
    if (signal) throwIfAborted(signal)
    const remaining = state.until - Date.now()
    if (remaining > 0) {
      await waitForCatalogRetry(remaining, signal)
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
    if (
      (response.status === 429 || response.status === 503) &&
      (response.headers.get('x-soda-limit') === 'upstream') === upstream
    ) {
      const raw = response.headers.get('retry-after') ?? ''
      const seconds = /^\d+(?:\.\d+)?$/u.test(raw.trim())
        ? Number(raw)
        : (Date.parse(raw) - Date.now()) / 1000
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
