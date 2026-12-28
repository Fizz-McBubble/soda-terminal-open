import hero from '../../src/assets/home-hero.json' with { type: 'json' }
import radioTracks from '../../src/assets/terminal-radio.json' with { type: 'json' }
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import previews from '../../src/assets/agent-card-previews.json' with { type: 'json' }
import { createEdge, downloadRequestBudgetPerMinute } from './edge.mjs'
import scannerRelease from '../../public/downloads/scanner-installer-release.v1.json' with { type: 'json' }
import {
  assetQuickReadInstallerRelease,
  assetQuickReadInstallerPath,
} from './asset-quick-read-release.mjs'
import { installerChunkSize } from './installer-chunk-cache.mjs'
import { createInstallerDownload } from './scanner-installer.mjs'
import { installerMirrorRelease } from './installer-mirrors.mjs'

const origin = 'https://sodaterminal.com'

test('home artwork accepts one exact URL, rejects redirects and never caches unverified bytes', async () => {
  const image = (source) =>
    new Request(origin + '/official-catalog-cache?source=' + encodeURIComponent(source))
  const seen = []
  const edge = createEdge({
    fetcher: async (url, init) => {
      seen.push({ url, redirect: init.redirect, headers: init.headers })
      if (seen.length === 1)
        return Response.redirect('https://fastcdn.hoyoverse.com/content-v2/nap/example.png')
      const size = seen.length === 2 ? hero.bytes - 1 : hero.bytes
      return new Response(new Uint8Array(size), {
        headers: { 'content-type': seen.length === 3 ? 'image/webp' : 'image/png' },
      })
    },
  })
  for (const source of [
    hero.url + '?t=1',
    hero.url + '#x',
    hero.url.replace('/nap/', '/nap/./'),
    hero.url.replace('.png', '2.png'),
  ]) {
    assert.equal((await edge.fetch(image(source), env)).status, 403)
  }
  assert.equal(seen.length, 0)
  for (let count = 1; count <= 4; count++) {
    const response = await edge.fetch(image(hero.url), env)
    assert.equal(response.headers.get('x-soda-asset-retry'), 'no')
    assert.match(response.headers.get('cache-control'), /no-store/)
    assert.equal(seen.length, count)
    assert.deepEqual(seen.at(-1), { url: hero.url, redirect: 'manual', headers: undefined })
  }
})

test('redirects a retired start bookmark to the root without forwarding input or serving a second document', async () => {
  const edge = createEdge()
  const env = { ASSETS: { fetch: () => assert.fail('unexpected second HTML handler') } }
  for (const method of ['GET', 'HEAD']) {
    const response = await edge.fetch(
      new Request(origin + '/_soda/start?next=//other.example', { method }),
      env,
    )
    assert.equal(response.status, 302)
    assert.equal(response.headers.get('location'), '/')
    assert.equal(response.headers.get('cache-control'), 'no-store')
    assert.equal(response.headers.get('x-robots-tag'), 'noindex')
    assert.equal(await response.text(), '')
  }
  assert.equal(
    (await edge.fetch(new Request(origin + '/_soda/start', { method: 'POST' }), env)).status,
    405,
  )
  assert.equal((await edge.fetch(new Request(origin + '/_soda/start/more'), env)).status, 404)
})

test('serves English metadata at both explicit entry points and preserves the offline index', async () => {
  const index = await readFile(new URL('../../index.html', import.meta.url), 'utf8')
  const edge = createEdge()
  const hits = []
  const env = {
    ASSETS: {
      fetch: async (request) => {
        hits.push(request)
        return new Response(index, {
          headers: {
            'content-type': 'text/html',
            etag: '"base"',
            'content-length': '10',
            'content-security-policy': "default-src 'self'",
          },
        })
      },
    },
  }
  for (const [path, query] of [
    ['/', '?lang=en&from=MY_TEST'],
    ['/loadouts/team', '?locale=en_GB'],
  ]) {
    const request = new Request(origin + path + query, {
      headers: { 'if-none-match': '"base"', range: 'bytes=0-9' },
    })
    const response = await edge.fetch(request, env)
    assert.equal(response.status, 200)
    assert.equal(hits.at(-1).url, origin + '/')
    assert.equal(hits.at(-1).headers.get('if-none-match'), null)
    assert.equal(hits.at(-1).headers.get('range'), null)
    assert.equal(response.headers.get('content-language'), 'en')
    assert.equal(response.headers.get('content-security-policy'), "default-src 'self'")
    assert.equal(response.headers.get('etag'), null)
    assert.equal(response.headers.get('content-length'), null)
    const html = await response.text()
    assert.ok(html.includes('<html lang="en">'))
    assert.ok(html.includes('<link rel="canonical" href="' + origin + path + '?lang=en"'))
    assert.ok(html.includes('<meta name="description" content="Plan Zenless Zone Zero'))
    assert.ok(html.includes('property="og:title"'))
    assert.ok(html.includes('href="/en/two-teams/"'))
    assert.ok(!html.includes('MY_TEST'))
    assert.match(html, path === '/' ? /<title>Zenless Zone Zero/ : /<title>ZZZ Team Loadouts/)
    const head = await edge.fetch(new Request(request, { method: 'HEAD' }), env)
    assert.equal(head.headers.get('content-language'), 'en')
    assert.equal(head.body, null)
  }
  for (const path of ['/', '/?lang=zh&locale=en', '/?lang=english', '/en/two-teams/?lang=en']) {
    const response = await edge.fetch(new Request(origin + path), env)
    assert.equal(await response.text(), index)
    assert.equal(hits.at(-1).url, origin + path)
    assert.equal(response.headers.get('etag'), '"base"')
  }
  const zhSub = await edge.fetch(new Request(origin + '/development/agent-sunbringer'), env)
  assert.equal(zhSub.status, 200)
  assert.equal(zhSub.headers.get('content-language'), 'zh-CN')
  const zhSubHtml = await zhSub.text()
  assert.match(zhSubHtml, /<title>代理人养成与达标毕业参考 · Soda Terminal<\/title>/)
  assert.ok(
    zhSubHtml.includes(
      '<link rel="canonical" href="' + origin + '/development/agent-sunbringer" />',
    ),
  )
  assert.equal(
    (await edge.fetch(new Request(origin + '/?lang=en', { method: 'POST' }), env)).status,
    405,
  )
})

