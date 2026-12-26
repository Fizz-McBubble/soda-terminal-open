import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import test from 'node:test'
import releases from './installer-mirrors.json' with { type: 'json' }
import { assertInstallerCatalog, installerMirrorRelease } from './installer-mirrors.mjs'
import { createPinnedInstallerDownload } from './scanner-installer.mjs'

const url = 'https://sodaterminal.com/downloads/Soda-Scanner-Setup.exe'
const cnb = 'https://cnb.cool/soda-terminal/tool-downloads/-/releases/download/v1/test.exe'
const cnbStorage = 'https://asset.cnb.cool/release/path/test.exe'
const atomgit = 'https://atomgit.com/soda-terminal/tool-downloads/releases/download/v1/test.exe'
const github =
  'https://github.com/Fizz-McBubble/soda-terminal-scanner/releases/download/v1/test.exe'
const fixture = new Uint8Array([0x4d, 0x5a, 0x00, 0x0a])
const pin = createHash('sha256').update(fixture).digest('hex')
const manifest = {
  version: '1.0.0',
  sha256: pin,
  size: fixture.length,
  assetUrl: github,
}
const mirrorRelease = {
  chunks: [pin],
  sources: [
    { provider: 'cnb', url: cnb },
    { provider: 'atomgit', url: atomgit },
  ],
}
const request = (range = 'bytes=0-3') => new Request(url, { headers: { range } })
const payload = (bytes = fixture) =>
  new Response(bytes, {
    status: 206,
    headers: {
      'content-range': 'bytes 0-3/4',
      'content-length': '4',
      'content-type': 'application/octet-stream',
    },
  })
const worker = (fetcher, options = {}) =>
  createPinnedInstallerDownload({
    fetcher,
    manifest,
    mirrorRelease,
    validateManifest: () => true,
    fileName: 'test.exe',
    ...options,
  })

test('only exact version, size and SHA-256 select a server release', () => {
  assert.equal(installerMirrorRelease({ ...releases[0], version: '9.9.9' }), undefined)
  const release = releases[0]
  assert.equal(installerMirrorRelease(release), release)
  assert.equal(installerMirrorRelease({ ...release, size: release.size + 1 }), undefined)
  assert.equal(installerMirrorRelease({ ...release, sha256: '0'.repeat(64) }), undefined)
})

test('unapproved origins and unpinned URL parameters never reach the downloader', async () => {
  const sources = [
    'https://other.invalid/file.exe',
    cnb + '?source=other',
    cnb + '#fragment',
    'https://name@cnb.cool/other.exe',
  ].map((url) => ({ provider: 'cnb', url }))
  const calls = []
  const handler = worker(
    async (target) => {
      calls.push(target)
      return target === cnb ? Response.redirect(cnbStorage) : payload()
    },
    { mirrorRelease: { ...mirrorRelease, sources: [...sources, ...mirrorRelease.sources] } },
  )
  const response = await handler(request())
  assert.equal(response.status, 206)
  assert.deepEqual(calls, [cnb, cnbStorage])
})

test('an approved CNB redirect serves the verified chunk before GitHub', async () => {
  const calls = []
  const handler = worker(async (target, init) => {
    calls.push(target)
    assert.equal(init.headers.range, 'bytes=0-3')
    assert.equal(init.redirect, 'manual')
    if (target === cnb) return Response.redirect(cnbStorage)
    assert.equal(target, cnbStorage)
    return payload()
  })
  const response = await handler(request())
  assert.equal(response.status, 206)
  assert.equal(response.headers.get('etag'), `"${pin}"`)
  assert.equal(response.headers.get('x-soda-download-source'), 'cnb')
  assert.deepEqual(new Uint8Array(await response.arrayBuffer()), fixture)
  assert.deepEqual(calls, [cnb, cnbStorage])
})

test('rejects same-size changed bytes and serves the next verified mirror', async () => {
  const calls = []
  const handler = worker(async (target) => {
    calls.push(target)
    return target === cnb ? payload(new Uint8Array([0x4d, 0x5a, 0, 0])) : payload()
  })
  const response = await handler(request())
  assert.equal(response.headers.get('x-soda-download-source'), 'atomgit')
  assert.deepEqual(new Uint8Array(await response.arrayBuffer()), fixture)
  assert.deepEqual(calls, [cnb, atomgit])
})

test('a foreign redirect and a failing mirror preserve GitHub fallback', async () => {
  const calls = []
  const handler = worker(async (target) => {
    calls.push(target)
    if (target === cnb) return Response.redirect('https://foreign.invalid/test.exe')
    if (target === atomgit) return new Response(null, { status: 503 })
    return payload()
  })
  const response = await handler(request())
  assert.equal(response.status, 206)
  assert.equal(response.headers.get('x-soda-download-source'), null)
  assert.deepEqual(new Uint8Array(await response.arrayBuffer()), fixture)
  assert.deepEqual(calls, [cnb, atomgit, github])
})

test('validates cached chunks and preserves independent cache namespace', async () => {
  const cache = new Map()
  const keys = []
  const pending = []
  const ctx = { waitUntil: (task) => pending.push(task) }
  const handler = worker(async () => payload(), {
    cache: {
      match(key) {
        keys.push(key.url)
        return cache.get(key.url)?.clone()
      },
      put(key, response) {
        cache.set(key.url, response.clone())
        return response.arrayBuffer()
      },
    },
  })
  await (await handler(request(), ctx)).arrayBuffer()
  await Promise.all(pending)
  assert.equal(
    (await handler(request(), ctx)).headers.get('x-soda-download-source'),
    'verified-cache',
  )
  assert(keys.every((key) => key.includes('/__soda-installer-chunks/v2/')))
})

