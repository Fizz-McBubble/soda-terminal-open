import { useLocalDataFileHandoff } from '../application/useLocalDataFileHandoff'

export function useScannerDataFileHandoff(busy: boolean, onReceive: (file: File) => void) {
  // Claim only when inspectJson can accept the file, including after a reconnect.
  return useLocalDataFileHandoff('scan-result', onReceive, !busy)
}
