/* The public build audit writes offline-shell-manifest.json beside this file. */
const releaseId = new URL(self.location.href).searchParams.get('release')
const cachePrefix = 'soda-public-shell-'
const cacheName = `${cachePrefix}${releaseId}`
const installConcurrency = 6
const navigationNetworkTimeoutMs = 8000
const installedPageGraceMs = 1500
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

async function releaseCaches() {
  return (await caches.keys()).filter((name) => name.startsWith(cachePrefix))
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

async function fetchNavigation(request, pathname) {
  const controller = new AbortController()
  let deadline, grace, recovery, fallback
  const installed = () => (recovery ??= cachedNavigation().catch(() => undefined))
  // Give an online update first choice. Only known app pages may use the
  // verified installed copy early. Missing or damaged bytes keep the full wait.
  const useInstalled =
    request.cache !== 'reload' &&
    request.cache !== 'no-store' &&
    request.cache !== 'no-cache' &&
    /^\/(?:system\/(?:scanner|help)|assets(?:\/[a-z-]+)?|development|loadouts\/(?:team|agent|compare)|warehouse\/discs)?\/?$/.test(
      pathname,
    )
  try {
    const network = fetch(request, { signal: controller.signal })
    const attempts = [
      network,
      new Promise((_, reject) => {
        deadline = setTimeout(() => {
          controller.abort()
          reject(new Error('navigation_network_timeout'))
        }, navigationNetworkTimeoutMs)
      }),
    ]
    if (useInstalled)
      attempts.push(
        new Promise((resolve) => {
          grace = setTimeout(async () => {
            const page = await installed()
            if (page) {
              fallback = page
              resolve(page)
            }
          }, installedPageGraceMs)
        }),
      )
    const response = await Promise.race(attempts)
    if (response.status < 500 && response.status !== 408 && response.status !== 429) {
      if (response === fallback) controller.abort()
      return response
    }
    return (await installed()) ?? response
  } catch {
    return (await installed()) ?? Response.error()
  } finally {
    clearTimeout(grace)
    clearTimeout(deadline)
  }
}

async function cachedNavigation() {
  const cache = await caches.open(cacheName)
  const stored = await cache.match('/offline-shell-manifest.json')
  const manifest = await stored?.json()
  const expected = manifest?.criticalAssetSha256?.['/index.html']
  if (manifest?.releaseId !== releaseId || !/^[a-f0-9]{64}$/.test(expected ?? '')) return
  const cached = await cache.match('/index.html')
  if (!cached) return
  await verifyAsset(cached, expected)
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

// A previous release is usable only if its install finished and its required assets remain.
async function installedRelease(name) {
  if (completeReleases.has(name)) return true
  const id = name.slice(cachePrefix.length)
  if (!validRelease(id)) return false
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

async function retainedReleaseCaches() {
  const names = await releaseCaches()
  const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
  const active = new Set()
  let unknown = false
  for (const client of clients) {
    const id = clientReleases.get(client.id)
    if (validRelease(id)) active.add(`${cachePrefix}${id}`)
    else unknown = true
  }
  let previous
  for (const name of [...names].reverse()) {
    if (name !== cacheName && (await installedRelease(name))) {
      previous = name
      break
    }
  }
  // An unrecognised tab may be using any old release. Keep all until it closes.
  if (unknown) return { names, keep: new Set(names), previous }
  return { names, keep: new Set([cacheName, previous, ...active].filter(Boolean)), previous }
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

// Coalesce lookups for a burst, but never use a snapshot for pruning or across a tab update.
let lookup
function previousReleasesForRead() {
  if (!lookup || lookup.until <= Date.now()) {
    const pending = retainedReleaseCaches()
    lookup = { until: Date.now() + 1000, pending }
    pending.catch(() => {
      if (lookup?.pending === pending) lookup = undefined
    })
  }
  return lookup.pending
}

async function pruneReleaseCaches() {
  lookup = undefined
  const { names, keep } = await retainedReleaseCaches()
  for (const name of names) if (!keep.has(name)) await caches.delete(name)
  lookup = undefined
}

async function matchingOldAsset(request, clientId) {
  const { names, keep, previous } = await previousReleasesForRead()
  const tagged = clientReleases.get(clientId)
  const ordered =
    validRelease(tagged) && tagged !== releaseId
      ? [`${cachePrefix}${tagged}`]
      : tagged === releaseId
        ? [previous]
        : names.slice().reverse()
  for (const name of ordered) {
    if (!name || name === cacheName || !keep.has(name) || !(await installedRelease(name))) continue
    const response = await (await caches.open(name)).match(request)
    if (response) return response
  }
  return undefined
}

// An earlier install is a source of candidate bytes, never the authority for this
// release. Do not walk every asset or query every tab for each background fetch.
async function previousInstall(names) {
  const name = names
    .slice()
    .reverse()
    .find(
      (key) =>
        key.startsWith(cachePrefix) &&
        key !== cacheName &&
        validRelease(key.slice(cachePrefix.length)),
    )
  if (!name) return
  try {
    const cache = await caches.open(name)
    const stored = await cache.match('/offline-shell-manifest.json')
    const manifest = await stored?.json()
    if (manifest?.releaseId === name.slice(cachePrefix.length) && manifest.criticalAssetSha256)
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
      const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      for (const client of clients) client.postMessage({ type: 'soda-offline-release-query' })
      await pruneReleaseCaches()
    })(),
  )
})

self.addEventListener('message', (event) => {
  if (event.data?.type !== 'soda-offline-release-tag' || !validRelease(event.data.releaseId)) return
  if (!event.source?.id) return
  clientReleases.set(event.source.id, event.data.releaseId)
  event.waitUntil(pruneReleaseCaches())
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
    event.respondWith(fetchNavigation(request, url.pathname))
    return
  }
  if (!allowedAsset(url.pathname)) return
  event.respondWith(
    (async () => {
      let cache
      let manifest
      try {
        const tagged = clientReleases.get(event.clientId)
        // Vite's hashed JS/CSS URLs identify immutable bytes across releases.
        // An untagged page requests its entry chunks before it can send a tag;
        // do not enumerate all old caches and tabs for every such current hit.
        const preferCurrent =
          tagged === releaseId ||
          (!validRelease(tagged) && (immutableAsset(url.pathname) || shellMedia(url.pathname)))
        if (!preferCurrent) {
          const old = await matchingOldAsset(request, event.clientId)
          if (old) return old
        }
        cache = await caches.open(cacheName)
        const cached = await cache.match(request)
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
                // Continue to a verified prior copy or network repair.
              }
            }
          }
        }
        if (preferCurrent) {
          const previous = await matchingOldAsset(request, event.clientId)
          if (previous) {
            const expected =
              manifest?.criticalAssetSha256?.[url.pathname] ??
              manifest?.onDemandAssetSha256?.[url.pathname]
            if (!expected) return previous
            try {
              await verifyAsset(previous, expected)
              event.waitUntil(cache.put(request, previous.clone()).catch(() => {}))
              return previous
            } catch {
              // Ignore unverified older bytes and try the current URL below.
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
