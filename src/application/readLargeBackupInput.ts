import { classifyLocalDataFile, localDataFileMaxBytes } from './localDataFile'
import {
  checkBackupInput,
  parseBackupInput,
  type BackupReadIssue,
  type ReadResult,
} from './parseBackupInput'

// Worker only. A format key may follow the data, and quoted or nested keys do
// not identify the file. Keep at most one small root token across block reads.
const blockBytes = 64 * 1024
const maxTokenLength = 6 * 32 // every character in a known key or format may use \uXXXX

async function inspectEnvelope(file: File): Promise<BackupReadIssue | null> {
  const decoder = new TextDecoder()
  const header: { format?: string; schema?: string } = {}
  const seen = new Set<string>()
  let depth = 0
  let ended = false
  let quoted = false
  let escaped = false
  let readingKey = true
  let key = ''
  let token: string | null = null
  let accounts = false
  let data = false

  for (let start = 0; start < file.size; start += blockBytes) {
    const end = Math.min(start + blockBytes, file.size)
    const bytes = await file.slice(start, end).arrayBuffer()
    if (bytes.byteLength !== end - start) return 'unavailable'
    const chunk = decoder.decode(bytes, { stream: end < file.size })
    for (let i = 0; i < chunk.length; i++) {
      const char = chunk[i]!
      if (quoted) {
        if (escaped || char !== '"') {
          if (token !== null) token = token.length < maxTokenLength ? token + char : null
          escaped = !escaped && char === '\\'
          continue
        }
        quoted = false
        if (token === null) continue
        const label = JSON.parse('"' + token + '"') as string
        if (readingKey) {
          key = label
          // Only track the four routing keys. A duplicate is ambiguous even if
          // its first value is null, an object or too long to be a format.
          if (key === 'format' || key === 'schema' || key === 'accounts' || key === 'data') {
            if (seen.has(key)) return 'invalid'
            seen.add(key)
          }
        } else if (key === 'format' || key === 'schema') {
          header[key] = label
          if (key === 'format' || classifyLocalDataFile(header) === 'asset-snapshot') {
            const checked = checkBackupInput(header, file.size)
            if ('issue' in checked) return checked.issue
          }
        }
        continue
      }
      if (depth === 0) {
        if (char === ' ' || char === '\n' || char === '\r' || char === '\t') continue
        if (ended || char !== '{') return 'invalid'
      }
      if (char === '"') {
        quoted = true
        token = depth === 1 && (readingKey || key === 'format' || key === 'schema') ? '' : null
      } else if (char === '{' || char === '[') {
        if (depth === 1 && key === 'accounts' && char === '[') accounts = true
        if (depth === 1 && key === 'data' && char === '{') data = true
        depth++
      } else if (char === '}' || char === ']') {
        if (--depth === 0) {
          if (char !== '}') return 'invalid'
          ended = true
        }
      } else if (depth === 1 && char === ',') {
        readingKey = true
        key = ''
      } else if (depth === 1 && char === ':') readingKey = false
    }
  }
  if (!ended || depth || quoted) return 'invalid'
  const checked = checkBackupInput(header, file.size)
  if ('issue' in checked) return checked.issue
  if (
    file.size > localDataFileMaxBytes &&
    !(header.format === 'soda-terminal-vault-backup' ? accounts : data)
  )
    return 'invalid'
  return null
}

export async function readLargeBackupInput(file: File): Promise<ReadResult> {
  try {
    const issue = await inspectEnvelope(file)
    if (issue) return { issue }
  } catch (error) {
    return { issue: error instanceof SyntaxError ? 'invalid' : 'unavailable' }
  }
  // Only eligible files reach native JSON parsing. Recheck the actual result
  // before sending it to the account, vault or legacy preflight.
  return parseBackupInput(file)
}
