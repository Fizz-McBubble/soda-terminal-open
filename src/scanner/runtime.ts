import { runtimeTransport } from './runtimeTransport'
import {
  checkLoopbackAccess,
  LoopbackAccessDenied,
  loopbackAccessBlocked,
  observeLoopbackAccess,
} from './loopbackAccess'
import { connectScannerStream, detachScannerStream } from './runtimeAuthenticatedEventStream'
import { readScannerResultWithDeadline } from './resultRead'
import type { ScannerAssistantCommands } from './runtimeCommands'
import { isAuthenticationFailure, isCompatibilityFailure } from './runtimeConnectionErrors'
import { presentRuntimeConnectionFailure } from './runtimeFailureSnapshot'
import {
  presentConnectedScannerSnapshot,
  requireCurrentScannerHelper,
  probeScannerHelper,
} from './runtimeHelperVersion'
import { createResultEvidenceReader } from './runtimeResultEvidenceReader'
import { connectingSnapshot } from './runtimeSnapshots'
import { resolveScannerHelperSessionToken } from './scannerSessionToken'
import type { ScannerAssistantRuntimeOptions, ScannerRuntimeSubscription } from './runtimeOptions'
import type { ScannerAssistantSnapshot } from './runtimeSnapshotTypes'
export type { ScannerAssistantCommands } from './runtimeCommands'
export type { ScannerAssistantSnapshot, ScannerAssistantState } from './runtimeSnapshotTypes'

