// Each tab keeps the identity compiled into its own entry, including while a
// newer worker controls it. Shared modules must not embed a per-build literal.
let pageRelease: string | undefined

export const releaseScript = (id: string) => '/service-worker.js?release=' + encodeURIComponent(id)

export function registerReleaseWorker(
  service: Pick<ServiceWorkerContainer, 'register'>,
  id: string,
) {
  return service.register(releaseScript(id), { scope: '/', updateViaCache: 'none' })
}

export function bindPageRelease(id: string | undefined) {
  if (pageRelease !== undefined && pageRelease !== id) throw new Error('page_release_changed')
  pageRelease = id
}

export function browserRelease(): string | undefined {
  if (import.meta.env.PROD && import.meta.env.VITE_SODA_COMMUNITY_BUILD === 'true')
    return pageRelease
  return import.meta.env.VITE_SODA_RELEASE_ID
}
