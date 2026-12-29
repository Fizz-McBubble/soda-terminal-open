import { readLargeBackupInput } from './readLargeBackupInput'

self.onmessage = async (event: MessageEvent<File | { routeAccountOnly: File }>) => {
  const result =
    'routeAccountOnly' in event.data
      ? await readLargeBackupInput(event.data.routeAccountOnly, true)
      : await readLargeBackupInput(event.data)
  postMessage(result)
}