export function createScannerAssistantRuntime(options: ScannerAssistantRuntimeOptions = {}) {
  const baseUrl = options.baseUrl ?? 'http://127.0.0.1:43127'
  let token = options.token ?? import.meta.env.VITE_SCANNER_HELPER_TOKEN ?? ''
  let tokenResolved = false
  let nativeIdentityVerified = false
  let nativeHelperVersion: string | null = null
  let nativeInstallerVersion: string | null = null
  let nativeCapabilities: string[] = []
  let connectionStep: 'identity' | 'pairing' | 'command' | 'events' = 'identity'
  let connectionAttemptId = crypto.randomUUID()
  let lastSnapshot: ScannerAssistantSnapshot | undefined
  let receivedHandle: string | undefined
  let startingScan = false
  let eventRevision = 0
  function failureSnapshot(error: unknown, step = connectionStep) {
    return presentRuntimeConnectionFailure(error, {
      step,
      connectionAttemptId,
      lastSnapshot,
      nativeHelperVersion,
      nativeInstallerVersion,
    })
  }
  const transport = runtimeTransport(options)
  const { fetchImpl, createObjectURL } = transport
  let activeSubscription: ScannerRuntimeSubscription | null = null

  function publishSnapshot(value: unknown) {
    const next = value as ScannerAssistantSnapshot | undefined
    if (
      next?.state &&
      next.readiness &&
      next.config &&
      activeSubscription &&
      !activeSubscription.disposed
    )
      activeSubscription.listener(presentConnectedSnapshot(next))
  }

  function presentConnectedSnapshot(next: ScannerAssistantSnapshot) {
    if (
      next.state !== 'completed' ||
      next.summary?.resultFileHandle !== receivedHandle ||
      next.diagnostics?.reportId !== lastSnapshot?.diagnostics?.reportId
    )
      receivedHandle = undefined
    lastSnapshot = presentConnectedScannerSnapshot(
      next,
      nativeHelperVersion,
      nativeInstallerVersion,
      nativeCapabilities,
    )
    return lastSnapshot
  }

  function disconnect(snapshot = connectingSnapshot) {
    token = ''
    tokenResolved = false
    nativeIdentityVerified = false
    nativeHelperVersion = null
    nativeInstallerVersion = null
    nativeCapabilities = []
    receivedHandle = undefined
    lastSnapshot = undefined
    if (activeSubscription) {
      detachScannerStream(activeSubscription)
      activeSubscription.listener(snapshot)
    }
  }

  function connectEvents(subscription: ScannerRuntimeSubscription, issued: string) {
    connectScannerStream({
      subscription,
      transport,
      url: baseUrl + '/api/events',
      token: issued,
      idleTimeoutMs: options.streamIdleTimeoutMs ?? 45000,
      onData: (data) => {
        const next = JSON.parse(data) as ScannerAssistantSnapshot
        eventRevision += 1
        subscription.listener(presentConnectedSnapshot(next))
      },
      onError: (error, streamOpened) => {
        if (subscription !== activeSubscription) return
        const controller = subscription.abort
        if (
          streamOpened &&
          (error instanceof TypeError ||
            (error instanceof Error && error.message === 'helper_events_disconnected')) &&
          lastSnapshot?.readiness.helperConnected &&
          !startingScan &&
          !lastSnapshot.error
        ) {
          // A closed stream proves disconnection, not that a particular helper exited.
          if (lastSnapshot.state === 'completed' && receivedHandle)
            return disconnect({
              ...connectingSnapshot,
              state: 'completed',
              summary: lastSnapshot.summary,
              diagnostics: lastSnapshot.diagnostics,
            })
          if (lastSnapshot.state === 'ready' && nativeCapabilities.includes('idle_exit'))
            return disconnect({
              ...connectingSnapshot,
              ...(nativeInstallerVersion && { lastInstallerVersion: nativeInstallerVersion }),
              ...(lastSnapshot.stopReason === 'escape' && { stopReason: 'escape' as const }),
            })
        }
        subscription.interrupted = true
        if (!document.hidden) {
          subscription.listener(failureSnapshot(error, 'events'))
          if (controller && subscription.reconnectAttempts++ < transport.maxReconnectAttempts) {
            window.setTimeout(() => {
              if (subscription.disposed || subscription.abort !== controller) return
              if (error instanceof Error && error.message === 'helper_events_failed_401') {
                token = ''
                tokenResolved = false
              }
              void transport
                .withHelperDeadline((signal) => ensureSessionToken(signal))
                .then((next) => {
                  if (subscription.disposed || subscription.abort !== controller) return
                  connectEvents(subscription, next)
                })
                .catch((failure) => {
                  if (!subscription.disposed && subscription.abort === controller)
                    subscription.listener(failureSnapshot(failure))
                })
            }, transport.reconnectDelayMs)
          }
        }
      },
    })
  }

  function reconnectActiveSubscription() {
    if (activeSubscription && token) connectEvents(activeSubscription, token)
  }

  async function verifyNativeHelper(signal?: AbortSignal, opening = false) {
    connectionStep = 'identity'
    checkLoopbackAccess()
    const helper = await probeScannerHelper(baseUrl, fetchImpl, signal, opening)
    nativeHelperVersion = helper.version
    nativeInstallerVersion = helper.installer
    nativeCapabilities = helper.capabilities
    nativeIdentityVerified = true
  }

  async function ensureSessionToken(signal?: AbortSignal) {
    signal?.throwIfAborted()
    if (!nativeIdentityVerified) await verifyNativeHelper(signal)
    checkLoopbackAccess()
    if (tokenResolved && token) return token
    connectionStep = 'pairing'
    const issued = await resolveScannerHelperSessionToken({
      baseUrl,
      initialToken: token,
      fetchImpl,
      origin: window.location.origin,
      fallbackErrorCode: 'helper_token_request_failed',
      signal,
    })
    signal?.throwIfAborted()
    // Site settings can change while the pairing response is in flight.
    checkLoopbackAccess()
    token = issued
    tokenResolved = true
    return token
  }

  async function command(
    path: string,
    method = 'POST',
    signal?: AbortSignal,
    jsonBody?: Record<string, unknown>,
  ) {
    return transport
      .withHelperDeadline(
        (requestSignal) => executeCommand(path, method, requestSignal, jsonBody),
        signal,
      )
      .catch((error) => {
        if (path !== '/api/retry' && !signal?.aborted)
          activeSubscription?.listener(failureSnapshot(error))
        throw error
      })
  }

  async function executeCommand(
    path: string,
    method: string,
    signal: AbortSignal,
    jsonBody?: Record<string, unknown>,
  ) {
    await verifyNativeHelper(signal, path === '/api/retry')
    signal?.throwIfAborted()
    if (path === '/api/start') requireCurrentScannerHelper(nativeHelperVersion)
    if (
      jsonBody?.scanMode === 'incremental_prefix' &&
      !nativeCapabilities.includes('incremental_prefix')
    ) {
      throw new Error('当前扫描助手只支持完整扫描。请切回完整扫描，或更新扫描助手。')
    }
    await ensureSessionToken(signal)
    signal?.throwIfAborted()
    const request = () => {
      checkLoopbackAccess()
      connectionStep = 'command'
      if (path === '/api/start') requireCurrentScannerHelper(nativeHelperVersion)
      const headers: Record<string, string> = { 'X-Soda-Scanner-Token': token }
      let body: string | undefined
      if (jsonBody) {
        headers['Content-Type'] = 'application/json'
        body = JSON.stringify(jsonBody)
      }
      return fetchImpl(`${baseUrl}${path}`, {
        method,
        headers,
        ...(body !== undefined ? { body } : {}),
        ...(signal ? { signal } : {}),
      })
    }
    let response = await request()
    signal?.throwIfAborted()
    if (response.status === 401) {
      // Restarted native helpers issue a new session. A rejected request has not
      // entered the authenticated command handler, so retry it once after renewal.
      token = ''
      tokenResolved = false
      nativeIdentityVerified = false
      await ensureSessionToken(signal)
      signal?.throwIfAborted()
      response = await request()
      signal?.throwIfAborted()
      if (response.ok) reconnectActiveSubscription()
    }
    if (!response.ok) throw new Error(`helper_request_failed_${response.status}`)
    const body = await response.json()
    signal.throwIfAborted()
    return body
  }

  async function readResult(path: string, method: string, signal?: AbortSignal) {
    return readScannerResultWithDeadline(
      (readSignal) => command(path, method, readSignal),
      signal,
      options.resultRequestTimeoutMs,
    )
  }

  async function readAuthenticatedImage(path: string) {
    await transport.withHelperDeadline((signal) => ensureSessionToken(signal))
    const imageUrl = new URL(path, baseUrl)
    if (
      imageUrl.origin !== new URL(baseUrl).origin ||
      !imageUrl.pathname.startsWith('/api/result/')
    )
      throw new Error('helper_evidence_origin_invalid')
    const blob = await transport.withHelperDeadline(async (signal) => {
      const response = await fetchImpl(imageUrl.toString(), {
        headers: { 'X-Soda-Scanner-Token': token },
        signal,
      })
      const contentType = response.headers.get('content-type')?.toLowerCase() ?? ''
      if (!response.ok) throw new Error(`helper_evidence_request_failed_${response.status}`)
      if (!contentType.startsWith('image/')) throw new Error('helper_evidence_content_type_invalid')
      const image = await response.blob()
      signal.throwIfAborted()
      return image
    })
    return createObjectURL(blob)
  }

  function stopConnectionRetry(error: unknown) {
    return (
      error instanceof LoopbackAccessDenied ||
      isAuthenticationFailure(error) ||
      isCompatibilityFailure(error)
    )
  }

  async function retryUntilConnected() {
    connectionStep = 'identity'
    connectionAttemptId = crypto.randomUUID()
    const attemptId = connectionAttemptId
    return transport
      .withHelperDeadline(async (signal) => {
        let lastError: unknown
        for (let attempt = 0; attempt < transport.maxReconnectAttempts; attempt += 1) {
          signal.throwIfAborted()
          if (connectionAttemptId !== attemptId) return
          try {
            const beforeEvents = eventRevision
            const snapshot = await command('/api/retry', 'POST', signal)
            signal.throwIfAborted()
            if (connectionAttemptId !== attemptId) return
            if (eventRevision === beforeEvents) publishSnapshot(snapshot)
            return
          } catch (error) {
            signal.throwIfAborted()
            if (connectionAttemptId !== attemptId) return
            if (stopConnectionRetry(error)) throw error
            checkLoopbackAccess()
            lastError = error
            if (attempt + 1 < transport.maxReconnectAttempts) {
              await new Promise<void>((resolve, reject) => {
                const timer = window.setTimeout(() => {
                  signal.removeEventListener('abort', abort)
                  resolve()
                }, transport.reconnectDelayMs)
                const abort = () => {
                  window.clearTimeout(timer)
                  signal.removeEventListener('abort', abort)
                  reject(signal.reason ?? new DOMException('Aborted', 'AbortError'))
                }
                signal.addEventListener('abort', abort, { once: true })
                if (signal.aborted) abort()
              })
            }
          }
        }
        throw lastError instanceof Error ? lastError : new Error('helper_unavailable')
      })
      .catch((error) => {
        if (connectionAttemptId === attemptId) {
          activeSubscription?.listener(failureSnapshot(error))
        }
        throw error
      })
  }

  return {
    hasSession: true,
    subscribe(listener: (snapshot: ScannerAssistantSnapshot) => void) {
      const subscription = {
        listener,
        events: null as EventSource | null,
        abort: null as AbortController | null,
        reconnectAttempts: 0,
        disposed: false,
        interrupted: false,
      }
      activeSubscription = subscription
      void observeLoopbackAccess()
      const onVisible = () => {
        if (!document.hidden && subscription.interrupted && !subscription.disposed) {
          subscription.interrupted = false
          const interruptedStream = subscription.abort
          void transport
            .withHelperDeadline((signal) => ensureSessionToken(signal))
            .then((issued) => {
              if (subscription.disposed || subscription.abort !== interruptedStream) return
              connectEvents(subscription, issued)
            })
            .catch((error) => {
              if (!subscription.disposed && subscription.abort === interruptedStream) {
                subscription.interrupted = true
                listener(failureSnapshot(error))
              }
            })
        }
      }
      document.addEventListener('visibilitychange', onVisible)
      // User-facing pages explain local-device access before the first loopback
      // fetch. Explicit background clients may opt into immediate connection.
      if (!options.deferInitialConnection)
        void transport
          .withHelperDeadline((signal) => ensureSessionToken(signal))
          .then((issued) => {
            connectEvents(subscription, issued)
          })
          .catch((error: unknown) => {
            if (!subscription.disposed) listener(failureSnapshot(error))
          })
      return () => {
        subscription.disposed = true
        document.removeEventListener('visibilitychange', onVisible)
        subscription.events?.close()
        subscription.abort?.abort()
        if (activeSubscription === subscription) activeSubscription = null
      }
    },
    commands: {
      async openHelper(launchImmediately = false) {
        if (launchImmediately && !loopbackAccessBlocked()) {
          const uri = `soda-terminal-scanner://open?origin=${encodeURIComponent(window.location.origin)}`
          if (options.launchProtocol) options.launchProtocol(uri)
          else window.location.href = uri
          token = ''
          tokenResolved = false
          await retryUntilConnected()
          reconnectActiveSubscription()
          return
        }
        try {
          await retryUntilConnected()
        } catch (error) {
          if (stopConnectionRetry(error)) throw error
          window.location.href = `soda-terminal-scanner://open?origin=${encodeURIComponent(window.location.origin)}`
          token = ''
          tokenResolved = false
          await retryUntilConnected()
        }
        reconnectActiveSubscription()
      },
      async retryConnection() {
        try {
          await retryUntilConnected()
        } catch (error) {
          if (stopConnectionRetry(error)) throw error
          token = ''
          tokenResolved = false
          nativeIdentityVerified = false
          await retryUntilConnected()
        }
        reconnectActiveSubscription()
      },
      async startScan() {
        const beforeEvents = eventRevision
        startingScan = true
        try {
          const next = await command('/api/start', 'POST')
          if (eventRevision === beforeEvents) publishSnapshot(next)
        } finally {
          startingScan = false
        }
      },
      async safeStop() {
        const beforeEvents = eventRevision
        const next = await command('/api/stop')
        if (eventRevision === beforeEvents) publishSnapshot(next)
      },
      async revokePairing() {
        await command('/api/revoke')
        disconnect()
      },
      async requestResultFile(signal?: AbortSignal) {
        return readResult('/api/result', 'POST', signal) as Promise<{
          resultFileHandle: string
          resultStatus: string
          accountWriteEnabled: false
        }>
      },
      async requestResultStaging(resultFileHandle, signal?: AbortSignal) {
        const reportId = lastSnapshot?.diagnostics?.reportId
        const result = await readResult(
          `/api/result/${encodeURIComponent(resultFileHandle)}`,
          'GET',
          signal,
        )
        if (
          result &&
          lastSnapshot?.state === 'completed' &&
          lastSnapshot.summary?.resultFileHandle === resultFileHandle &&
          lastSnapshot.diagnostics?.reportId === reportId
        )
          receivedHandle = resultFileHandle
        return result
      },
      requestResultEvidence: createResultEvidenceReader({
        command,
        readAuthenticatedImage,
        revokeObjectURL: transport.revokeObjectURL,
      }),
    } satisfies ScannerAssistantCommands,
  }
}