test('edge forwards waitUntil for both pinned published installer chunk caches and keeps unpublished candidates closed', async (t) => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'caches')
  const entries = new Map(),
    pending = []
  const ctx = {
    waitUntil(p) {
      pending.push(p)
    },
  }
  Object.defineProperty(globalThis, 'caches', {
    configurable: true,
    value: {
      default: {
        async match(key) {
          return entries.get(key.url)?.clone()
        },
        async put(key, response) {
          assert.equal(response.status, 200)
          entries.set(key.url, new Response(await response.arrayBuffer(), response))
        },
      },
    },
  })
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'caches', previous)
    else delete globalThis.caches
  })
  for (const [path, release] of [
    ['/downloads/Soda-Scanner-Setup.exe', scannerRelease],
    [assetQuickReadInstallerPath, assetQuickReadInstallerRelease],
  ]) {
    const calls = []
    const start = Math.floor((release.size - 1) / installerChunkSize) * installerChunkSize
    const data = new Uint8Array(release.size - start)
    const mirror = installerMirrorRelease(release)
    const primary =
      release.assetUrl ??
      `https://github.com/${release.repo}/releases/download/${release.releaseTag}/${release.fileName}`
    const fetcher = async (target) => {
      calls.push(target)
      if (target !== primary) return new Response(null, { status: 503 })
      return new Response(data, {
        status: 206,
        headers: {
          'content-length': String(data.length),
          'content-range': `bytes ${start}-${release.size - 1}/${release.size}`,
          'content-type': 'application/octet-stream',
        },
      })
    }
    let edge = createEdge({ fetcher })
    const download = () =>
      edge.fetch(
        new Request(origin + path, {
          headers: {
            range: `bytes=${start}-${release.size - 1}`,
            'if-range': `"${release.sha256}"`,
          },
        }),
        env,
        ctx,
      )
    assert.ok(mirror)
    const slot = start / installerChunkSize
    const published = mirror.chunks[slot]
    assert.match(published, /^[a-f0-9]{64}$/)
    const previousEntries = entries.size
    // A size-correct synthetic response must fail against the real package.
    assert.equal((await download()).status, 503)
    await Promise.all(pending)
    assert.equal(entries.size, previousEntries)
    assert.deepEqual(calls, [...mirror.sources.map(({ url }) => url), primary])
    calls.length = 0
    // Use a known test digest for the positive path in this isolated test process.
    // A new edge also starts with fresh mirror availability.
    mirror.chunks[slot] = createHash('sha256').update(data).digest('hex')
    t.after(() => {
      mirror.chunks[slot] = published
    })
    edge = createEdge({ fetcher })
    for (let n = 0; n < 2; n++) {
      const response = await download()
      if (n === 1) assert.equal(response.headers.get('x-soda-download-source'), 'verified-cache')
      assert.equal(response.status, 206)
      assert.equal((await response.arrayBuffer()).byteLength, data.length)
      await Promise.all(pending)
    }
    assert.deepEqual(calls, [...(mirror?.sources.map(({ url }) => url) ?? []), primary])
  }
  assert.equal(entries.size, 2)

  let candidateCalls = 0
  const unpublishedScanner = createInstallerDownload({
    fetcher: async () => {
      candidateCalls += 1
      throw new Error('unpublished candidate must fail before upstream fetch')
    },
    manifest: { ...scannerRelease, releaseState: 'not_published' },
  })
  const unavailable = await unpublishedScanner(
    new Request(`${origin}/downloads/Soda-Scanner-Setup.exe`, {
      headers: { range: 'bytes=0-0' },
    }),
    ctx,
  )
  assert.equal(unavailable.status, 503)
  assert.equal(candidateCalls, 0)
})
const env = {
  SODA_USAGE_STATISTICS: 'enabled',
  SODA_PUBLIC_ORIGIN: origin,
  SODA_RELEASE_ID: 'usage-test-release',
  ASSETS: {
    fetch: () => {
      throw new Error('usage must not reach assets')
    },
  },
}
const page = { schema: 1, event: 'page_view', category: 'home', release: env.SODA_RELEASE_ID }
function request(payload = page, init = {}, path = '/_soda/usage') {
  return new Request(`${origin}${path}`, {
    method: 'POST',
    ...init,
    headers: {
      origin,
      'content-type': 'application/json',
      'sec-fetch-site': 'same-origin',
      ...init.headers,
    },
    body: init.body ?? JSON.stringify(payload),
  })
}
function fixture(options = {}) {
  const logs = []
  const edge = createEdge({
    usageLogger: (record) => logs.push(record),
    fetcher: () => {
      throw new Error('usage must not make network calls')
    },
    ...options,
  })
  return { edge, logs }
}