test('non-aligned legacy range keeps the original response contract', async () => {
  const calls = []
  const handler = worker(async (target) => {
    calls.push(target)
    return new Response(fixture.slice(0, 2), {
      status: 206,
      headers: {
        'content-range': 'bytes 0-1/4',
        'content-length': '2',
        'content-type': 'application/octet-stream',
      },
    })
  })
  const response = await handler(request('bytes=0-1'))
  assert.equal(response.status, 206)
  assert.deepEqual(new Uint8Array(await response.arrayBuffer()), fixture.slice(0, 2))
  assert.deepEqual(calls, [github])
})

test('a changed primary slice never reaches the client or either cache when mirrors fail', async () => {
  const keys = []
  const store = new Map()
  const tasks = []
  const ctx = { waitUntil: (task) => tasks.push(task) }
  let damaged = true
  const handler = worker(
    async (target) => {
      if (target !== github) return new Response(null, { status: 503 })
      return payload(damaged ? Uint8Array.of(0x4d, 0x5a, 0x11, 0x0a) : fixture)
    },
    {
      cache: {
        match(key) {
          keys.push(key.url)
          return store.get(key.url)?.clone()
        },
        put(key, response) {
          store.set(key.url, response)
        },
      },
    },
  )
  const changed = await handler(request(), ctx)
  assert.equal(changed.status, 503)
  await Promise.all(tasks)
  assert.equal(store.size, 0)
  assert.equal((await handler(request())).status, 503)
  damaged = false
  const valid = await handler(request(), ctx)
  assert.equal(valid.status, 206)
  assert.deepEqual(new Uint8Array(await valid.arrayBuffer()), fixture)
  await Promise.all(tasks)
  assert.equal(store.size, 1)
  const cached = await handler(request(), ctx)
  assert.equal(cached.headers.get('x-soda-download-source'), 'verified-cache')
  assert.deepEqual(new Uint8Array(await cached.arrayBuffer()), fixture)
  assert(keys.every((key) => key.includes('/__soda-installer-chunks/v2/')))
})

test('concurrent requests share a cold fill without passing a response between requests', async () => {
  const pending = []
  const ctx = { waitUntil: (task) => pending.push(task) }
  let fetched = 0,
    writes = 0,
    stored
  const handler = worker(
    async () => {
      fetched++
      return payload()
    },
    {
      cache: {
        match: () => stored?.clone(),
        async put(key, response) {
          writes++
          await new Promise((resolve) => setTimeout(resolve, 30))
          stored = response
        },
      },
    },
  )
  const responses = await Promise.all(Array.from({ length: 24 }, () => handler(request(), ctx)))
  for (const response of responses) {
    assert.equal(response.status, 206)
    assert.deepEqual(new Uint8Array(await response.arrayBuffer()), fixture)
  }
  await Promise.all(pending)
  assert.equal(fetched, 1)
  assert.equal(writes, 1)
  assert.equal(
    responses.filter((r) => r.headers.get('x-soda-download-source') === 'verified-cache').length,
    23,
  )
})

test('a full verification pool bounds memory and cancellation stops only the waiting request', async () => {
  let opened = 0
  let unlock
  const gate = new Promise((resolve) => {
    unlock = resolve
  })
  const handler = worker(async (target) => {
    assert.equal(target, cnb)
    opened++
    await gate
    return payload()
  })
  const inFlight = Array.from({ length: 8 }, () => handler(request()))
  await new Promise((resolve) => setImmediate(resolve))
  const abort = new AbortController()
  const waiting = handler(new Request(request(), { signal: abort.signal }))
  const remaining = handler(request())
  try {
    abort.abort()
    assert.equal((await waiting).status, 503)
    assert.equal(opened, 8)
  } finally {
    unlock()
  }
  for (const response of await Promise.all([...inFlight, remaining])) {
    assert.equal(response.status, 206)
    assert.equal(response.headers.get('x-soda-download-source'), 'cnb')
    assert.deepEqual(new Uint8Array(await response.arrayBuffer()), fixture)
  }
  assert.equal(opened, 9)
})

test('each deployment needs one complete grid per package even without regional sources', () => {
  const entry = { ...releases.at(-1), sources: [] }
  const pins = entry.chunks
  const sparse = pins.slice()
  delete sparse[0]
  assertInstallerCatalog([entry], [entry])
  for (const catalog of [
    [],
    [entry, entry],
    [{ ...entry, version: '9.9.9' }],
    [{ ...entry, size: entry.size + 1 }],
    [{ ...entry, sha256: '0'.repeat(64) }],
    [{ ...entry, chunks: pins.slice(0, -1) }],
    [{ ...entry, chunks: [...pins, pin] }],
    [{ ...entry, chunks: sparse }],
    [{ ...entry, chunks: [pin.toUpperCase(), ...pins.slice(1)] }],
    [{ ...entry, chunks: null }],
    [{ ...entry, sources: null }],
  ]) {
    assert.throws(() => assertInstallerCatalog([entry], catalog), /installer_chunk_catalog_invalid/)
  }
})

test('a missing aligned pin cannot fall through to an unverified cache or primary', async () => {
  let attempts = 0
  for (const release of [null, { chunks: [] }, { chunks: [''] }, { chunks: [42] }]) {
    const download = worker(
      async () => {
        attempts++
        return payload()
      },
      {
        mirrorRelease: release,
        requireChunkPins: true,
        cache: {
          match() {
            attempts++
            return payload()
          },
          put() {
            attempts++
          },
        },
      },
    )
    const response = await download(request(), { waitUntil() {} })
    assert.equal(response.status, 503)
    assert.equal(response.headers.get('cache-control'), 'no-store')
  }
  assert.equal(attempts, 0)
})
