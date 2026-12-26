import releases from './installer-mirrors.json' with { type: 'json' }
import {
  installerChunkSize,
  isInstallerChunk,
  readInstallerChunk,
} from './installer-chunk-cache.mjs'

const redirects = {
  cnb: 'https://asset.cnb.cool',
  atomgit: 'https://file-cdn.gitcode.com',
}
const origins = {
  cnb: 'https://cnb.cool',
  atomgit: 'https://atomgit.com',
}

const isDigest = (value) => typeof value === 'string' && /^[a-f0-9]{64}$/u.test(value)
const matchesRelease = (release, manifest) =>
  release.version === manifest.version &&
  release.sha256 === manifest.sha256 &&
  release.size === manifest.size

export function installerMirrorRelease(manifest, catalog = releases) {
  return manifest && catalog.find((release) => matchesRelease(release, manifest))
}

// The pins authenticate the primary and the cache even when there are no regional sources.
export function assertInstallerCatalog(manifests, catalog = releases) {
  for (const manifest of manifests) {
    const matches = catalog.filter((release) => matchesRelease(release, manifest))
    const [release] = matches
    if (
      matches.length !== 1 ||
      !/^\d+\.\d+\.\d+$/u.test(manifest.version) ||
      !isDigest(manifest.sha256) ||
      !Number.isSafeInteger(manifest.size) ||
      manifest.size <= 0 ||
      !Array.isArray(release.sources) ||
      !Array.isArray(release.chunks) ||
      release.chunks.length !== Math.ceil(manifest.size / installerChunkSize) ||
      !Array.from(release.chunks).every(isDigest)
    )
      throw new Error('installer_chunk_catalog_invalid:' + manifest.version)
  }
}

export function installerMirrorChunkPin(release, range, size, required = false) {
  if (!isInstallerChunk(range, size) || (!release && !required)) return undefined
  const pin = release?.chunks?.[range.start / installerChunkSize]
  if (!isDigest(pin)) throw new Error('installer_chunk_pin_missing')
  return pin
}

export async function matchesInstallerChunk(bytes, pin) {
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return (
    Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('') ===
    pin
  )
}

/** Check a complete aligned slice against the digest of the published local installer. */
export async function readVerifiedInstallerMirror({
  release,
  range,
  size,
  sha256,
  fetcher,
  signal,
  cooldowns,
}) {
  const length = range.end - range.start + 1
  for (const source of release.sources) {
    if (signal.aborted) signal.throwIfAborted()
    if ((cooldowns.get(source.url) ?? 0) > Date.now()) continue
    let response
    let verified = false
    try {
      if (!Object.hasOwn(origins, source.provider)) continue
      const url = new URL(source.url)
      if (
        url.origin !== origins[source.provider] ||
        url.username ||
        url.password ||
        url.search ||
        url.hash
      )
        continue
      const attempt = AbortSignal.any([signal, AbortSignal.timeout(12_000)])
      const init = {
        method: 'GET',
        redirect: 'manual',
        signal: attempt,
        headers: { range: `bytes=${range.start}-${range.end}` },
      }
      response = await fetcher(url.href, init)
      if ([301, 302, 303, 307, 308].includes(response.status)) {
        const location = response.headers.get('location')
        if (response.body) void response.body.cancel().catch(() => {})
        if (!location) continue
        const target = new URL(location, url)
        if (
          target.origin !== redirects[source.provider] ||
          target.username ||
          target.password ||
          target.hash
        )
          continue
        response = await fetcher(target.href, init)
      }
      if (
        response.status !== 206 ||
        Number(response.headers.get('content-length')) !== length ||
        response.headers.get('content-range') !== `bytes ${range.start}-${range.end}/${size}`
      )
        continue
      const bytes = await readInstallerChunk(response.body, length, attempt)
      if (await matchesInstallerChunk(bytes, sha256)) {
        verified = true
        cooldowns.delete(source.url)
        return { bytes, source: source.provider }
      }
    } catch {
      signal.throwIfAborted()
    } finally {
      if (!verified && !signal.aborted) cooldowns.set(source.url, Date.now() + 30_000)
      if (response?.body && !response.body.locked) void response.body.cancel().catch(() => {})
    }
  }
  return null
}