test('both approved entry points collect only same-origin requests with either production binding', async () => {
  const { edge, logs } = fixture()
  const approved = [origin, 'https://sodaterminal.com']
  for (const configured of approved) {
    for (const entry of approved) {
      const req = new Request(`${entry}/_soda/usage`, {
        method: 'POST',
        headers: {
          origin: entry,
          'content-type': 'application/json',
          'sec-fetch-site': 'same-origin',
        },
        body: JSON.stringify(page),
      })
      const response = await edge.fetch(req, { ...env, SODA_PUBLIC_ORIGIN: configured })
      assert.equal(response.status, 204)
      assert.equal(response.headers.get('access-control-allow-origin'), null)
      const foreign = new Request(`${entry}/_soda/usage`, {
        method: 'POST',
        headers: {
          origin: approved.find((value) => value !== entry),
          'content-type': 'application/json',
        },
        body: JSON.stringify(page),
      })
      assert.equal(
        (await edge.fetch(foreign, { ...env, SODA_PUBLIC_ORIGIN: configured })).status,
        403,
      )
      assert.equal(foreign.bodyUsed, false)
    }
  }
  assert.equal(logs.length, 4)
})

test('disabled, unbound and nonproduction collectors return 404 without reading bodies', async () => {
  const { edge, logs } = fixture()
  for (const overrides of [
    { SODA_USAGE_STATISTICS: undefined },
    { SODA_USAGE_STATISTICS: 'true' },
    { SODA_RELEASE_ID: undefined },
    { SODA_RELEASE_ID: 'invalid private release!' },
    { SODA_RELEASE_ID: ['usage-test-release'] },
    { SODA_PUBLIC_ORIGIN: undefined },
    { SODA_PUBLIC_ORIGIN: `${origin}/` },
    { SODA_PUBLIC_ORIGIN: 'https://preview.invalid' },
    { SODA_PUBLIC_ORIGIN: 'https://app.sodaterminal.workers.dev' },
  ]) {
    const req = request()
    assert.equal((await edge.fetch(req, { ...env, ...overrides })).status, 404)
    assert.equal(req.bodyUsed, false)
  }
  for (const host of [
    'http://127.0.0.1:8787',
    'https://preview.invalid',
    'http://app.sodaterminal.workers.dev',
    'https://app.sodaterminal.workers.dev',
    'http://sodaterminal.com',
    'https://sodaterminal.com.evil.invalid',
  ]) {
    const req = new Request(`${host}/_soda/usage`, request())
    assert.equal((await edge.fetch(req, env)).status, 404)
    assert.equal(req.bodyUsed, false)
  }
  assert.deepEqual(logs, [])
})

test('accepts only finite page/operation/performance categories and reconstructs logs', async () => {
  const { edge, logs } = fixture()
  const accepted = [
    ...['home', 'assets', 'development', 'loadouts', 'warehouse', 'scanner', 'help'].map(
      (category) => ({ schema: 1, event: 'page_view', category }),
    ),
    ...['scanner_connection', 'disc_import', 'team_loadout', 'plan_save'].flatMap((category) =>
      ['success', 'failure', 'cancelled', 'incomplete'].map((outcome) => ({
        schema: 1,
        event: 'operation',
        category,
        outcome,
        durationMs: 100,
      })),
    ),
    { schema: 1, event: 'performance', category: 'startup', durationMs: 0 },
    { schema: 1, event: 'performance', category: 'startup', durationMs: 3_600_000 },
  ].map((payload) => ({ ...payload, release: env.SODA_RELEASE_ID }))
  for (const payload of accepted) {
    const response = await edge.fetch(request(payload), env)
    assert.equal(response.status, 204)
    assert.equal(await response.text(), '')
    assert.equal(response.headers.get('cache-control'), 'no-store')
    assert.equal(response.headers.get('access-control-allow-origin'), null)
  }
  assert.deepEqual(
    logs,
    accepted.map((payload) => ({
      dataset: 'soda_usage',
      ...payload,
      release: env.SODA_RELEASE_ID,
    })),
  )
})

