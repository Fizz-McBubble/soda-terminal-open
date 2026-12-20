// An entry failure can arrive before a slow stylesheet or image finishes.
// If this companion loads later, window.load still covers the missed event.
;(() => {
  let attempted = false
  let waitingOnline = false
  function onError(event) {
    if (event.target instanceof HTMLScriptElement) recover(event.target)
  }
  function recover(failed) {
    if (attempted || waitingOnline) return
    const hint = document.querySelector('#root > .soda-startup-hint[data-await-entry]')
    const entry = document.querySelector('script[type="module"][src^="/assets/index-"]')
    if (!hint || !entry || (failed && failed !== entry)) return
    const url = new URL(entry.src)
    if (url.origin !== location.origin || url.search || url.hash) return
    window.removeEventListener('error', onError, true)
    if (navigator.onLine === false) {
      waitingOnline = true
      window.addEventListener(
        'online',
        () => {
          waitingOnline = false
          recover(entry)
        },
        { once: true },
      )
      return
    }
    attempted = true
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
  }
  window.addEventListener('error', onError, true)
  window.addEventListener(
    'load',
    () => {
      window.removeEventListener('error', onError, true)
      recover()
    },
    { once: true },
  )
})()
