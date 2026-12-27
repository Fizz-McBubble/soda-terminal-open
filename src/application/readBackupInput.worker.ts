import { readLargeBackupInput } from './readLargeBackupInput'

self.onmessage = async (event: MessageEvent<File>) => {
  const result = await readLargeBackupInput(event.data)
  postMessage(result)
}