test('rejects queries, methods, cross-origin and malformed media types before reading', async () => {
  const { edge, logs } = fixture()
  for (const path of ['/_soda/usage?account=private', '/_soda/usage?']) {
    const req = request(page, {}, path)
    assert.equal((await edge.fetch(req, env)).status, 400)
    assert.equal(req.bodyUsed, false)
  }
  for (const method of ['GET', 'HEAD', 'OPTIONS', 'PUT', 'DELETE']) {
    const req = new Request(`${origin}/_soda/usage`, { method })
    const response = await edge.fetch(req, env)
    assert.equal(response.status, 405)
    assert.equal(response.headers.get('allow'), 'POST')
  }
  for (const headers of [
    { origin: 'https://evil.invalid' },
    { origin: `${origin}/` },
    { origin: 'null' },
    { 'sec-fetch-site': 'same-site' },
    { 'sec-fetch-site': 'cross-site' },
    { 'sec-fetch-site': 'none' },
  ]) {
    const req = request(page, { headers })
    assert.equal((await edge.fetch(req, env)).status, 403)
    assert.equal(req.bodyUsed, false)
  }
  const missingOrigin = request()
  missingOrigin.headers.delete('origin')
  assert.equal((await edge.fetch(missingOrigin, env)).status, 403)
  for (const type of ['text/plain', 'application/jsonp', 'application/json; charset=latin1']) {
    const req = request(page, { headers: { 'content-type': type } })
    assert.equal((await edge.fetch(req, env)).status, 400)
    assert.equal(req.bodyUsed, false)
  }
  assert.deepEqual(logs, [])
  const nonBrowser = request(page, {
    headers: { 'content-type': 'application/json; charset=utf-8' },
  })
  nonBrowser.headers.delete('sec-fetch-site')
  assert.equal((await edge.fetch(nonBrowser, env)).status, 204)
})

test('rejects unknown fields, malformed JSON, category mixing and invalid durations without logging', async () => {
  const { edge, logs } = fixture()
  const operation = {
    schema: 1,
    event: 'operation',
    category: 'plan_save',
    outcome: 'success',
    durationMs: 100,
    release: env.SODA_RELEASE_ID,
  }
  const invalid = [
    null,
    [],
    'home',
    1,
    {},
    { ...page, schema: 2 },
    { ...page, schema: '1' },
    ...['account', 'url', 'query', 'dataset', '__proto__', 'error'].map((key) =>
      Object.fromEntries([...Object.entries(page), [key, 'private-value']]),
    ),
    { ...page, category: 'plan_save' },
    { ...page, outcome: 'success' },
    { ...page, durationMs: 0 },
    { ...operation, event: 'identify' },
    { ...operation, category: 'home' },
    { ...operation, outcome: 'private-error' },
    { ...operation, outcome: null },
    { schema: 1, event: 'operation', category: 'plan_save' },
    { schema: 1, event: 'operation', category: 'plan_save', outcome: 'success' },
    ...[-1, 3_600_001, 0.5, '100', null, true].map((durationMs) => ({ ...operation, durationMs })),
    { schema: 1, event: 'performance', category: 'startup' },
    { schema: 1, event: 'performance', category: 'home', durationMs: 100 },
    { schema: 1, event: 'performance', category: 'startup', durationMs: 100, outcome: 'success' },
  ].map((payload) =>
    payload && typeof payload === 'object' && !Array.isArray(payload)
      ? { release: env.SODA_RELEASE_ID, ...payload }
      : payload,
  )
  for (const payload of invalid)
    assert.equal((await edge.fetch(request(payload), env)).status, 400, JSON.stringify(payload))
  for (const body of ['not JSON', '{', new Uint8Array([0xff])])
    assert.equal((await edge.fetch(request(page, { body }), env)).status, 400)
  assert.deepEqual(logs, [])
})

test('missing/invalid client releases are rejected and old tabs return 409 without logging', async () => {
  const { edge, logs } = fixture()
  const missing = { ...page }
  delete missing.release
  assert.equal((await edge.fetch(request(missing), env)).status, 400)
  for (const release of ['', 'short', 'invalid private release!', null, 1, ['usage-test-release']])
    assert.equal((await edge.fetch(request({ ...page, release }), env)).status, 400)
  const response = await edge.fetch(request({ ...page, release: 'previous-valid-release' }), env)
  assert.equal(response.status, 409)
  assert.equal(response.headers.get('cache-control'), 'no-store')
  assert.deepEqual(logs, [])
})

