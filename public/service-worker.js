/* The public build audit writes offline-shell-manifest.json beside this file. */
const releaseId = new URL(self.location.href).searchParams.get('release')
// Legacy workers prune every unrecognised "soda-public-shell-" cache, including
// a successor still installing. Keep their caches readable but isolate new writes.
const cachePrefix = 'soda-public-shell:'
const legacyCachePrefix = 'soda-public-shell-'
const cacheName = `${cachePrefix}${releaseId}`
const installConcurrency = 6
const criticalDownloadTimeoutMs = 60000
const clientReleases = new Map()
const completeReleases = new Set()
let networkManifest

function validRelease(value) {
  return typeof value === 'string' && /^[a-zA-Z0-9._-]{8,80}$/.test(value)
}

function allowedAsset(pathname) {
  return (
    pathname === '/index.html' ||
    pathname === '/favicon.svg' ||
    /^\/assets\/[a-zA-Z0-9._~/-]+\.(?:avif|css|gif|jpe?g|js|json|png|svg|wasm|webp|woff2?)$/.test(
      pathname,
    )
  )
}

function immutableAsset(pathname) {
  return /^\/assets\/.+-[A-Za-z0-9_-]{8,}\.(?:js|css|wasm)$/.test(pathname)
}

// A new tab asks for its icon and font before it can identify its release.
// The worker can prefer a verified shell asset without treating its URL as immutable.
function shellMedia(pathname) {
  return /^\/assets\/(?:soda-brand-icon\.png|soda-guide-can-[\w-]{8,}\.webp|inter-latin-[\d.]+\.woff2)$/.test(
    pathname,
  )
}

async function checkedManifest() {
  if (!validRelease(releaseId)) throw new Error('invalid_release')
  const controller = new AbortController()
  let timer
  let checked
  try {
    // Cover headers and body with the existing critical download budget. The
    // race also settles when a transport does not respond to abort promptly.
    checked = await Promise.race([
      (async () => {
        const response = await fetch('/offline-shell-manifest.json', {
          cache: 'no-store',
          signal: controller.signal,
        })
        if (!response.ok) throw new Error('manifest_unavailable')
        return { response, manifest: await response.clone().json() }
      })(),
      new Promise((_, reject) => {
        timer = setTimeout(() => {
          controller.abort()
          reject(new Error('manifest_download_timeout'))
        }, criticalDownloadTimeoutMs)
      }),
    ])
  } finally {
    clearTimeout(timer)
  }
  const { manifest, response } = checked
  if (
    manifest.releaseId !== releaseId ||
    !Array.isArray(manifest.assets) ||
    !Array.isArray(manifest.criticalAssets) ||
    (manifest.browserCompute === true
      ? !/^\/assets\/browserCalculationQuery\.worker-[a-zA-Z0-9_-]+\.js$/.test(
          manifest.computeWorker,
        ) || !manifest.criticalAssets.includes(manifest.computeWorker)
      : manifest.publicCoreSeparated !== true) ||
    manifest.assets.length === 0 ||
    !manifest.assets.includes('/index.html') ||
    !manifest.criticalAssets.includes('/index.html') ||
    manifest.assets.some((asset) => typeof asset !== 'string' || !allowedAsset(asset)) ||
    manifest.criticalAssets.some((asset) => !manifest.assets.includes(asset)) ||
    Object.entries(manifest.onDemandAssetSha256 ?? {}).some(
      ([asset, digest]) =>
        !manifest.assets.includes(asset) ||
        manifest.criticalAssets.includes(asset) ||
        !immutableAsset(asset) ||
        !/^[a-f0-9]{64}$/.test(digest),
    ) ||
    manifest.criticalAssets.some(
      (asset) => !/^[a-f0-9]{64}$/.test(manifest.criticalAssetSha256?.[asset] ?? ''),
    )
  ) {
    throw new Error('invalid_public_manifest')
  }
  return { manifest, response }
}

function cachedRelease(name) {
  for (const prefix of [cachePrefix, legacyCachePrefix]) {
    if (name.startsWith(prefix)) {
      const id = name.slice(prefix.length)
      if (validRelease(id)) return id
    }
  }
}

