import LZString from 'lz-string'

// Only the browser worker's hash-checked, generated team index uses this
// reader. On a large LZString stream, storing each dictionary phrase as a JS
// string retains millions of intermediate strings until the final join. Each
// phrase already occurs in the decoded text, so store its offset and length.
const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
const reverse = new Int16Array(128).fill(-1)
for (let i = 0; i < alphabet.length; i++) {
  let bits = 0
  for (let bit = 0; bit < 6; bit++) bits = (bits << 1) | ((i >> bit) & 1)
  reverse[alphabet.charCodeAt(i)] = bits
}

export function decodeTeamIndexText(data: string): string {
  let cursor = 0
  let remaining = 0
  let buffer = 0
  function read(width: number) {
    while (remaining < width) {
      const value = reverse[data.charCodeAt(cursor++)]
      if (value === undefined || value < 0) throw new Error('Invalid team index stream')
      buffer |= value << remaining
      remaining += 6
    }
    const value = buffer & ((1 << width) - 1)
    buffer >>>= width
    remaining -= width
    return value
  }

  const first = read(2)
  if (first === 2) return ''
  if (first === 3) throw new Error('Invalid team index start')
  let text = new Uint16Array(data.length * 4)
  text[0] = read(first === 0 ? 8 : 16)
  let end = 1
  let previous = 0
  // Codes 0/1 introduce literals. 2 terminates the stream. 3 is the initial literal.
  let dictionary = new Uint32Array(Math.max(16, Math.ceil(data.length * 0.75)))
  dictionary[3 * 2 + 1] = 1
  let size = 4
  let width = 3
  for (;;) {
    const code = read(width)
    if (code === 2) break
    if (code > size) throw new Error('Invalid team index reference')
    if ((size + 2) * 2 > dictionary.length) {
      const expanded = new Uint32Array(dictionary.length * 2)
      expanded.set(dictionary)
      dictionary = expanded
    }
    const start = end
    const length = code < 2 ? 1 : code === size ? start - previous + 1 : dictionary[code * 2 + 1]!
    if (end + length > text.length) {
      const expanded = new Uint16Array(text.length * 2)
      expanded.set(text)
      text = expanded
    }
    if (code < 2) {
      text[end++] = read(code === 0 ? 8 : 16)
      dictionary[size * 2] = start
      dictionary[size * 2 + 1] = 1
      size++
    } else {
      // The next, as-yet-unrecorded phrase is the previous phrase plus
      // its first unit. Copy forward so this one overlapping case works.
      let from = code === size ? previous : dictionary[code * 2]!
      for (let i = 0; i < length; i++) text[end++] = text[from++]!
    }
    dictionary[size * 2] = previous
    dictionary[size * 2 + 1] = start - previous + 1
    previous = start
    size++
    if (size >= 1 << width) width++
  }
  // The input is serialized JSON. One native conversion avoids spreading
  // tens of millions of code units into intermediate arrays of arguments.
  const littleEndian = new Uint8Array(new Uint16Array([1]).buffer)[0] === 1
  return new TextDecoder(littleEndian ? 'utf-16le' : 'utf-16be', {
    fatal: true,
    ignoreBOM: true,
  }).decode(text.subarray(0, end))
}

export default {
  compressToBase64: LZString.compressToBase64,
  decompressFromBase64: decodeTeamIndexText,
}