test('512 byte body boundary applies to actual stream bytes and content length', async () => {
  const { edge, logs } = fixture()
  const padded = JSON.stringify(page).padEnd(512, ' ')
  assert.equal((await edge.fetch(request(page, { body: padded }), env)).status, 204)
  for (const body of [padded + ' ', JSON.stringify(page) + '汉'.repeat(200)])
    assert.equal((await edge.fetch(request(page, { body }), env)).status, 413)
  const oversizedLength = request(page, { headers: { 'content-length': '513' } })
  assert.equal((await edge.fetch(oversizedLength, env)).status, 413)
  assert.equal(oversizedLength.bodyUsed, false)
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(new Uint8Array(300).fill(32))
      controller.enqueue(new Uint8Array(300).fill(32))
      controller.close()
    },
  })
  assert.equal((await edge.fetch(request(page, { body: stream, duplex: 'half' }), env)).status, 413)
  assert.equal(logs.length, 1)
})

test('slow body times out, releases its slot and never logs its body or error', async () => {
  const { edge, logs } = fixture({ usageTimeoutMs: 15, usageConcurrency: 1 })
  const stream = new ReadableStream({ cancel: () => new Promise(() => {}) })
  const first = edge.fetch(request(page, { body: stream, duplex: 'half' }), env)
  assert.equal((await edge.fetch(request(), env)).status, 429)
  assert.equal((await first).status, 400)
  assert.equal((await edge.fetch(request(), env)).status, 204)
  assert.equal(logs.length, 1)
})

test('per-isolate log window is bounded and resets; inflight requests cannot exceed it', async () => {
  let time = 0
  const { edge, logs } = fixture({ usageLogsPerMinute: 2, now: () => time })
  const results = await Promise.all(Array.from({ length: 4 }, () => edge.fetch(request(), env)))
  assert.deepEqual(results.map((response) => response.status).sort(), [204, 204, 429, 429])
  assert.equal(logs.length, 2)
  assert.equal((await edge.fetch(request(), env)).status, 429)
  time = 60_000
  assert.equal((await edge.fetch(request(), env)).status, 204)
  assert.equal(logs.length, 3)
})

test('old computation APIs remain 410 with collection enabled and no body consumption', async () => {
  const { edge, logs } = fixture()
  const req = request({ account: 'private' }, {}, '/api/calculation/tasks')
  assert.equal((await edge.fetch(req, env)).status, 410)
  assert.equal(req.bodyUsed, false)
  assert.deepEqual(logs, [])
  for (const path of ['/_soda/usage/', '/_soda/%75sage', '/_soda/other'])
    assert.equal((await edge.fetch(request(page, {}, path), env)).status, 404)
})

test('scan-feedback edge route integrates before generic /_soda 404 and preserves existing routes', async () => {
  const store = new Map()
  const fakeKv = {
    async get(key) {
      return store.get(key) ?? null
    },
    async put(key, value) {
      store.set(key, value)
    },
  }

  const { edge } = fixture({ feedbackStore: fakeKv })
  const feedbackReport = {
    schema: 1,
    reportId: '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d',
    release: env.SODA_RELEASE_ID,
    outcome: 'failed',
    stage: 'ocr',
    code: 'ocr_worker_failed',
    versions: {
      helper: '1.0.49',
      protocol: '1',
      scanner: 'ZZZ-Scanner.Next-1.0.49-soda-r1',
      runtime: 'soda-scanner-windows-x64-v1',
      ocr: 'PP-OCRv6',
    },
    counts: { processed: 5, total: 100 },
    durationMs: 12000,
    environment: { browser: 'chrome', captureMode: 'dxgi' },
    evidence: { attempts: 1, firstMissingRoi: 'subStat1' },
  }

  const feedbackEnv = {
    ...env,
    SODA_SCAN_FEEDBACK: 'enabled',
    SODA_SCAN_FEEDBACK_STORE: fakeKv,
  }

  // 1. Success through edge route
  const feedbackReq = new Request(`${origin}/_soda/scan-feedback`, {
    method: 'POST',
    headers: {
      origin,
      'content-type': 'application/json',
      'sec-fetch-site': 'same-origin',
    },
    body: JSON.stringify(feedbackReport),
  })
  const res = await edge.fetch(feedbackReq, feedbackEnv)
  assert.equal(res.status, 200)
  const ack = await res.json()
  assert.equal(ack.status, 'received')
  assert.equal(ack.reportId, feedbackReport.reportId)
  const storedKeys = [...store.keys()]
  assert.equal(storedKeys.length, 1)
  assert.match(storedKeys[0], new RegExp(`^${feedbackReport.reportId}:[a-f0-9]{64}$`, 'u'))
  assert.equal(JSON.parse(store.get(storedKeys[0])).reportId, feedbackReport.reportId)

  // 2. Disabled feedback returns 404
  const disabledReq = new Request(`${origin}/_soda/scan-feedback`, {
    method: 'POST',
    headers: { origin, 'content-type': 'application/json', 'sec-fetch-site': 'same-origin' },
    body: JSON.stringify(feedbackReport),
  })
  assert.equal(
    (await edge.fetch(disabledReq, { ...feedbackEnv, SODA_SCAN_FEEDBACK: undefined })).status,
    404,
  )

  // 3. Other routes remain intact
  const healthRes = await edge.fetch(new Request(`${origin}/_soda/health`), feedbackEnv)
  assert.equal(healthRes.status, 200)
  const healthJson = await healthRes.json()
  assert.equal(healthJson.status, 'edge_ready')

  const apiRes = await edge.fetch(new Request(`${origin}/api/calculation`), feedbackEnv)
  assert.equal(apiRes.status, 410)

  const usageRes = await edge.fetch(request(), feedbackEnv)
  assert.equal(usageRes.status, 204)

  const generic404 = await edge.fetch(new Request(`${origin}/_soda/unknown`), feedbackEnv)
  assert.equal(generic404.status, 404)
})

