import { resolveScannerHelperSessionToken } from './scannerSessionToken'
import { readScannerResultWithDeadline } from './resultRead'

const defaultScannerHelperBaseUrl = 'http://127.0.0.1:43127'

export function createScannerDetailEvidenceClient(
  options: {
    baseUrl?: string
    initialToken?: string
    fetchImpl?: typeof fetch
    createObjectURL?: (blob: Blob) => string
    revokeObjectURL?: (url: string) => void
    requestTimeoutMs?: number
  } = {},
) {
  const baseUrl = options.baseUrl ?? defaultScannerHelperBaseUrl
  const fetchImpl = options.fetchImpl ?? fetch
  const createObjectURL = options.createObjectURL ?? ((blob: Blob) => URL.createObjectURL(blob))
  const revokeObjectURL = options.revokeObjectURL ?? ((url: string) => URL.revokeObjectURL(url))
  const initialToken = options.initialToken ?? import.meta.env.VITE_SCANNER_HELPER_TOKEN ?? ''
  let token = ''

  async function resolveToken(signal: AbortSignal) {
    if (token) return token
    const next = await resolveScannerHelperSessionToken({
      baseUrl,
      initialToken,
      fetchImpl,
      origin: window.location.origin,
      fallbackErrorCode: 'detail_evidence_token_request_failed',
      signal,
    })
    signal.throwIfAborted()
    token = next
    return token
  }

  return async function requestDetailEvidence(resultHandle: string, itemId: string) {
    const { projection, blob } = await readScannerResultWithDeadline(
      async (signal) => {
        // After a helper restart a cached session may expire. Only retry the
        // failed read, once per item, within the original request deadline.
        let refreshed = false
        async function getDetail(url: string | URL): Promise<Response> {
          const session = await resolveToken(signal)
          signal.throwIfAborted()
          const response = await fetchImpl(url, {
            method: 'GET',
            headers: { 'X-Soda-Scanner-Token': session },
            signal,
          })
          if (response.status !== 401) return response
          if (session === token) token = ''
          if (refreshed) return response
          signal.throwIfAborted()
          refreshed = true
          return getDetail(url)
        }
        const projectionResponse = await getDetail(
          `${baseUrl}/api/result/${encodeURIComponent(resultHandle)}/evidence/${encodeURIComponent(itemId)}`,
        )
        if (!projectionResponse.ok) throw new Error('detail_evidence_projection_unavailable')
        const projection = (await projectionResponse.json()) as {
          availability: 'available'
          detailSrc: string
          visualDetailHash: string
        }
        signal.throwIfAborted()
        const detailUrl = new URL(projection.detailSrc, baseUrl)
        if (
          detailUrl.origin !== new URL(baseUrl).origin ||
          !detailUrl.pathname.startsWith('/api/result/')
        )
          throw new Error('detail_evidence_origin_invalid')
        const imageResponse = await getDetail(detailUrl)
        if (!imageResponse.ok || !imageResponse.headers.get('content-type')?.startsWith('image/'))
          throw new Error('detail_evidence_image_unavailable')
        const blob = await imageResponse.blob()
        signal.throwIfAborted()
        return { projection, blob }
      },
      undefined,
      options.requestTimeoutMs,
    )
    const detailSrc = createObjectURL(blob)
    return {
      availability: projection.availability,
      detailSrc,
      visualDetailHash: projection.visualDetailHash,
      revoke() {
        revokeObjectURL(detailSrc)
      },
    }
  }
}

export const requestScannerDetailEvidence = createScannerDetailEvidenceClient()
