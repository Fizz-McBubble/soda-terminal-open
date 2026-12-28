import { previewGroup, validPreviewGroup } from './agent-previews.mjs'
import { playRadio } from './radio.mjs'
import {
  chineseSubRouteEntry,
  englishEntry,
  matchChineseSubRoute,
  matchEnglishRoute,
  preferEnglish,
} from './edge-i18n.mjs'
/** Cloudflare edge only. No solver, player storage, or Railway fallback. */
import hero from '../../src/assets/home-hero.json' with { type: 'json' }
import reviewed32MediaUrls from '../../src/assets/reviewed32-media-urls.json' with { type: 'json' }
import { createScanFeedbackReceiver } from './scan-feedback.mjs'
import { sponsorClaims } from './sponsor-claims.mjs'
import { createInstallerDownload, installerPath } from './scanner-installer.mjs'
import {
  createAssetQuickReadInstallerDownload,
  createAssetQuickReadInstallerReleaseDownload,
  assetQuickReadInstallerPath,
  assetQuickReadInstallerReleasePath,
} from './asset-quick-read-installer.mjs'

const reviewedImageUrls = new Set(Object.values(reviewed32MediaUrls))
const sources = [
  ['act-upload.mihoyo.com', '/nap-obc-indep/'],
  ['fastcdn.hoyoverse.com', '/content-v2/nap/'],
  ['webstatic.hoyoverse.com', '/upload/op-public/'],
  ['img.gachabase.net', '/conv/zzz/assets/'],
  ['i.gachabase.net', '/'],
  ['static.nanoka.cc', '/assets/zzz/IconRoleCrop'],
]
// Share the reviewed immutable URLs with the browser and local image proxy.
// Compare the original string so URL normalization cannot admit unreviewed paths.
export function allowedImage(url, original = url.href) {
  return (
    url.protocol === 'https:' &&
    !url.username &&
    !url.password &&
    !url.port &&
    (reviewedImageUrls.has(original) ||
      sources.some(([host, prefix]) => url.hostname === host && url.pathname.startsWith(prefix)))
  )
}
function reply(status, body, headers = {}) {
  return new Response(body, {
    status,
    headers: {
      'content-type': 'text/plain; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
      'cross-origin-resource-policy': 'same-origin',
      'referrer-policy': 'no-referrer',
      'content-security-policy': "default-src 'none'; base-uri 'none'; frame-ancestors 'none'",
      ...headers,
    },
  })
}
function unavailable(method = 'GET', en = false, retryable = true) {
  // Existing image client understands this envelope and retains its retry/fallback UI.
  return reply(
    200,
    method === 'HEAD'
      ? null
      : en
        ? 'Official catalog asset is temporarily unavailable'
        : '官方图鉴素材暂时无法获取',
    {
      'x-soda-asset-error': 'upstream-unavailable',
      'x-soda-upstream-status': '502',
      ...(!retryable && { 'x-soda-asset-retry': 'no' }),
    },
  )
}
function reserved(path) {
  try {
    const decoded = decodeURIComponent(decodeURIComponent(path))
    return (
      decoded.split(/[\\/]/u).some((part) => part.startsWith('.')) ||
      /^\/(?:src|private|deploy|scripts|node_modules|outputs|tests|build|docs)(?:\/|$)/iu.test(
        decoded,
      ) ||
      /\.(?:map|ts|tsx|mjs|env|log|pem|key)$/iu.test(decoded)
    )
  } catch {
    return true
  }
}
const usageOrigins = new Set(['https://sodaterminal.com'])
const usagePageCategories = new Set([
  'home',
  'assets',
  'development',
  'loadouts',
  'warehouse',
  'scanner',
  'help',
])
const usageOperationCategories = new Set([
  'scanner_connection',
  'disc_import',
  'team_loadout',
  'plan_save',
])
const usageOutcomes = new Set(['success', 'failure', 'cancelled', 'incomplete'])
// The current pair is 37 + 24 = 61 range requests at the 4 MiB client grid.
// 192 preserves up to three complete retrying cycles inside the same minute,
// while the download handler separately caps concurrent upstream streams at 32.
export const downloadRequestBudgetPerMinute = 192
function usageRecord(payload, release) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return null
  if (
    Object.keys(payload).some(
      (key) => !['schema', 'event', 'category', 'outcome', 'durationMs', 'release'].includes(key),
    ) ||
    payload.schema !== 1 ||
    typeof payload.release !== 'string' ||
    !/^[A-Za-z0-9._-]{8,80}$/u.test(payload.release)
  )
    return null
  const hasDuration = Object.hasOwn(payload, 'durationMs')
  const hasOutcome = Object.hasOwn(payload, 'outcome')
  if (
    hasDuration &&
    (!Number.isInteger(payload.durationMs) ||
      payload.durationMs < 0 ||
      payload.durationMs > 3_600_000)
  )
    return null
  if (payload.event === 'page_view') {
    if (!usagePageCategories.has(payload.category) || hasOutcome || hasDuration) return null
  } else if (payload.event === 'operation') {
    if (
      !usageOperationCategories.has(payload.category) ||
      !usageOutcomes.has(payload.outcome) ||
      !hasDuration
    )
      return null
  } else if (payload.event === 'performance') {
    if (payload.category !== 'startup' || !hasDuration || hasOutcome) return null
  } else return null
  if (payload.release !== release) return { status: 409 }
  // Reconstruct the log. Never log the original body, URL, headers, IP, or errors.
  return {
    dataset: 'soda_usage',
    schema: 1,
    event: payload.event,
    category: payload.category,
    ...(hasOutcome ? { outcome: payload.outcome } : {}),
    ...(hasDuration ? { durationMs: payload.durationMs } : {}),
    release,
  }
}
async function readUsageBody(request, timeoutMs) {
  const length = request.headers.get('content-length')
  if (length && (!/^\d+$/u.test(length) || Number(length) > 512)) return { status: 413 }
  if (!request.body) return { status: 400 }
  const reader = request.body.getReader()
  let timer
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('usage_body_timeout')), timeoutMs)
  })
  try {
    const bytes = new Uint8Array(512)
    let size = 0
    while (true) {
      const { done, value } = await Promise.race([reader.read(), timeout])
      if (done) break
      if (size + value.byteLength > bytes.length) return { status: 413 }
      bytes.set(value, size)
      size += value.byteLength
    }
    return {
      payload: JSON.parse(
        new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(0, size)),
      ),
    }
  } catch {
    return { status: 400 }
  } finally {
    clearTimeout(timer)
    // A hostile stream's cancel promise must not delay this response or retain an in-flight slot.
    void reader.cancel().catch(() => {})
    reader.releaseLock()
  }
}
export function createEdge({
  fetcher = globalThis.fetch,
  byteLimit = 8 * 1024 * 1024,
  timeoutMs = 10_000,
  concurrency = 4,
  usageTimeoutMs = 2_000,
  usageConcurrency = 4,
  usageLogsPerMinute = 120,
  usageLogger = (record) => console.log(record),
  now = Date.now,
  feedbackTimeoutMs = 2_000,
  feedbackKvTimeoutMs = 2_000,
  feedbackConcurrency = 4,
  feedbackPerMinute = 60,
  feedbackStore = undefined,
  sourceLimits = {
    usage: 60,
    feedback: 12,
    image: 600,
    download: downloadRequestBudgetPerMinute,
    radio: 90,
    claim: 20,
    operations: 60,
  },
  sourceMaxEntries = 4096,
} = {}) {
  // Small per-isolate abuse brake, not global DDoS protection. Cloudflare overwrites
  // CF-Connecting-IP; never trust forwarded/client-selected alternatives. IPs live
  // only in this bounded in-memory map, never in logs or persistent storage.
  const sourceRequests = new Map()
  let sourceWindowStart = now()
  function sourceLimit(request, category, cost = 1) {
    const time = now()
    if (time < sourceWindowStart || time - sourceWindowStart >= 60_000) {
      sourceRequests.clear()
      sourceWindowStart = time
    }
    const ip = request.headers.get('cf-connecting-ip')
    const key = `${category}:${ip ? `ip:${ip}` : 'missing'}`
    const count = sourceRequests.get(key) ?? 0
    // Fail closed for new keys while full; eviction would let a rotating source
    // erase another source's budget. Existing keys retain their own allowance.
    if (
      count + cost > sourceLimits[category] ||
      (!sourceRequests.has(key) && sourceRequests.size >= sourceMaxEntries)
    )
      return reply(
        429,
        preferEnglish(request)
          ? 'Too many requests. Please try again shortly.'
          : '请求过于频繁，请稍后重试。',
        {
          'x-soda-limit': 'source',
          'retry-after': String(Math.max(1, Math.ceil((sourceWindowStart + 60_000 - time) / 1000))),
        },
      )
    sourceRequests.set(key, count + cost)
    return null
  }
  // Per-isolate bound, NOT a global rate limit. Four transfers per isolate. Each is one full image or up to four small previews.
  // One pinned, verified PNG per warm isolate. Keep only the bytes, never a
  // request, response stream or promise owned by another Worker invocation.
  let heroBytes
  function imageResponse(method, bytes, mime, immutable) {
    return new Response(method === 'HEAD' ? null : bytes, {
      headers: {
        'content-type': mime,
        'content-length': String(bytes.length),
        'cache-control': immutable
          ? 'private, max-age=31536000, immutable'
          : 'private, max-age=0, must-revalidate',
        'content-security-policy': 'sandbox',
        'cross-origin-resource-policy': 'same-origin',
        'x-content-type-options': 'nosniff',
        'referrer-policy': 'no-referrer',
      },
    })
  }
  let active = 0
  let usageActive = 0
  let usageWindowStart = now()
  let usageLogs = 0
  const feedbackReceiver = createScanFeedbackReceiver({
    now,
    timeoutMs: feedbackTimeoutMs,
    kvTimeoutMs: feedbackKvTimeoutMs,
    concurrency: feedbackConcurrency,
    rateLimitPerMinute: feedbackPerMinute,
    feedbackStore,
  })
  const installerOptions = { fetcher, requireChunkPins: true }
  const installerDownload = createInstallerDownload(installerOptions)
  const assetQuickReadDownload = createAssetQuickReadInstallerDownload(installerOptions)
  const assetQuickReadReleaseDownload = createAssetQuickReadInstallerReleaseDownload()
  return {
    async fetch(request, env, ctx) {
      const url = new URL(request.url)
      if (url.pathname.startsWith('/_soda/radio/'))
        return playRadio(request, env.SODA_RADIO, sourceLimit, ctx)
      if (url.pathname === assetQuickReadInstallerReleasePath)
        return assetQuickReadReleaseDownload(request)
      if (url.pathname === installerPath || url.pathname === assetQuickReadInstallerPath) {
        if (['GET', 'HEAD'].includes(request.method)) {
          const limited = sourceLimit(request, 'download')
          if (limited) return limited
        }
        return url.pathname === installerPath
          ? installerDownload(request, ctx)
          : assetQuickReadDownload(request, ctx)
      }
      if (url.pathname === '/api' || url.pathname.startsWith('/api/'))
        return reply(
          410,
          preferEnglish(request)
            ? 'Soda Terminal runs locally in your browser and does not serve online calculation APIs.'
            : '此站仅提供本机计算，不提供或转发在线计算 API。',
        )
      if (url.pathname === '/_soda/usage') {
        if (
          env.SODA_USAGE_STATISTICS !== 'enabled' ||
          typeof env.SODA_RELEASE_ID !== 'string' ||
          !/^[A-Za-z0-9._-]{8,80}$/u.test(env.SODA_RELEASE_ID ?? '') ||
          !usageOrigins.has(env.SODA_PUBLIC_ORIGIN) ||
          !usageOrigins.has(url.origin)
        )
          return reply(404, 'Not found')
        if (request.method !== 'POST') return reply(405, 'Method not allowed', { allow: 'POST' })
        if (request.url.includes('?')) return reply(400, 'Invalid usage event')
        const site = request.headers.get('sec-fetch-site')
        if (
          request.headers.get('origin') !== url.origin ||
          (site !== null && site !== 'same-origin')
        )
          return reply(403, 'Forbidden')
        if (
          !/^application\/json(?:\s*;\s*charset=utf-8)?$/iu.test(
            request.headers.get('content-type') ?? '',
          )
        )
          return reply(400, 'Invalid usage event')
        const limited = sourceLimit(request, 'usage')
        if (limited) return limited
        const time = now()
        if (time < usageWindowStart || time - usageWindowStart >= 60_000) {
          usageWindowStart = time
          usageLogs = 0
        }
        // These bounds apply to this isolate only, never a global abuse or quota guarantee.
        if (usageActive >= usageConcurrency || usageLogs >= usageLogsPerMinute)
          return reply(429, 'Usage collection busy', {
            'retry-after': '60',
            'x-soda-limit': 'usage',
          })
        usageActive += 1
        try {
          const body = await readUsageBody(request, usageTimeoutMs)
          if (body.status) return reply(body.status, 'Invalid usage event')
          const record = usageRecord(body.payload, env.SODA_RELEASE_ID)
          if (!record) return reply(400, 'Invalid usage event')
          if (record.status) return reply(record.status, 'Usage release mismatch')
          if (usageLogs >= usageLogsPerMinute)
            return reply(429, 'Usage collection busy', {
              'retry-after': '60',
              'x-soda-limit': 'usage',
            })
          usageLogs += 1
          usageLogger(record)
          return reply(204, null)
        } catch {
          return reply(204, null)
        } finally {
          usageActive -= 1
        }
      }
      if (url.pathname === '/_soda/sponsor/claim' || url.pathname === '/_soda/sponsor/operations') {
        const site = request.headers.get('sec-fetch-site')
        if ((site && site !== 'same-origin') || url.search) return reply(403, 'Forbidden')
        const category = url.pathname.endsWith('/claim') ? 'claim' : 'operations'
        const limited = sourceLimit(request, category)
        return limited ?? sponsorClaims(request, env)
      }
      if (url.pathname === '/_soda/scan-feedback') {
        if (request.method === 'POST' && env.SODA_SCAN_FEEDBACK === 'enabled') {
          const limited = sourceLimit(request, 'feedback')
          if (limited) return limited
        }
        return feedbackReceiver(request, env)
      }
      // Retired bookmark only. All application HTML comes from the regular root.
      if (url.pathname === '/_soda/start') {
        if (!['GET', 'HEAD'].includes(request.method))
          return reply(405, 'Method not allowed', { allow: 'GET, HEAD' })
        return reply(302, null, { location: '/', 'x-robots-tag': 'noindex' })
      }
      if (url.pathname === '/_soda/health') {
        if (!['GET', 'HEAD'].includes(request.method)) return reply(405, 'Method not allowed')
        return reply(
          200,
          request.method === 'HEAD'
            ? null
            : JSON.stringify({
                status: 'edge_ready',
                runtime: 'cloudflare-static/v1',
                releaseId: env.SODA_RELEASE_ID ?? 'unbound',
                calculationApi: 'disabled',
                checks: ['edge_router_only'],
              }),
          { 'content-type': 'application/json; charset=utf-8' },
        )
      }
      if (url.pathname.startsWith('/_soda/') || reserved(url.pathname))
        return reply(404, 'Not found')
      if (!['GET', 'HEAD'].includes(request.method))
        return reply(405, 'Method not allowed', { allow: 'GET, HEAD' })
      const englishRoute = matchEnglishRoute(url.pathname)
      if (englishRoute) {
        const lang = url.searchParams.get('lang') ?? url.searchParams.get('locale')
        if (/^en(?:$|[-_])/iu.test(lang?.trim() ?? ''))
          return englishEntry(request, env.ASSETS, englishRoute)
      }
      const chineseSubRoute = matchChineseSubRoute(url.pathname)
      if (chineseSubRoute) return chineseSubRouteEntry(request, env.ASSETS, chineseSubRoute)
      if (url.pathname !== '/official-catalog-cache') return env.ASSETS.fetch(request)
      const en = preferEnglish(request)
      const site = request.headers.get('sec-fetch-site')
      if (site && site !== 'same-origin') return reply(403, 'Forbidden')
      if (url.searchParams.has('card')) {
        const cards = url.searchParams.getAll('card')
        if (request.method !== 'GET' || url.searchParams.has('source') || !validPreviewGroup(cards))
          return reply(400, 'Invalid preview group')
        const limited = sourceLimit(request, 'image', cards.length)
        if (limited) return limited
        if (active >= concurrency)
          return reply(429, 'Busy', { 'retry-after': '1', 'x-soda-limit': 'concurrency' })
        active++
        try {
          return await previewGroup(cards, fetcher, request.signal)
        } finally {
          active--
        }
      }
      const values = url.searchParams.getAll('source')
      if (values.length !== 1 || values[0].length > 4096)
        return reply(400, en ? 'Invalid asset parameter' : '素材参数无效')
      let remote
      try {
        remote = new URL(values[0])
      } catch {
        return reply(400, en ? 'Invalid asset URL' : '素材地址无效')
      }
      const isHero = values[0] === hero.url
      if (!isHero && !allowedImage(remote, values[0]))
        return reply(403, en ? 'Asset URL is not allowed' : '素材地址不在允许范围内')
      const limited = sourceLimit(request, 'image')
      if (limited) return limited
      if (isHero && heroBytes) return imageResponse(request.method, heroBytes, 'image/png', true)
      if (active >= concurrency)
        return reply(429, en ? 'Asset cache is busy' : '素材请求繁忙', {
          'retry-after': '1',
          'x-soda-limit': 'concurrency',
        })
      const rejectedImage = () => unavailable(request.method, en, false)
      active += 1
      try {
        const signal = AbortSignal.any([request.signal, AbortSignal.timeout(timeoutMs)])
        let upstream
        for (let hop = 0; hop <= 3; hop += 1) {
          upstream = await fetcher(remote.href, { redirect: 'manual', signal })
          if (![301, 302, 303, 307, 308].includes(upstream.status)) break
          const location = upstream.headers.get('location')
          await upstream.body?.cancel()
          if (isHero || reviewedImageUrls.has(remote.href)) return rejectedImage()
          if (!location || hop === 3) return rejectedImage()
          if (!URL.canParse(location, remote)) return rejectedImage()
          remote = new URL(location, remote)
          if (!allowedImage(remote)) return rejectedImage()
        }
        // Preserve the existing failure envelope for old tabs. A source
        // throttle goes through the same cooldown as our own image limits.
        if (!upstream.ok) {
          await upstream.body?.cancel()
          const status = upstream.status
          if (status === 429) {
            const raw = upstream.headers.get('retry-after') ?? ''
            const seconds = /^\d+$/u.test(raw)
              ? Number(raw)
              : Math.ceil((Date.parse(raw) - Date.now()) / 1000)
            return reply(429, request.method === 'HEAD' ? null : 'Busy', {
              'retry-after': String(Number.isSafeInteger(seconds) && seconds > 0 ? seconds : 1),
              'x-soda-limit': 'upstream',
            })
          }
          if (status >= 400 && status < 500 && status !== 408 && status !== 425)
            return rejectedImage()
          return unavailable(request.method, en)
        }
        const mime = (upstream.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase()
        if (!/^image\/(?:png|jpeg|webp|gif|avif|svg\+xml|x-icon)$/u.test(mime)) {
          await upstream.body?.cancel()
          return rejectedImage()
        }
        if (isHero && (upstream.status !== 200 || mime !== 'image/png')) {
          await upstream.body?.cancel()
          return rejectedImage()
        }
        const length = Number(upstream.headers.get('content-length'))
        if (Number.isFinite(length) && length > byteLimit) {
          await upstream.body?.cancel()
          return rejectedImage()
        }
        const chunks = []
        let size = 0
        if (upstream.body) {
          const reader = upstream.body.getReader()
          try {
            while (true) {
              const { done, value } = await reader.read()
              if (done) break
              size += value.byteLength
              if (size > byteLimit || (isHero && size > hero.bytes)) {
                await reader.cancel()
                return rejectedImage()
              }
              chunks.push(value)
            }
          } finally {
            reader.releaseLock()
          }
        }
        if (size === 0) return rejectedImage()
        const bytes = new Uint8Array(size)
        let offset = 0
        for (const chunk of chunks) {
          bytes.set(chunk, offset)
          offset += chunk.byteLength
        }
        if (isHero) {
          if (size !== hero.bytes) return rejectedImage()
          const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))
          const hex = Array.from(digest, (value) => value.toString(16).padStart(2, '0')).join('')
          if (hex !== hero.sha256) return rejectedImage()
          heroBytes = bytes
        }
        return imageResponse(request.method, bytes, mime, isHero)
      } catch {
        return unavailable(request.method, en)
      } finally {
        active -= 1
      }
    },
  }
}
export default createEdge()
