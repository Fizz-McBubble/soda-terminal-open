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