async function verifyAsset(response, expected) {
  if (!response?.ok) throw new Error('critical_asset_unavailable')
  const digest = await crypto.subtle.digest('SHA-256', await response.clone().arrayBuffer())
  const actual = Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('')
  if (actual !== expected) throw new Error('critical_asset_release_mismatch')
  return response
}

async function fetchCriticalAsset(asset, expected, reuseHttpCache) {
  // Retry only transient transport/status failures, using the same release URL and hash.
  // Verification belongs inside the deadline so a stalled response body is also bounded.
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const controller = new AbortController()
    let timer
    try {
      return await Promise.race([
        (async () => {
          const response = await fetch(asset, {
            cache: reuseHttpCache && attempt === 0 ? 'default' : 'no-store',
            priority: 'low',
            signal: controller.signal,
          })
          if (response.status === 408 || response.status === 429 || response.status >= 500)
            throw new Error('critical_asset_temporary_failure')
          return verifyAsset(response, expected)
        })(),
        new Promise((_, reject) => {
          timer = setTimeout(() => {
            controller.abort()
            reject(new Error('critical_asset_download_timeout'))
          }, criticalDownloadTimeoutMs)
        }),
      ])
    } catch (error) {
      const transient =
        error?.name === 'TypeError' ||
        error?.name === 'AbortError' ||
        error?.message === 'critical_asset_temporary_failure' ||
        error?.message === 'critical_asset_download_timeout'
      if (attempt !== 0 || !transient) throw error
    } finally {
      clearTimeout(timer)
    }
  }
}

// During cutover an edge can briefly return HTML or a miss for a hashed module.
// Retry only the identical URL, never substitute another release's chunk.
async function fetchReleaseAsset(request, url, expected) {
  if (!immutableAsset(url.pathname) || url.search) {
    const response = await fetch(request)
    if (response.ok && expected) await verifyAsset(response, expected)
    return response
  }
  for (let attempt = 0; attempt < 2; attempt++) {
    let response
    try {
      response = attempt ? await fetch(request, { cache: 'reload' }) : await fetch(request)
    } catch (error) {
      if (attempt || request.signal?.aborted || self.navigator?.onLine === false) throw error
      continue
    }
    const html = response.ok && /^text\/html\b/i.test(response.headers.get('content-type') || '')
    if (html || response.status === 404 || response.status === 408 || response.status >= 500) {
      if (!attempt) {
        await response.body?.cancel().catch(() => {})
        continue
      }
      if (html) return Response.error()
    }
    if (response.ok && expected) await verifyAsset(response, expected)
    return response
  }
}

// The deadline bounds the transport only. It cannot establish which version is live.
async function requestWithin(ms, run) {
  const controller = new AbortController()
  let timer
  try {
    return await Promise.race([
      run(controller.signal),
      new Promise((_, reject) => {
        timer = setTimeout(() => {
          controller.abort()
          reject(new Error('request_timeout'))
        }, ms)
      }),
    ])
  } finally {
    clearTimeout(timer)
  }
}

// Record only the server-confirmed replacement, never the health response or a
// release supplied by a tab. The marker survives a restart even if eviction fails.
const retirementCache = 'soda-shell-retirement-v1'
const retirementKey = (id) => '/_soda/retired-shell/' + id
const notified = new Map()
const replacedReleases = new Set()
let requiredRelease
let retirementRead
async function retiredBy(id) {
  const stored = await caches.match(retirementKey(id), { cacheName: retirementCache })
  return stored?.text()
}

async function requiredUpdate() {
  if (requiredRelease) return requiredRelease
  retirementRead ??= retiredBy(releaseId).catch((error) => {
    retirementRead = undefined
    throw error
  })
  const target = await retirementRead
  if (!requiredRelease && validRelease(target) && target !== releaseId) requiredRelease = target
  return requiredRelease
}

function requireRelease(client, target) {
  if (notified.get(client.id) === target) return
  client.postMessage({ type: 'soda-offline-release-required', releaseId: target })
  notified.set(client.id, target)
}

