import { playRadio } from './radio.mjs'
/** Cloudflare edge only. No solver, player storage, or Railway fallback. */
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
function unavailable(method = 'GET') {
  // Existing image client understands this envelope and retains its retry/fallback UI.
  return reply(200, method === 'HEAD' ? null : '官方图鉴素材暂时无法获取', {
    'x-soda-asset-error': 'upstream-unavailable',
    'x-soda-upstream-status': '502',
  })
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
// Only explicit English entries need a different shell. Keep the unqualified
// index byte-identical to the digest used for offline installation.
async function englishEntry(request, assets, pathname) {
  const headers = new Headers(request.headers)
  for (const key of ['if-none-match', 'if-modified-since', 'range', 'if-range']) headers.delete(key)
  const base = await assets.fetch(new Request(new URL('/', request.url), { headers }))
  if (base.status !== 200 || !base.headers.get('content-type')?.includes('text/html'))
    return request.method === 'HEAD' ? new Response(null, base) : base

  const team = pathname === '/loadouts/team'
  const title = team
    ? 'ZZZ Team Loadouts and Drive Discs | Soda Terminal'
    : 'Zenless Zone Zero Team and Drive Disc Planner | Soda Terminal'
  const description =
    'Plan Zenless Zone Zero teams with your own Agents and Drive Discs. Compare builds, save a team and gear the next one without reusing its Discs.'
  // Do not reflect tracking parameters, hostnames, roster or account details.
  const page = team ? 'https://sodaterminal.com/loadouts/team' : 'https://sodaterminal.com/'
  const html = (await base.text())
    .replace('<html lang="zh-CN">', '<html lang="en">')
    .replace(/<title>[^<]*<\/title>/u, `<title>${title}</title>`)
    .replace(
      /<meta name="description"[^>]*>/u,
      `<meta name="description" content="${description}" />`,
    )
    .replace(
      /<noscript>[\s\S]*?<\/noscript>/u,
      '<noscript>Enable JavaScript to use the planner, or <a href="/en/two-teams/">see two ZZZ teams built from 36 Drive Discs</a>.</noscript>',
    )
    .replace(
      '</head>',
      `<link rel="canonical" href="${page}?lang=en" />
      <link rel="alternate" hreflang="zh-CN" href="${page}" />
      <link rel="alternate" hreflang="en" href="${page}?lang=en" />
      <meta property="og:locale" content="en_US" />
      <meta property="og:url" content="${page}?lang=en" />
      <meta property="og:title" content="${title}" />
      <meta property="og:description" content="${description}" />
    </head>`,
    )
  const output = new Headers(base.headers)
  for (const key of [
    'etag',
    'last-modified',
    'content-length',
    'content-encoding',
    'content-range',
  ])
    output.delete(key)
  output.set('content-language', 'en')
  output.set('cache-control', 'no-cache')
  return new Response(request.method === 'HEAD' ? null : html, { headers: output })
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
  function sourceLimit(request, category) {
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
      count >= sourceLimits[category] ||
      (!sourceRequests.has(key) && sourceRequests.size >= sourceMaxEntries)
    )
      return reply(429, '请求过于频繁，请稍后重试。', {
        'retry-after': String(Math.max(1, Math.ceil((sourceWindowStart + 60_000 - time) / 1000))),
      })
    sourceRequests.set(key, count + 1)
    return null
  }
  // Per-isolate bound, NOT a global rate limit. At most 4 buffered images in this isolate.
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
  const installerDownload = createInstallerDownload({ fetcher })
  const assetQuickReadDownload = createAssetQuickReadInstallerDownload({ fetcher })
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
        return reply(410, '此站仅提供本机计算，不提供或转发在线计算 API。')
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
          return reply(429, 'Usage collection busy', { 'retry-after': '60' })
        usageActive += 1
        try {
          const body = await readUsageBody(request, usageTimeoutMs)
          if (body.status) return reply(body.status, 'Invalid usage event')
          const record = usageRecord(body.payload, env.SODA_RELEASE_ID)
          if (!record) return reply(400, 'Invalid usage event')
          if (record.status) return reply(record.status, 'Usage release mismatch')
          if (usageLogs >= usageLogsPerMinute)
            return reply(429, 'Usage collection busy', { 'retry-after': '60' })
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
      if (url.pathname === '/' || url.pathname === '/loadouts/team') {
        const lang = url.searchParams.get('lang') ?? url.searchParams.get('locale')
        if (/^en(?:$|[-_])/iu.test(lang?.trim() ?? ''))
          return englishEntry(request, env.ASSETS, url.pathname)
      }
      if (url.pathname !== '/official-catalog-cache') return env.ASSETS.fetch(request)
      const site = request.headers.get('sec-fetch-site')
      if (site && site !== 'same-origin') return reply(403, 'Forbidden')
      const values = url.searchParams.getAll('source')
      if (values.length !== 1 || values[0].length > 4096) return reply(400, '素材参数无效')
      let remote
      try {
        remote = new URL(values[0])
      } catch {
        return reply(400, '素材地址无效')
      }
      if (!allowedImage(remote, values[0])) return reply(403, '素材地址不在允许范围内')
      const limited = sourceLimit(request, 'image')
      if (limited) return limited
      if (active >= concurrency) return reply(429, '素材请求繁忙', { 'retry-after': '1' })
      active += 1
      try {
        const signal = AbortSignal.any([request.signal, AbortSignal.timeout(timeoutMs)])
        let upstream
        for (let hop = 0; hop <= 3; hop += 1) {
          upstream = await fetcher(remote.href, { redirect: 'manual', signal })
          if (![301, 302, 303, 307, 308].includes(upstream.status)) break
          const location = upstream.headers.get('location')
          await upstream.body?.cancel()
          if (reviewedImageUrls.has(remote.href)) return unavailable(request.method)
          if (!location || hop === 3) return unavailable(request.method)
          remote = new URL(location, remote)
          if (!allowedImage(remote)) return unavailable(request.method)
        }
        const mime = (upstream.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase()
        if (!upstream.ok || !/^image\/(?:png|jpeg|webp|gif|avif|svg\+xml|x-icon)$/u.test(mime)) {
          await upstream.body?.cancel()
          return unavailable(request.method)
        }
        const length = Number(upstream.headers.get('content-length'))
        if (Number.isFinite(length) && length > byteLimit) {
          await upstream.body?.cancel()
          return unavailable(request.method)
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
              if (size > byteLimit) {
                await reader.cancel()
                return unavailable(request.method)
              }
              chunks.push(value)
            }
          } finally {
            reader.releaseLock()
          }
        }
        if (size === 0) return unavailable(request.method)
        const bytes = new Uint8Array(size)
        let offset = 0
        for (const chunk of chunks) {
          bytes.set(chunk, offset)
          offset += chunk.byteLength
        }
        return new Response(request.method === 'HEAD' ? null : bytes, {
          headers: {
            'content-type': mime,
            'content-length': String(size),
            'cache-control': 'private, max-age=0, must-revalidate',
            'content-security-policy': 'sandbox',
            'cross-origin-resource-policy': 'same-origin',
            'x-content-type-options': 'nosniff',
            'referrer-policy': 'no-referrer',
          },
        })
      } catch {
        return unavailable(request.method)
      } finally {
        active -= 1
      }
    },
  }
}
export default createEdge()
