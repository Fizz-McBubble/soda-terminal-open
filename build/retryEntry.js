// An async companion can finish before or after a failed module. The load
// event also waits for the module graph, unlike a wall-clock watchdog.
window.addEventListener(
  'load',
  () => {
    const hint = document.querySelector('#root > .soda-startup-hint[data-await-entry]')
    const entry = document.querySelector('script[type="module"][src^="/assets/index-"]')
    if (!hint || !entry || navigator.onLine === false) return
    const url = new URL(entry.src)
    if (url.origin !== location.origin || url.search || url.hash) return
    // Bypass the document's cached module rejection. Keep the same release,
    // URL fragment and document. Never remount a started account or retry twice.
    url.search = 'retry=1'
    // Cloning a failed script also clones its "already started" flag.
    const retry = document.createElement('script')
    retry.type = 'module'
    retry.crossOrigin = entry.crossOrigin
    retry.integrity = entry.integrity
    retry.src = url.href
    retry.addEventListener(
      'error',
      () => {
        // The old document may reference an entry removed by a cutover. Retry the
        // document once, sharing the same cooldown as the module graph recovery.
        if (
          !hint.isConnected ||
          !hint.hasAttribute('data-await-entry') ||
          navigator.onLine === false
        )
          return
        try {
          const key = 'soda-chunk-reload-v1'
          const now = Date.now()
          if (Math.abs(now - Number(sessionStorage.getItem(key))) < 30000) return
          sessionStorage.setItem(key, String(now))
          if (sessionStorage.getItem(key) === String(now)) location.reload()
        } catch {
          // Keep the manual link when session storage is disabled.
        }
      },
      { once: true },
    )
    document.head.append(retry)
  },
  { once: true },
)
