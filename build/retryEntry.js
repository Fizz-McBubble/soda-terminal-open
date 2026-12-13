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
    document.head.append(retry)
  },
  { once: true },
)
