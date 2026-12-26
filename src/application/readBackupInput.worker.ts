import { parseBackupInput } from './parseBackupInput'

self.onmessage = async (event: MessageEvent<File>) => {
  const result = await parseBackupInput(event.data)
  postMessage(result)
}