async function observeRelease(response) {
  if (
    response.status !== 200 ||
    response.redirected ||
    response.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json'
  )
    return false
  const health = await response.json()
  if (health?.status !== 'edge_ready' || !validRelease(health.releaseId)) return false
  const target = health.releaseId
  if (target === releaseId) return !(await requiredUpdate())
  if (target === requiredRelease) return false
  requiredRelease = target
  await Promise.allSettled([
    caches
      .open(retirementCache)
      .then((cache) => cache.put(retirementKey(releaseId), new Response(target))),
    pruneReleaseCaches(target),
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) requireRelease(client, target)
    }),
  ])
  return false
}

function healthRequest(signal) {
  return fetch('/_soda/health', {
    cache: 'no-store',
    credentials: 'omit',
    redirect: 'error',
    signal,
  })
}

async function sameOnlineRelease(signal) {
  return observeRelease(await healthRequest(signal))
}

let lastOnlineClient
async function fetchNavigation(request, resultingClientId) {
  // Never race a healthy navigation against an installed document.
  const deadline = performance.now() + 30000
  const load = async (ms) => {
    const page = await requestWithin(ms, (signal) =>
      fetch(request, {
        cache: 'no-store',
        signal:
          request.signal && AbortSignal.any ? AbortSignal.any([request.signal, signal]) : signal,
      }),
    )
    if (page.ok && resultingClientId) lastOnlineClient = resultingClientId
    return page
  }
  let disconnected = false
  const response = await load(30000).catch((error) => {
    disconnected = error?.name === 'TypeError'
  })
  if (response && response.status < 500 && response.status !== 408 && response.status !== 429)
    return response
  if (request.signal?.aborted) return Response.error()
  // A newly loaded tab can already be running a different build while the
  // previous controller finishes installing its successor.
  const lastRelease = clientReleases.get(lastOnlineClient)
  if (lastRelease && lastRelease !== releaseId) return response ?? Response.error()
  const offline = !response && self.navigator?.onLine === false
  if (offline || (await requestWithin(3000, sameOnlineRelease).catch(() => false))) {
    const page = await cachedNavigation().catch(() => undefined)
    if (page) return page
  }
  // A dropped connection can outlive the health check. Retry only the original
  // online GET, once, with the time left. Never retry HTTP errors or revive a retired shell.
  if (disconnected && !offline && !(await requiredUpdate().catch(() => true))) {
    const remaining = deadline - performance.now()
    if (remaining > 0 && !request.signal?.aborted && self.navigator?.onLine !== false)
      return load(Math.min(8000, remaining)).catch(() => Response.error())
  }
  return response ?? Response.error()
}

async function cachedNavigation() {
  if (await requiredUpdate()) return
  const cache = await caches.open(cacheName)
  const stored = await cache.match('/offline-shell-manifest.json')
  const manifest = await stored?.json()
  const expected = manifest?.criticalAssetSha256?.['/index.html']
  if (manifest?.releaseId !== releaseId || !/^[a-f0-9]{64}$/.test(expected ?? '')) return
  const cached = await cache.match('/index.html')
  if (!cached) return
  await verifyAsset(cached, expected)
  if (requiredRelease) return
  // Static Assets redirects /index.html to /. The verified bytes can answer a
  // navigation, but the cached redirect flag cannot be carried into that response.
  return new Response(cached.body, {
    status: cached.status,
    statusText: cached.statusText,
    headers: cached.headers,
  })
}

function manifestWithoutCache() {
  // Cache Storage can become unavailable after installation. Recover online using
  // this worker's checked release manifest, never by skipping critical-byte checks.
  if (!networkManifest)
    networkManifest = checkedManifest().then(
      ({ manifest }) => manifest,
      (error) => {
        networkManifest = undefined
        throw error
      },
    )
  return networkManifest
}

