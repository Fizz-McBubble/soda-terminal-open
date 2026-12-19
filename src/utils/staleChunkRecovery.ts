const STALE_CHUNK_RELOAD_KEY = 'soda-chunk-reload-v1'
const RELOAD_COOLDOWN_MS = 30_000

const STALE_CHUNK_PATTERNS = [
  /failed to fetch dynamically imported module/iu,
  /importing a module script failed/iu,
  /error loading dynamically imported module/iu,
  /unable to preload css/iu,
  /expected a javascript module script/iu,
  /loading css chunk/iu,
]

let listenerInstalled = false

export function isStaleChunkError(error: unknown): boolean {
  const message =
    typeof error === 'string'
      ? error
      : error instanceof Error
        ? error.message
        : typeof error === 'object' && error !== null && 'message' in error
          ? String((error as { message?: unknown }).message ?? '')
          : ''
  return message.length > 0 && STALE_CHUNK_PATTERNS.some((pattern) => pattern.test(message))
}

export function attemptStaleChunkReload(
  options: {
    now?: number
    storage?: Pick<Storage, 'getItem' | 'setItem'> | null
    reload?: () => void
  } = {},
): boolean {
  if (typeof window === 'undefined' && !options.reload) return false
  // A mounted app may be editing a plan, importing, or downloading an installer.
  // Let its local error boundary offer an explicit reload, and ignore prefetch failures here.
  if (
    !options.reload &&
    (navigator.onLine === false || !document.querySelector('#root > .soda-startup-hint'))
  )
    return false
  const now = options.now ?? Date.now()
  let storage: Pick<Storage, 'getItem' | 'setItem'> | null
  if (options.storage !== undefined) {
    storage = options.storage
  } else {
    try {
      storage = window.sessionStorage
    } catch {
      storage = null
    }
  }
  if (!storage) return false
  try {
    const previous = Number(storage.getItem(STALE_CHUNK_RELOAD_KEY) ?? '')
    if (
      Number.isFinite(previous) &&
      previous > 0 &&
      Math.abs(now - previous) < RELOAD_COOLDOWN_MS
    ) {
      return false
    }
    storage.setItem(STALE_CHUNK_RELOAD_KEY, String(now))
    if (storage.getItem(STALE_CHUNK_RELOAD_KEY) !== String(now)) return false
  } catch {
    // Storage unavailable (private mode); avoid unguarded reload loops.
    return false
  }
  if (options.reload) options.reload()
  else window.location.reload()
  return true
}

export function installStaleChunkRecovery(): void {
  if (listenerInstalled || typeof window === 'undefined') return
  listenerInstalled = true
  window.addEventListener('vite:preloadError', (event) => {
    // Cancelling without navigation makes Vite resolve the failed import to undefined.
    const payload = (event as Event & { payload?: unknown }).payload
    if (isStaleChunkError(payload) && attemptStaleChunkReload()) event.preventDefault()
  })
}
