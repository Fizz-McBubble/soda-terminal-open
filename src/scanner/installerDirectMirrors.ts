import rawCatalog from './installerDirectMirrors.json'

export type DirectMirrorProvider = 'cnb' | 'atomgit'

export type VerifiedDirectMirror = {
  readonly provider: DirectMirrorProvider
  readonly url: string
  readonly sha256: string
}

export type DirectMirrorCatalogEntry = {
  readonly version: string
  readonly size: number
  readonly sha256: string
  readonly sources: ReadonlyArray<{
    readonly provider: string
    readonly url: string
  }>
}

const allowedOrigins: Record<DirectMirrorProvider, string> = {
  cnb: 'https://cnb.cool',
  atomgit: 'https://atomgit.com',
}

const providerOrder: readonly DirectMirrorProvider[] = ['cnb', 'atomgit']

function normalizeVerifiedSource(
  source: { readonly provider: string; readonly url: string },
  sha256: string,
): VerifiedDirectMirror | null {
  if (source.provider !== 'cnb' && source.provider !== 'atomgit') return null
  let parsed: URL
  try {
    parsed = new URL(source.url)
  } catch {
    return null
  }
  if (
    parsed.origin !== allowedOrigins[source.provider] ||
    parsed.username ||
    parsed.password ||
    parsed.search ||
    parsed.hash ||
    !/\.exe$/iu.test(parsed.pathname)
  ) {
    return null
  }
  return {
    provider: source.provider,
    url: parsed.href,
    sha256,
  }
}

/**
 * Resolve an approved domestic mirror direct-download URL for the exact pinned installer
 * `(size, sha256)`. Never returns a link for synthetic fixtures or unverified releases.
 */
export function selectVerifiedDirectMirror(
  release: {
    readonly size?: number | null
    readonly sha256?: string | null
  } | null | undefined,
  catalog: readonly DirectMirrorCatalogEntry[] = rawCatalog,
): VerifiedDirectMirror | null {
  const size = release?.size
  const sha256 = typeof release?.sha256 === 'string' ? release.sha256.toLowerCase() : ''
  if (typeof size !== 'number' || !Number.isSafeInteger(size) || size <= 0) return null
  if (!/^[a-f0-9]{64}$/u.test(sha256)) return null
  const entry = catalog.find(
    (item) => item.size === size && item.sha256.toLowerCase() === sha256,
  )
  if (!entry || !Array.isArray(entry.sources) || entry.sources.length === 0) return null
  for (const provider of providerOrder) {
    for (const source of entry.sources) {
      if (source.provider !== provider) continue
      const verified = normalizeVerifiedSource(source, sha256)
      if (verified) return verified
    }
  }
  return null
}

export function directMirrorLabel(
  provider: DirectMirrorProvider,
  locale: string,
  emphasized = false,
): string {
  const tag = provider === 'cnb' ? 'CNB' : 'AtomGit'
  if (locale === 'en') {
    return emphasized ? `Try ${tag} mirror` : `${tag} mirror`
  }
  return emphasized ? `联通/弱网改走国内镜像（${tag}）` : `国内镜像直下（${tag}）`
}

export function directMirrorDescription(mirror: VerifiedDirectMirror, locale: string): string {
  const shortHash = mirror.sha256.slice(0, 8)
  if (locale === 'en') {
    return `Direct mirror download (${mirror.provider.toUpperCase()} · SHA-256 ${shortHash}…)`
  }
  return `直连国内高速镜像绕开跨国中转，下载后可核对 SHA-256：${shortHash}…`
}

export const AUTO_MIRROR_STALL_MS = 4500
export const AUTO_MIRROR_SLOW_WINDOW_MS = 6000
export const AUTO_MIRROR_MIN_BYTES_PER_SEC = 260 * 1024

/**
 * Pure decision helper: determines whether a slow/stalled/retrying primary installer transfer
 * should automatically hand off to the verified domestic CNB direct mirror.
 */
export function shouldAutoSwitchToDirectMirror({
  elapsedMs,
  bytes,
  expectedSize,
  state,
  hasTransfer = true,
  phase,
}: {
  elapsedMs: number
  bytes: number
  expectedSize: number
  state: string
  hasTransfer?: boolean
  phase?: string
  timedOut?: boolean
}): boolean {
  if (state !== 'downloading' || !hasTransfer) return false
  if (phase === 'retrying') return true
  if (expectedSize > 0 && bytes / expectedSize >= 0.65) return false
  if (elapsedMs >= AUTO_MIRROR_STALL_MS && bytes === 0) return true
  if (elapsedMs >= AUTO_MIRROR_SLOW_WINDOW_MS) {
    const avgBytesPerSec = bytes / (elapsedMs / 1000)
    if (avgBytesPerSec < AUTO_MIRROR_MIN_BYTES_PER_SEC) return true
  }
  return false
}

export function triggerDirectMirrorDownload(mirror: VerifiedDirectMirror): void {
  if (typeof document === 'undefined') return
  const anchor = document.createElement('a')
  anchor.href = mirror.url
  anchor.target = '_blank'
  anchor.rel = 'noopener noreferrer'
  anchor.referrerPolicy = 'no-referrer'
  anchor.style.display = 'none'
  document.body.appendChild(anchor)
  try {
    anchor.click()
  } finally {
    anchor.remove()
  }
}

export function autoMirrorSwitchedMessage(provider: DirectMirrorProvider, locale: string): string {
  const tag = provider === 'cnb' ? 'CNB' : 'AtomGit'
  return locale === 'en'
    ? `Primary route was slow; switched automatically to ${tag} mirror download.`
    : `主通道较慢，已自动切换至国内高速镜像（${tag}）下载。`
}