// Readiness requires the entire critical set for the running release.
async function installedRelease(name) {
  if (completeReleases.has(name)) return true
  const id = cachedRelease(name)
  if (!id) return false
  const cache = await caches.open(name)
  const stored = await cache.match('/offline-shell-manifest.json')
  if (!stored) return false
  try {
    const manifest = await stored.json()
    if (manifest.releaseId !== id || !Array.isArray(manifest.criticalAssets)) return false
    for (const asset of manifest.criticalAssets) if (!(await cache.match(asset))) return false
    completeReleases.add(name)
    return true
  } catch {
    return false
  }
}

async function pruneReleaseCaches(target = releaseId) {
  for (const name of await caches.keys()) {
    const id = cachedRelease(name)
    if (!id || name === cachePrefix + target) continue
    // An older controller can receive health just as its successor installs.
    // Leave caches owned by installing or waiting workers alone.
    if (target !== releaseId && name !== cacheName) continue
    const stored = await caches.match('/offline-shell-manifest.json', { cacheName: name })
    const manifest = await stored?.json().catch(() => null)
    if (
      manifest?.releaseId !== id ||
      !Array.isArray(manifest.criticalAssets) ||
      !manifest.criticalAssets.includes('/index.html')
    )
      continue
    if (name !== cacheName && (self.registration?.installing || self.registration?.waiting))
      continue
    if (target === releaseId) replacedReleases.add(id)
    await caches.delete(name)
    completeReleases.delete(name)
  }
}

// The manifest is immutable for this worker. Share reads across parallel module requests.
// Do not retain a missing entry or a rejected read after eviction.
let installedManifest
function readInstalledManifest(cache) {
  if (!installedManifest) {
    installedManifest = cache
      .match('/offline-shell-manifest.json')
      .then(async (response) => {
        const manifest = await response?.json()
        if (!manifest || manifest.releaseId !== releaseId) installedManifest = undefined
        return manifest
      })
      .catch((error) => {
        installedManifest = undefined
        throw error
      })
  }
  return installedManifest
}

// An earlier install is a source of candidate bytes, never the authority for this
// release. Do not walk every asset or query every tab for each background fetch.
async function previousInstall(names) {
  const name = names
    .slice()
    .reverse()
    .find((key) => key !== cacheName && cachedRelease(key))
  if (!name) return
  try {
    const cache = await caches.open(name)
    const stored = await cache.match('/offline-shell-manifest.json')
    const manifest = await stored?.json()
    if (manifest?.releaseId === cachedRelease(name) && manifest.criticalAssetSha256)
      return {
        cache,
        digests: { ...manifest.criticalAssetSha256, ...manifest.onDemandAssetSha256 },
      }
  } catch {
    // An evicted or unreadable predecessor does not prevent a fresh install.
  }
}

// Match the new release's path AND digest. An evicted or damaged entry only
// invalidates that entry, including when another part of the index changed.
async function previousAsset(previous, asset, expected) {
  // Fixed-name UI media can also be shared when both manifests and the
  // stored bytes agree. They are never immutable when serving a request.
  if ((!immutableAsset(asset) && !shellMedia(asset)) || previous?.digests[asset] !== expected)
    return
  try {
    const stored = await previous.cache.match(asset)
    if (stored) return await verifyAsset(stored, expected)
  } catch {
    // Leave the previous tab's cache untouched.
  }
}

async function reuseTeamIndex(cache, previous, manifest) {
  if (!previous) return
  for (const [asset, expected] of Object.entries(manifest.onDemandAssetSha256 ?? {})) {
    const response = await previousAsset(previous, asset, expected)
    // Optional data is never fetched at install time. Storage pressure must
    // not prevent activation of an otherwise complete offline shell.
    if (response) await cache.put(asset, response).catch(() => {})
  }
}

