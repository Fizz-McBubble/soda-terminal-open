/**
 * Clears only Service Worker registrations and Cache Storage entries, then reloads.
 * Explicitly never touches IndexedDB or localStorage so player accounts, Drive Discs,
 * and saved plans remain intact.
 */
export async function refreshOfflineAppShell(reload: () => void = () => window.location.reload()) {
  if (
    'serviceWorker' in navigator &&
    typeof navigator.serviceWorker.getRegistrations === 'function'
  ) {
    const registrations = await navigator.serviceWorker.getRegistrations()
    await Promise.all(registrations.map((registration) => registration.unregister()))
  }
  if ('caches' in window && typeof window.caches.keys === 'function') {
    const cacheKeys = await window.caches.keys()
    await Promise.all(cacheKeys.map((key) => window.caches.delete(key)))
  }
  reload()
}