test('source usage budget allows normal bursts, blocks before logging/body read and isolates sources', async () => {
  let time = 0
  const { edge, logs } = fixture({ now: () => time })
  const from = (ip) => request(page, { headers: { 'cf-connecting-ip': ip } })
  for (let i = 0; i < 60; i += 1)
    assert.equal((await edge.fetch(from('192.0.2.1'), env)).status, 204)
  time = 10_000
  const blocked = from('192.0.2.1')
  const response = await edge.fetch(blocked, env)
  assert.equal(response.status, 429)
  assert.equal(response.headers.get('retry-after'), '50')
  assert.equal(response.headers.get('cache-control'), 'no-store')
  assert.equal(blocked.bodyUsed, false)
  assert.equal(logs.length, 60)
  assert.equal((await edge.fetch(from('192.0.2.2'), env)).status, 204)
  time = 60_000
  assert.equal((await edge.fetch(from('192.0.2.1'), env)).status, 204)
  assert.equal(logs.length, 62)
  assert.ok(logs.every((record) => !JSON.stringify(record).includes('192.0.2.')))
})

test('missing CF IP shares a budget regardless of spoofed forwarded headers', async () => {
  const { edge, logs } = fixture({ sourceLimits: { usage: 2 } })
  for (let i = 0; i < 3; i += 1) {
    const req = request(page, {
      headers: { 'x-forwarded-for': `192.0.2.${i}`, 'x-real-ip': `198.51.100.${i}` },
    })
    assert.equal((await edge.fetch(req, env)).status, i < 2 ? 204 : 429)
  }
  assert.equal(logs.length, 2)
})

test('bounded source table rejects new keys without evicting budgets and recovers on expiry/clock rollback', async () => {
  let time = 0
  const { edge } = fixture({ sourceMaxEntries: 2, sourceLimits: { usage: 2 }, now: () => time })
  const from = (ip) => request(page, { headers: { 'cf-connecting-ip': ip } })
  for (const ip of ['192.0.2.1', '192.0.2.2'])
    assert.equal((await edge.fetch(from(ip), env)).status, 204)
  for (let i = 3; i < 20; i += 1)
    assert.equal((await edge.fetch(from(`192.0.2.${i}`), env)).status, 429)
  assert.equal((await edge.fetch(from('192.0.2.1'), env)).status, 204)
  assert.equal((await edge.fetch(from('192.0.2.1'), env)).status, 429)
  time = 60_000
  assert.equal((await edge.fetch(from('192.0.2.3'), env)).status, 204)
  time = 0
  assert.equal((await edge.fetch(from('192.0.2.4'), env)).status, 204)
})

test('preview groups preserve missing slots and charge the image budget per card', async () => {
  const cards = previews.paths.slice(0, 2)
  const query = (values, headers) =>
    new Request(
      origin + '/official-catalog-cache?' + new URLSearchParams(values.map((p) => ['card', p])),
      { headers },
    )
  const calls = []
  const edge = createEdge({
    sourceLimits: { image: 2 },
    fetcher: async (url, { redirect }) => {
      calls.push([url, redirect])
      if (url.includes(cards[0])) return Response.redirect('https://invalid.example/', 302)
      return new Response('ok', { headers: { 'content-type': 'image/webp' } })
    },
  })
  assert.equal(
    (await edge.fetch(query(cards, { 'sec-fetch-site': 'cross-site' }), env)).status,
    403,
  )
  for (const bad of [[cards[0], '../other'], [cards[0], cards[0]], previews.paths.slice(0, 5)])
    assert.equal((await edge.fetch(query(bad), env)).status, 400)
  const response = await edge.fetch(query(cards), env)
  assert.equal(response.status, 200)
  assert.deepEqual(
    [...new Uint8Array(await response.arrayBuffer())],
    [0, 0, 0, 0, 0, 0, 0, 2, 111, 107],
  )
  assert.equal((await edge.fetch(query(cards), env)).status, 429)
  assert.deepEqual(
    calls,
    cards.map((card) => [
      'https://fastcdn.hoyoverse.com/content-v2/nap/' + card + previews.variant,
      'manual',
    ]),
  )
})