async function installCriticalAssets(cache, previous, manifest, existed) {
  const repairs = []
  let next = 0
  let stopped = false
  // Refill one slot at a time so a single slow module cannot stall all six.
  async function run() {
    while (!stopped && next < manifest.criticalAssets.length) {
      const asset = manifest.criticalAssets[next++]
      const expected = manifest.criticalAssetSha256[asset]
      if (existed) {
        try {
          await verifyAsset(await cache.match(asset), expected)
          continue
        } catch {
          // Stage same-release repairs without modifying the active cache.
        }
      }
      const reused = await previousAsset(previous, asset, expected)
      if (stopped) return
      const response =
        reused ?? (await fetchCriticalAsset(asset, expected, !existed && immutableAsset(asset)))
      if (stopped) return
      if (existed) repairs.push([asset, response])
      else await cache.put(asset, response)
    }
  }
  try {
    await Promise.all(Array.from({ length: installConcurrency }, run))
  } finally {
    stopped = true
  }
  for (const [asset, repaired] of repairs) await cache.put(asset, repaired)
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      if (await requiredUpdate()) throw new Error('retired_release')
      const { manifest, response } = await checkedManifest()
      const names = await caches.keys()
      const existed = names.includes(cacheName)
      const previous = existed ? undefined : await previousInstall(names)
      try {
        const cache = await caches.open(cacheName)
        await installCriticalAssets(cache, previous, manifest, existed)
        await cache.put('/offline-shell-manifest.json', response)
        await reuseTeamIndex(cache, previous, manifest)
        await self.skipWaiting()
      } catch (error) {
        if (!existed) await caches.delete(cacheName)
        throw error
      }
    })(),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      await self.clients.claim()
      await pruneReleaseCaches((await requiredUpdate()) ?? releaseId)
      const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      for (const client of clients) client.postMessage({ type: 'soda-offline-release-query' })
    })(),
  )
})

self.addEventListener('message', (event) => {
  // Browsers may install new bytes at a previous release's script URL. Only
  // the running worker knows the identity pinned into those bytes.
  if (event.data?.type === 'soda-offline-release-check' && event.ports?.[0]) {
    const port = event.ports[0]
    event.waitUntil(
      (async () => {
        const ready =
          event.data.releaseId === releaseId &&
          !(await requiredUpdate()) &&
          (await installedRelease(cacheName)) &&
          Boolean(await cachedNavigation())
        port.postMessage({ releaseId, ready })
      })().catch(() => port.postMessage({ releaseId, ready: false })),
    )
    return
  }
  if (event.data?.type !== 'soda-offline-release-tag' || !validRelease(event.data.releaseId)) return
  if (!event.source?.id) return
  clientReleases.set(event.source.id, event.data.releaseId)
  // A mismatched tab can already be running newer online bytes. Only direct
  // it to this controller if we know this controller replaced its release.
  event.waitUntil(
    (async () => {
      const page = event.data.releaseId
      const target = await requiredUpdate()
      if (target) {
        if (page !== target) requireRelease(event.source, target)
      } else if (
        page !== releaseId &&
        (replacedReleases.has(page) || (await retiredBy(page)) === releaseId)
      ) {
        requireRelease(event.source, requiredRelease ?? releaseId)
      }
    })().catch(() => {}),
  )
})

// On-demand radio is independent of the release cache. Never fetch music at install time.
// Only a complete, content-verified playback can be reused. No second fetch to warm a song.
const radioCache = 'soda-radio-v1'
async function rememberSong(cache, url, copy) {
  const data = await copy.arrayBuffer()
  if (data.byteLength !== Number(copy.headers.get('content-length'))) return
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', data))
  const id = [...digest.slice(0, 12)].map((n) => n.toString(16).padStart(2, '0')).join('')
  if (url.pathname !== '/_soda/radio/' + id) return
  const headers = new Headers(copy.headers)
  headers.delete('content-range')
  headers.delete('content-encoding')
  await cache.put(url.href, new Response(data, { headers }))
  const entries = await cache.keys()
  for (const stale of entries.slice(0, -3)) await cache.delete(stale)
}

