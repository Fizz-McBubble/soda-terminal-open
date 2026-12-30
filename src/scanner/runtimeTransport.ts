import { withScannerRequestDeadline } from './requestDeadline'
import type { ScannerAssistantRuntimeOptions } from './runtimeOptions'

export function runtimeTransport(options: ScannerAssistantRuntimeOptions) {
  const fetchImpl = options.fetchImpl ?? fetch
  const EventSourceImpl = options.EventSourceImpl ?? null
  const reconnectDelayMs = options.reconnectDelayMs ?? 250
  const maxReconnectAttempts = options.maxReconnectAttempts ?? Infinity
  const helperRequestTimeoutMs = options.helperRequestTimeoutMs ?? 30000
  const createObjectURL = options.createObjectURL ?? ((blob: Blob) => URL.createObjectURL(blob))
  const revokeObjectURL = options.revokeObjectURL ?? ((url: string) => URL.revokeObjectURL(url))
  function withHelperDeadline<T>(
    operation: (signal: AbortSignal) => Promise<T>,
    signal?: AbortSignal,
  ) {
    return withScannerRequestDeadline(operation, signal, helperRequestTimeoutMs, () => {
      const error = new Error(
        '连接尚未完成。请确认画面扫描已运行；若浏览器显示本机设备权限，请先允许，再重新连接。',
      )
      error.name = 'ScannerHelperTimeoutError'
      return error
    })
  }

  return {
    fetchImpl,
    EventSourceImpl,
    reconnectDelayMs,
    maxReconnectAttempts,
    createObjectURL,
    revokeObjectURL,
    withHelperDeadline,
  }
}
