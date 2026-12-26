import { type RefObject, useCallback, useRef, useState } from 'react'
export function useQuickReadOperations(generation: RefObject<number>, blocked: boolean) {
  const [operation, setOperation] = useState<string | null>(null)
  const operationRef = useRef<string | null>(null)
  const operationId = useRef(0)

  const resetOperation = useCallback(() => {
    operationId.current++
    operationRef.current = null
    setOperation(null)
  }, [])
  async function runOperation(name: string, action: () => Promise<void>) {
    if (blocked || operationRef.current) return
    const scope = generation.current
    const token = ++operationId.current
    operationRef.current = name
    setOperation(name)
    try {
      await action()
    } finally {
      if (operationId.current === token && operationRef.current === name) {
        operationRef.current = null
        if (
          generation.current === scope ||
          name === 'connect' ||
          name === 'start' ||
          name === 'file' ||
          name === 'discard' ||
          name === 'restart'
        )
          setOperation(null)
      }
    }
  }
  async function runStop(performStop: () => Promise<void>) {
    if (operationRef.current === 'stop') return
    const token = ++operationId.current
    operationRef.current = 'stop'
    setOperation('stop')
    try {
      await performStop()
    } finally {
      if (operationId.current === token && operationRef.current === 'stop') {
        operationRef.current = null
        setOperation(null)
      }
    }
  }

  return { operation, runOperation, runStop, resetOperation }
}

/** Each binding owns its deadline, abort signal and progress indication. Cancelling
 * discovery never cancels a read, opens another protocol, or reports a failure. */
export function useQuickReadConnection(generation: RefObject<number>, disconnected: () => void) {
  const connectionAbort = useRef<AbortController | null>(null)
  const [cancellable, setCancellable] = useState(false)
  async function connectWithinScope<T>(
    request: (signal: AbortSignal) => Promise<T>,
    ready: (health: T) => void,
    failed: (error: unknown) => void,
  ) {
    const scope = generation.current
    const controller = new AbortController()
    connectionAbort.current = controller
    setCancellable(false)
    const current = () => scope === generation.current && connectionAbort.current === controller
    const delay = window.setTimeout(() => {
      if (current() && !controller.signal.aborted) setCancellable(true)
    }, 1200)
    try {
      const health = await request(controller.signal)
      if (current() && !controller.signal.aborted) ready(health)
    } catch (error) {
      if (!current() || controller.signal.aborted) return
      failed(error)
      throw error
    } finally {
      window.clearTimeout(delay)
      if (current()) {
        connectionAbort.current = null
        setCancellable(false)
      }
    }
  }
  const resetConnection = useCallback(() => {
    connectionAbort.current?.abort()
    connectionAbort.current = null
  }, [])
  function cancel() {
    connectionAbort.current?.abort()
    disconnected()
  }
  return { resetConnection, connectWithinScope, cancelConnection: cancellable ? cancel : undefined }
}
