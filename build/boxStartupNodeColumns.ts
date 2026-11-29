import assert from 'node:assert/strict'
import {
  boxNodeColumnCodec,
  decodeBoxNodeColumns,
  type BoxNodeColumns,
} from '../src/decision/boxNodeColumns'
import { unpackTeamIndexNodes } from '../src/decision/teamIndexPayload'
import { stableContentHash } from '../src/domain/stableContentHash'

/** This codec applies to the compact Worker projection. Keep the canonical
 * source reader and its original full-index integrity checks for other builds. */
export function projectBoxStartupIntrinsicReader(source: string) {
  const legacyChecks =
    "      typeof details.data !== 'string' ||\n" +
    "      details.codec !== 'lz-string-base64/1.5.0' ||\n"
  const legacyDecode = 'const nodes = unpackTeamIndexNodes(details.data)'
  assert.equal(source.split(legacyChecks).length, 2, 'Expected one BOX details codec check')
  assert.equal(source.split(legacyDecode).length, 2, 'Expected one BOX details decoder')
  return (
    "import { boxNodeColumnCodec, decodeBoxNodeColumns } from './boxNodeColumns'\n" +
    source
      .replace(legacyChecks, '')
      .replace('data: string; codec: string', 'data: unknown; codec: string')
      .replace(
        legacyDecode,
        `const nodes = scope.keys && details.codec === boxNodeColumnCodec
      ? decodeBoxNodeColumns(details.data)
      : details.codec === 'lz-string-base64/1.5.0' && typeof details.data === 'string'
        ? unpackTeamIndexNodes(details.data)
        : null
    if (!nodes) throw new Error('unsupported offline detail representation')`,
      )
  )
}

/** Preserve the verified index and its canonical identity while allowing HTTP to compress
 * repeated column values across teams. The old LZ stream is opaque to the HTTP compressor. */
export function boxStartupNodeModule(text: string) {
  const envelope = JSON.parse(text)
  const { contentHash, ...content } = envelope.artifact
  const { details } = content
  assert.equal(envelope.storageContract, 'soda-team-startup-index/v1')
  assert.equal(stableContentHash(content), contentHash)
  assert.equal(details.codec, 'lz-string-base64/1.5.0')
  const nodes = unpackTeamIndexNodes(details.data)
  const packed: BoxNodeColumns = {
    schemas: [],
    types: [],
    primitives: [],
    columns: [],
  }
  const bySchema = new Map<string, number>()
  for (const [tag, value] of nodes) {
    if (tag === 0) {
      packed.types.push(0)
      packed.primitives.push(value)
      continue
    }
    const schema = tag === 1 ? value.length : value.filter((_, index) => index % 2 === 0)
    const identity = JSON.stringify(schema)
    let group = bySchema.get(identity)
    if (group === undefined) {
      group = packed.schemas.length
      bySchema.set(identity, group)
      packed.schemas.push(schema)
      packed.columns.push(
        Array.from({ length: typeof schema === 'number' ? schema : schema.length }, () => []),
      )
    }
    packed.types.push(group + 1)
    const cells = tag === 1 ? value : value.filter((_, index) => index % 2 === 1)
    cells.forEach((cell, index) => packed.columns[group]![index]!.push(cell))
  }
  assert.deepStrictEqual(decodeBoxNodeColumns(packed), nodes)
  const projected = {
    ...content,
    details: { ...details, codec: boxNodeColumnCodec, data: packed },
  }
  const artifact = { ...projected, contentHash: stableContentHash(projected) }
  return (
    'export default JSON.parse(' + JSON.stringify(JSON.stringify({ ...envelope, artifact })) + ')'
  )
}
