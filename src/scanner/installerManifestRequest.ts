import { InstallerDownloadError, retryPause, waitForAbortable } from './installerDownloadSupport'

// The transfer owns the 60 s budget. Reserve time for a single fresh connection
// when the small release document stalls. Never retry parsing or identity checks.
export async function readInstallerManifestText(
  url: string,
  signal: AbortSignal,
  unavailable: string,
  maxBytes?: number,
): Promise<string> {
  for (let attempt = 0; ; attempt++) {
    signal.throwIfAborted()
    const deadline = new AbortController()
    const active = attempt ? signal : AbortSignal.any([signal, deadline.signal])
    const timer = attempt ? undefined : setTimeout(() => deadline.abort(), 15_000)
    try {
      const pending = fetch(url, {
        credentials: 'omit',
        priority: 'high',
        cache: 'no-store',
        mode: 'same-origin',
        redirect: 'error',
        signal: active,
      })
      void pending.then(
        (response) => {
          if (active.aborted) void response.body?.cancel().catch(() => {})
        },
        () => {},
      )
      const response = await waitForAbortable(pending, active)
      active.throwIfAborted()
      const length = response.headers.get('content-length')
      if (
        response.redirected ||
        (maxBytes !== undefined &&
          length !== null &&
          (!/^\d+$/u.test(length) || Number(length) > maxBytes))
      ) {
        void response.body?.cancel().catch(() => {})
        throw new Error(unavailable)
      }
      if (response.ok) {
        const text = await waitForAbortable(response.text(), active)
        active.throwIfAborted()
        return text
      }
      void response.body?.cancel().catch(() => {})
      if (
        attempt ||
        response.headers.has('retry-after') ||
        ![408, 502, 503, 504].includes(response.status)
      ) {
        const status = response.status
        throw new InstallerDownloadError(new Error(unavailable), {
          code:
            status === 429 ? 'installer_download_rate_limited' : 'installer_download_unavailable',
          phase: 'manifest',
          bytesReceived: 0,
          attemptCount: attempt + 1,
          waitReason: status === 429 ? 'rate_limit' : status === 503 ? 'server_busy' : 'none',
          httpStatus: status,
        })
      }
    } catch (error) {
      signal.throwIfAborted()
      if (!deadline.signal.aborted && !(error instanceof TypeError)) throw error
      if (attempt)
        throw new InstallerDownloadError(error, {
          code: 'installer_download_request_failed',
          phase: 'manifest',
          bytesReceived: 0,
          attemptCount: attempt + 1,
          waitReason: 'network',
        })
    } finally {
      clearTimeout(timer)
    }
    await retryPause(350, signal)
  }
}
