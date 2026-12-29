import { assetSnapshotMaxBytes } from './localDataFile'
import { parseBackupInput, BackupReadError, type ReadResult } from './parseBackupInput'
export { BackupReadError }

export async function readBackupInput(file: File, signal: AbortSignal, routeAccountOnly = false) {
  signal.throwIfAborted()
  let result: ReadResult
  if (!routeAccountOnly && file.size <= assetSnapshotMaxBytes) {
    result = await parseBackupInput(file)
  } else {
    // Keep large strings and JSON parsing off the UI thread. Passing the File
    // avoids first reading the entire input into the page.
    const worker = new Worker(new URL('./readBackupInput.worker.ts', import.meta.url), {
      type: 'module',
    })
    let abort: (() => void) | undefined
    try {
      result = await new Promise<ReadResult>((resolve, reject) => {
        abort = () => reject(signal.reason)
        signal.addEventListener('abort', abort, { once: true })
        worker.onmessage = (event: MessageEvent<ReadResult>) => resolve(event.data)
        worker.onerror = worker.onmessageerror = () => reject(new BackupReadError('unavailable'))
        worker.postMessage(routeAccountOnly ? { routeAccountOnly: file } : file)
      })
    } finally {
      if (abort) signal.removeEventListener('abort', abort)
      worker.terminate()
    }
  }
  signal.throwIfAborted()
  if ('issue' in result) throw new BackupReadError(result.issue)
  return result.value
}
