import { withScannerRequestDeadline } from './requestDeadline'
import { loopbackAccessBlocked } from './loopbackAccess'
import type { ScannerRuntimeSubscription } from './runtimeOptions'
import type { runtimeTransport } from './runtimeTransport'

export function detachScannerStream(subscription: ScannerRuntimeSubscription) {
  subscription.interrupted = false
  subscription.events?.close()
  subscription.events = null
  subscription.abort?.abort()
  // Detach the handle so queued reconnects cannot renew a previous session.
  subscription.abort = null
}

export function connectScannerStream({
  subscription,
  transport,
  url,
  token,
  idleTimeoutMs,
  onData,
  onError,
}: {
  subscription: ScannerRuntimeSubscription
  transport: ReturnType<typeof runtimeTransport>
  url: string
  token: string
  idleTimeoutMs: number
  onData: (data: string) => void
  onError: (error: unknown, streamOpened: boolean) => void
}) {
  if (subscription.disposed) return
  detachScannerStream(subscription)
  // A refused follow-up stream must not replace an existing retry receipt.
  if (loopbackAccessBlocked()) return
  // Only tests inject EventSource. Production uses authenticated fetch.
  if (transport.EventSourceImpl) {
    let streamOpened = false
    const events = new transport.EventSourceImpl(url, {
      headers: { 'X-Soda-Scanner-Token': token },
    } as EventSourceInit)
    subscription.events = events
    events.onopen = () => {
      streamOpened = true
    }
    events.onmessage = (event) => {
      streamOpened = true
      if (!subscription.disposed && subscription.events === events) onData(event.data)
    }
    events.onerror = () => {
      if (!subscription.disposed && subscription.events === events)
        onError(new Error('helper_events_disconnected'), streamOpened)
    }
    return
  }
  // The browser rejects native fetch when the transport object becomes its receiver.
  const { fetchImpl } = transport
  const controller = new AbortController()
  subscription.abort = controller
  const current = () =>
    !subscription.disposed && subscription.abort === controller && !controller.signal.aborted
  void readAuthenticatedScannerEventStream({
    url,
    token,
    signal: controller.signal,
    idleTimeoutMs,
    request: (path, init) =>
      transport.withHelperDeadline(() => fetchImpl(path, init), controller.signal),
    onConnect: () => {
      if (current()) subscription.reconnectAttempts = 0
    },
    onData: (data) => {
      if (current()) onData(data)
    },
    onError: (error, streamOpened) => {
      if (!current()) return
      controller.abort()
      onError(error, streamOpened)
    },
  })
}

export async function readAuthenticatedScannerEventStream({
  url,
  token,
  signal,
  idleTimeoutMs,
  request,
  onConnect,
  onData,
  onError,
}: {
  url: string
  token: string
  signal: AbortSignal
  idleTimeoutMs: number
  request: (url: string, init: RequestInit) => Promise<Response>
  onConnect: () => void
  onData: (data: string) => void
  onError: (error: unknown, streamOpened: boolean) => void
}) {
  let reader: ReadableStreamDefaultReader<Uint8Array> | undefined
  try {
    const response = await request(url, {
      headers: { 'X-Soda-Scanner-Token': token },
      signal,
      cache: 'no-store',
    })
    if (!response.ok || !response.body) throw new Error(`helper_events_failed_${response.status}`)
    reader = response.body.getReader()
    onConnect()
    const decoder = new TextDecoder()
    let pending = ''
    while (!signal.aborted) {
      const { done, value } = await withScannerRequestDeadline(
        () => reader!.read(),
        signal,
        idleTimeoutMs,
        () => new Error('helper_events_timeout'),
      )
      if (done) break
      pending += decoder.decode(value, { stream: true })
      let separator = /\r?\n\r?\n/.exec(pending)
      while (separator) {
        const frame = pending.slice(0, separator.index).replaceAll('\r', '')
        pending = pending.slice(separator.index + separator[0].length)
        const data = frame
          .split('\n')
          .filter((line) => line.startsWith('data:'))
          .map((line) => line.slice(5).trimStart())
          .join('\n')
        if (data) onData(data)
        separator = /\r?\n\r?\n/.exec(pending)
      }
    }
    if (!signal.aborted) throw new Error('helper_events_disconnected')
  } catch (error) {
    onError(error, reader !== undefined)
  } finally {
    if (reader) void reader.cancel().catch(() => {})
  }
}
