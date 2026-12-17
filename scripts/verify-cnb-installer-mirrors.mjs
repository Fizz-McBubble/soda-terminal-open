#!/usr/bin/env node
/**
 * Verify published Scanner and Asset Quick Read installers on CNB (cnb.cool) and optionally
 * update both `deploy/cloudflare/installer-mirrors.json` and `src/scanner/installerDirectMirrors.json`.
 *
 * Usage:
 *   node scripts/verify-cnb-installer-mirrors.mjs          # dry-run probe (anonymous 302 + Range 206)
 *   node scripts/verify-cnb-installer-mirrors.mjs --write  # full SHA-256 verification + sync both JSONs
 */
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { installerChunkSize } from '../deploy/cloudflare/installer-chunk-cache.mjs'

const writeMode = process.argv.includes('--write')
const readJson = async (rel) => JSON.parse(await readFile(new URL(rel, import.meta.url), 'utf8'))

const scannerManifest = await readJson('../public/downloads/scanner-installer-release.v1.json')
const quickManifest = await readJson('../src/assetQuickRead/releaseManifest.json')
const existingMirrors = await readJson('../deploy/cloudflare/installer-mirrors.json')

const targets = [
  {
    key: 'quick',
    manifest: quickManifest,
    url: `https://cnb.cool/soda-terminal/tool-downloads/-/releases/download/asset-quick-read-v${quickManifest.version}/${quickManifest.fileName}`,
  },
  {
    key: 'scanner',
    manifest: scannerManifest,
    url: `https://cnb.cool/soda-terminal/tool-downloads/-/releases/download/scanner-installer-v${scannerManifest.version}/${scannerManifest.assetName}`,
  },
]

async function probeTarget(target) {
  const { manifest, url } = target
  const first = await fetch(url, {
    method: 'GET',
    redirect: 'manual',
    headers: { range: 'bytes=0-1023' },
  })
  if (![301, 302, 303, 307, 308].includes(first.status)) {
    return { key: target.key, version: manifest.version, url, ok: false, status: first.status }
  }
  const location = first.headers.get('location')
  await first.body?.cancel().catch(() => {})
  if (!location) {
    return { key: target.key, version: manifest.version, url, ok: false, status: first.status }
  }
  const resolved = new URL(location, url)
  assert.equal(resolved.origin, 'https://asset.cnb.cool', `Unexpected redirect origin: ${resolved.origin}`)
  const partial = await fetch(resolved.href, {
    method: 'GET',
    redirect: 'error',
    headers: { range: 'bytes=0-1023' },
  })
  const rangeHeader = partial.headers.get('content-range')
  await partial.body?.cancel().catch(() => {})
  const expectedRange = `bytes 0-1023/${manifest.size}`
  const ok = partial.status === 206 && rangeHeader === expectedRange
  return {
    key: target.key,
    version: manifest.version,
    url,
    ok,
    status: partial.status,
    contentRange: rangeHeader,
    expectedRange,
  }
}

async function verifyFullSha256(target) {
  const { manifest, url } = target
  const first = await fetch(url, { method: 'GET', redirect: 'manual' })
  assert([301, 302, 303, 307, 308].includes(first.status), `Expected redirect for ${url}`)
  const location = first.headers.get('location')
  await first.body?.cancel().catch(() => {})
  const resolved = new URL(location, url)
  assert.equal(resolved.origin, 'https://asset.cnb.cool')
  const full = await fetch(resolved.href, { method: 'GET', redirect: 'error' })
  assert.equal(full.status, 200, `Expected 200 from ${resolved.origin}`)
  const hasher = createHash('sha256')
  const chunks = []
  let chunkHash = createHash('sha256')
  let chunkBytes = 0
  let totalBytes = 0
  for await (const piece of full.body) {
    let offset = 0
    while (offset < piece.byteLength) {
      const take = Math.min(installerChunkSize - chunkBytes, piece.byteLength - offset)
      const slice = piece.subarray(offset, offset + take)
      hasher.update(slice)
      chunkHash.update(slice)
      chunkBytes += take
      totalBytes += take
      offset += take
      if (chunkBytes === installerChunkSize) {
        chunks.push(chunkHash.digest('hex'))
        chunkHash = createHash('sha256')
        chunkBytes = 0
      }
    }
  }
  if (chunkBytes > 0) chunks.push(chunkHash.digest('hex'))
  assert.equal(totalBytes, manifest.size, `Size mismatch for ${target.key}`)
  const digest = hasher.digest('hex')
  assert.equal(digest, manifest.sha256, `SHA-256 mismatch for ${target.key}`)
  return { chunks, sha256: digest, size: totalBytes }
}

const results = []
for (const target of targets) {
  results.push(await probeTarget(target))
}
console.log(JSON.stringify({ mode: writeMode ? 'write' : 'probe', results }, null, 2))
if (!results.every((entry) => entry.ok)) {
  process.exitCode = 1
} else if (writeMode) {
  const updated = existingMirrors.map((entry) => ({ ...entry }))
  for (const target of targets) {
    const verified = await verifyFullSha256(target)
    const idx = updated.findIndex(
      (entry) => entry.sha256 === target.manifest.sha256 && entry.size === target.manifest.size,
    )
    const record = {
      version: target.manifest.version,
      size: target.manifest.size,
      sha256: target.manifest.sha256,
      sources: [{ provider: 'cnb', url: target.url }],
      chunks: verified.chunks,
    }
    if (idx >= 0) updated[idx] = record
    else updated.push(record)
  }
  await writeFile(
    new URL('../deploy/cloudflare/installer-mirrors.json', import.meta.url),
    JSON.stringify(updated, null, 2) + '\n',
  )
  const direct = targets.map((target) => ({
    version: target.manifest.version,
    size: target.manifest.size,
    sha256: target.manifest.sha256,
    sources: [{ provider: 'cnb', url: target.url }],
  }))
  await writeFile(
    new URL('../src/scanner/installerDirectMirrors.json', import.meta.url),
    JSON.stringify(direct, null, 2) + '\n',
  )
  console.log('Updated installer-mirrors.json and installerDirectMirrors.json with verified CNB sources.')
}