const imagePath = `/official-catalog-cache?source=${encodeURIComponent('https://act-upload.mihoyo.com/nap-obc-indep/test.png')}`
test('image budget permits a full page burst and blocks excess before upstream fetch', async () => {
  let calls = 0
  const { edge } = fixture({
    fetcher: async () => {
      calls += 1
      return new Response('image', { headers: { 'content-type': 'image/png' } })
    },
  })
  for (let i = 0; i < 600; i += 1)
    assert.equal((await edge.fetch(new Request(`${origin}${imagePath}`), env)).status, 200)
  assert.equal((await edge.fetch(new Request(`${origin}${imagePath}`), env)).status, 429)
  assert.equal(calls, 600)
  assert.equal(
    (
      await edge.fetch(
        new Request(`${origin}/official-catalog-cache?source=https://evil.invalid/a.png`),
        env,
      )
    ).status,
    403,
  )
})

test('installer budget covers both current published packages and three retrying cycles', async () => {
  let calls = 0
  const { edge } = fixture({
    fetcher: async (url, init) => {
      calls += 1
      const size = url.includes('asset-quick-read')
        ? assetQuickReadInstallerRelease.size
        : scannerRelease.size
      if (init.headers.range) assert.equal(init.headers.range, 'bytes=0-0')
      return new Response(init.method === 'HEAD' ? null : 'x', {
        status: init.method === 'HEAD' ? 200 : 206,
        headers: {
          'content-type': 'application/octet-stream',
          'content-length': init.method === 'HEAD' ? String(size) : '1',
          ...(init.method === 'HEAD' ? {} : { 'content-range': `bytes 0-0/${size}` }),
        },
      })
    },
  })
  const paths = ['/downloads/Soda-Scanner-Setup.exe', '/downloads/Soda-Asset-Quick-Read-Setup.exe']
  const currentPairRequestCount = 37 + 24
  assert.equal(downloadRequestBudgetPerMinute, currentPairRequestCount * 3 + 9)
  for (let i = 0; i < currentPairRequestCount; i += 1) {
    const response = await edge.fetch(
      new Request(`${origin}${paths[i % 2]}`, { headers: { range: 'bytes=0-0' } }),
      env,
    )
    assert.equal(response.status, 206)
    assert.equal(await response.text(), 'x')
  }
  for (let i = currentPairRequestCount; i < downloadRequestBudgetPerMinute; i += 1) {
    const response = await edge.fetch(new Request(`${origin}${paths[0]}`, { method: 'HEAD' }), env)
    assert.equal(response.status, 200)
    await response.body?.cancel()
  }
  for (const path of paths) {
    const response = await edge.fetch(new Request(`${origin}${path}`, { method: 'HEAD' }), env)
    assert.equal(response.status, 429)
    assert.equal(response.headers.get('cache-control'), 'no-store')
  }
  assert.equal(calls, downloadRequestBudgetPerMinute)
})

test('feedback permits normal retries then blocks before any KV access, independently for another source', async () => {
  let gets = 0
  let puts = 0
  const stored = new Map()
  const { edge } = fixture({
    feedbackStore: {
      async get(key) {
        gets += 1
        return stored.get(key) ?? null
      },
      async put(key, value) {
        puts += 1
        stored.set(key, value)
      },
    },
  })
  const report = {
    schema: 1,
    reportId: '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d',
    release: env.SODA_RELEASE_ID,
    outcome: 'failed',
    stage: 'ocr',
    code: 'ocr_worker_failed',
    versions: {
      helper: '1.0.49',
      protocol: '1',
      scanner: 'ZZZ-Scanner.Next-1.0.49-soda-r1',
      runtime: 'soda-scanner-windows-x64-v1',
      ocr: 'PP-OCRv6',
    },
    counts: { processed: 5, total: 100 },
    durationMs: 12000,
    environment: { browser: 'chrome', captureMode: 'dxgi' },
    evidence: { attempts: 1, firstMissingRoi: 'subStat1' },
  }
  const feedbackEnv = { ...env, SODA_SCAN_FEEDBACK: 'enabled' }
  const from = (ip) =>
    request(report, { headers: { 'cf-connecting-ip': ip } }, '/_soda/scan-feedback')
  for (let i = 0; i < 12; i += 1)
    assert.equal((await edge.fetch(from('192.0.2.1'), feedbackEnv)).status, 200)
  assert.equal(puts, 1)
  const before = gets
  const blocked = from('192.0.2.1')
  assert.equal((await edge.fetch(blocked, feedbackEnv)).status, 429)
  assert.equal(blocked.bodyUsed, false)
  assert.equal(gets, before)
  assert.equal(puts, 1)
  assert.equal((await edge.fetch(from('192.0.2.2'), feedbackEnv)).status, 200)
  assert.equal(puts, 1)
  assert.ok([...stored.values()].every((value) => !value.includes('192.0.2.')))
})