async function radioResponse(request, url, keepAlive) {
  const cache = await caches.open(radioCache).catch(() => null)
  const song = await cache?.match(url.href).catch(() => null)
  const range = request.headers.get('range')
  if (song && !range) return song
  if (song && range) {
    const part = /^bytes=(\d{0,12})-(\d{0,12})$/i.exec(range)
    const size = Number(song.headers.get('content-length'))
    if (part && (part[1] || part[2])) {
      const start = part[1] ? Number(part[1]) : Math.max(0, size - Number(part[2]))
      const end = part[1] && part[2] ? Math.min(size - 1, Number(part[2])) : size - 1
      if (start <= end) {
        const headers = new Headers(song.headers)
        headers.set('content-range', 'bytes ' + start + '-' + end + '/' + size)
        headers.set('content-length', String(end + 1 - start))
        return new Response((await song.blob()).slice(start, end + 1, 'audio/mpeg'), {
          status: 206,
          headers,
        })
      }
    }
    return new Response(null, { status: 416, headers: { 'content-range': 'bytes */' + size } })
  }
  const requestHeaders = new Headers(request.headers)
  requestHeaders.set('x-soda-playback', 'audio')
  const response = await fetch(request, { headers: requestHeaders })
  const size = Number(response.headers.get('content-length'))
  if (
    cache &&
    size > 0 &&
    size <= 8 * 1024 * 1024 &&
    response.headers.get('content-type') === 'audio/mpeg' &&
    (response.status === 200 ||
      (response.status === 206 &&
        response.headers.get('content-range') === 'bytes 0-' + (size - 1) + '/' + size))
  ) {
    keepAlive(rememberSong(cache, url, response.clone()).catch(() => {}))
  }
  return response
}

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return
  if (url.pathname === '/_soda/health' && !url.search && request.mode !== 'navigate') {
    const live = healthRequest(request.signal)
    event.waitUntil(live.then((response) => observeRelease(response.clone())).catch(() => {}))
    event.respondWith(live)
    return
  }
  if (
    request.destination === 'audio' &&
    request.mode === 'cors' &&
    !url.search &&
    /^\/_soda\/radio\/[a-f0-9]{24}$/.test(url.pathname)
  ) {
    let saving
    const playback = radioResponse(request, url, (task) => {
      saving = task
    })
    event.respondWith(playback)
    event.waitUntil(
      playback.then(
        () => saving,
        () => {},
      ),
    )
    return
  }
  if (
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/_soda/') ||
    url.pathname.startsWith('/downloads/') ||
    url.pathname === '/official-catalog-cache' ||
    url.pathname === '/offline-shell-manifest.json' ||
    url.pathname === '/service-worker.js'
  )
    return

  if (request.mode === 'navigate') {
    event.respondWith(fetchNavigation(request, event.resultingClientId))
    return
  }
  if (!allowedAsset(url.pathname)) return
  event.respondWith(
    (async () => {
      let cache
      let manifest
      try {
        if (await requiredUpdate()) return fetch(request, { cache: 'no-store' })
        cache = await caches.open(cacheName)
        const cached = await cache.match(request)
        if (requiredRelease) return fetch(request, { cache: 'no-store' })
        if (cached) return cached
        manifest = await readInstalledManifest(cache)
        // Precache uses a URL, while module requests can include Origin. Some
        // static servers vary on that header. Reuse only the pinned same-origin
        // bytes, never a query variant or a response varying on other headers.
        if (!url.search && (immutableAsset(url.pathname) || shellMedia(url.pathname))) {
          const expected =
            manifest?.criticalAssetSha256?.[url.pathname] ??
            manifest?.onDemandAssetSha256?.[url.pathname]
          if (expected) {
            const local = await cache.match(url.pathname)
            if (local?.headers.get('vary')?.trim().toLowerCase() === 'origin') {
              try {
                return await verifyAsset(local, expected)
              } catch {
                // Continue to verified network repair.
              }
            }
          }
        }
      } catch {
        cache = undefined
        manifest = await manifestWithoutCache()
      }
      const expected =
        manifest?.criticalAssetSha256?.[url.pathname] ??
        manifest?.onDemandAssetSha256?.[url.pathname]
      const network = await fetchReleaseAsset(request, url, expected)
      if (network.ok) {
        if (cache && manifest?.assets.includes(url.pathname)) {
          const key =
            expected &&
            !url.search &&
            network.headers.get('vary')?.trim().toLowerCase() === 'origin'
              ? url.pathname
              : request
          event.waitUntil(cache.put(key, network.clone()).catch(() => {}))
        }
      }
      return network
    })(),
  )
})