test('feedback source budget blocks storage calls and body reads; routes, static and health are independent', async () => {
  let gets = 0
  let puts = 0
  const { edge, logs } = fixture({
    sourceLimits: { usage: 1, feedback: 2, image: 1, download: 1 },
    feedbackStore: {
      async get() {
        gets += 1
        return null
      },
      async put() {
        puts += 1
      },
    },
    fetcher: async () => new Response('image', { headers: { 'content-type': 'image/png' } }),
  })
  const feedbackEnv = { ...env, SODA_SCAN_FEEDBACK: 'enabled' }
  // Invalid bodies consume the source request budget too, so malformed traffic
  // cannot bypass it; existing payload validation still prevents persistence.
  for (let i = 0; i < 2; i += 1)
    assert.equal(
      (await edge.fetch(request(page, {}, '/_soda/scan-feedback'), feedbackEnv)).status,
      400,
    )
  const blocked = request(page, {}, '/_soda/scan-feedback')
  assert.equal((await edge.fetch(blocked, feedbackEnv)).status, 429)
  assert.equal(blocked.bodyUsed, false)
  assert.equal(gets, 0)
  assert.equal(puts, 0)
  assert.equal((await edge.fetch(request(), feedbackEnv)).status, 204)
  assert.equal((await edge.fetch(request(), feedbackEnv)).status, 429)
  assert.equal(logs.length, 1)
  assert.equal((await edge.fetch(new Request(`${origin}${imagePath}`), feedbackEnv)).status, 200)
  assert.equal((await edge.fetch(new Request(`${origin}${imagePath}`), feedbackEnv)).status, 429)
  const staticEnv = { ...feedbackEnv, ASSETS: { fetch: () => new Response('static') } }
  for (let i = 0; i < 10; i += 1) {
    assert.equal((await edge.fetch(new Request(`${origin}/assets/app.js`), staticEnv)).status, 200)
    assert.equal((await edge.fetch(new Request(`${origin}/_soda/health`), staticEnv)).status, 200)
    assert.equal(
      (await edge.fetch(new Request(`${origin}/api/calculation`), staticEnv)).status,
      410,
    )
  }
})

test('radio accepts a player seek, keeps the file private and limits repeated reads', async () => {
  const edge = createEdge({ sourceLimits: { radio: 3 } })
  const track = radioTracks[0]
  const path = origin + '/_soda/radio/' + track.id
  const media = { 'sec-fetch-site': 'same-origin', 'sec-fetch-dest': 'audio', range: 'bytes=50-59' }
  let reads = 0
  const env = {
    SODA_RADIO: {
      get: async (key, options) => {
        reads++
        assert.equal(key, 'radio/' + track.id + '.mp3')
        assert.equal(options.type, 'arrayBuffer')
        const value = new Uint8Array(track.bytes)
        value[50] = 11
        value[59] = 12
        return value.buffer
      },
    },
  }
  const fetchSong = (headers) => edge.fetch(new Request(path, { headers }), env)
  assert.equal((await fetchSong({ ...media, 'sec-fetch-site': 'cross-site' })).status, 403)
  assert.equal((await fetchSong({ ...media, 'sec-fetch-dest': 'document' })).status, 403)
  const forwarded = { ...media, 'sec-fetch-dest': 'empty', 'sec-fetch-mode': 'cors' }
  assert.equal((await fetchSong(forwarded)).status, 403)
  const relay = { ...forwarded, 'x-soda-playback': 'audio' }
  assert.equal((await fetchSong({ ...relay, 'sec-fetch-site': 'cross-site' })).status, 403)
  const part = await fetchSong(media)
  assert.equal(part.status, 206)
  assert.equal(part.headers.get('content-range'), 'bytes 50-59/' + track.bytes)
  assert.equal(part.headers.get('cross-origin-resource-policy'), 'same-origin')
  assert.deepEqual([...new Uint8Array(await part.arrayBuffer())], [11, 0, 0, 0, 0, 0, 0, 0, 0, 12])
  assert.equal((await fetchSong({ ...media, range: 'bytes=0-10,12-18' })).status, 416)
  assert.equal((await fetchSong(relay)).status, 206)
  assert.equal((await fetchSong(media)).status, 429)
  assert.equal(reads, 2)
})
test('claim, operations and media use separate budgets and reject off-site browsers', async () => {
  const edge = createEdge({ sourceLimits: { claim: 1, operations: 1 } })
  const send = (action, site = 'same-origin') =>
    edge.fetch(
      new Request(origin + '/_soda/sponsor/' + action, {
        method: 'POST',
        headers: { 'sec-fetch-site': site },
      }),
      {},
    )
  assert.equal((await send('claim', 'cross-site')).status, 403)
  assert.equal((await send('claim')).status, 404)
  assert.equal((await send('claim')).status, 429)
  assert.equal((await send('operations')).status, 404)
  assert.equal(
    (
      await edge.fetch(
        new Request(origin + imagePath, { headers: { 'sec-fetch-site': 'cross-site' } }),
        {},
      )
    ).status,
    403,
  )
})
