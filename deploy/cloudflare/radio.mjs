import tracks from '../../src/assets/terminal-radio.json' with { type: 'json' }

const playlist = new Map(tracks.map((track) => [track.id, track]))
const headers = {
  'cache-control': 'private, no-store',
  'cross-origin-resource-policy': 'same-origin',
  'x-content-type-options': 'nosniff',
  'x-robots-tag': 'noindex, noarchive',
  'content-security-policy': "default-src 'none'; frame-ancestors 'none'",
  'accept-ranges': 'bytes',
}
const empty = (status, extra) => new Response(null, { status, headers: { ...headers, ...extra } })

// Single byte ranges cover browser seeks, including WebKit probes. Reject multipart reads.
function byteRange(value, size) {
  if (value === null) return { offset: 0, length: size }
  const part = /^bytes=(\d{0,12})-(\d{0,12})$/iu.exec(value)
  if (!part || (!part[1] && !part[2])) return null
  const offset = part[1] ? Number(part[1]) : Math.max(0, size - Number(part[2]))
  const last = part[1] && part[2] ? Math.min(size - 1, Number(part[2])) : size - 1
  return last < offset ? null : { offset, length: last - offset + 1 }
}

/** Only the approved, lossy playback copies live in this private store. Never serve masters. */
export async function playRadio(request, store, limit, ctx, cache = globalThis.caches?.default) {
  const url = new URL(request.url)
  const track = playlist.get(url.pathname.slice('/_soda/radio/'.length))
  if (!track || url.search || !store) return empty(404)
  if (request.method !== 'GET' && request.method !== 'HEAD')
    return empty(405, { allow: 'GET, HEAD' })
  const origin = request.headers.get('origin')
  const site = request.headers.get('sec-fetch-site')
  const dest = request.headers.get('sec-fetch-dest')
  // A controlled browser re-issues a media request as a Worker fetch (destination "empty").
  // The Worker marks only local audio requests; a cross-origin browser cannot add this
  // header without a preflight. This is hotlink control, not user authentication.
  const relayed =
    dest === 'empty' &&
    site === 'same-origin' &&
    request.headers.get('sec-fetch-mode') === 'cors' &&
    request.headers.get('x-soda-playback') === 'audio'
  if (
    (origin && origin !== url.origin) ||
    (site && site !== 'same-origin') ||
    (dest && dest !== 'audio' && !relayed) ||
    (!site && origin !== url.origin)
  )
    return empty(403)
  const limited = limit(request, 'radio')
  if (limited) return limited
  const range = request.headers.get('range')
  const slice = byteRange(range, track.bytes)
  if (!slice) return empty(416, { 'content-range': 'bytes */' + track.bytes })
  const { offset, length } = slice
  try {
    const key = 'radio/' + track.id + '.mp3'
    const head = request.method === 'HEAD'
    // Authenticate the request shape and charge the budget BEFORE any edge cache read.
    // A content-addressed 200 is reusable for byte ranges. Never store a 206 or an error.
    const canCache = !head && cache && ctx?.waitUntil
    if (canCache) {
      const hit = await cache
        .match(new Request(url, { headers: range ? { range } : {} }))
        .catch(() => null)
      if (
        hit?.status === (range ? 206 : 200) &&
        hit.headers.get('content-length') === String(length)
      )
        return listen(hit.body)
    }
    // One immutable KV value per track (<5 MiB). A cold seek warms the entire
    // edge entry, never a partial 206. The public response stays range-limited.
    const bytes = await store.get(key, { type: 'arrayBuffer', cacheTtl: 86400 })
    if (bytes?.byteLength !== track.bytes) return empty(503)
    if (canCache) {
      const copy = new Response(bytes, {
        headers: {
          'cache-control': 'public, max-age=604800, immutable',
          'content-type': 'audio/mpeg',
          'content-length': String(track.bytes),
        },
      })
      ctx.waitUntil(cache.put(new Request(url), copy).catch(() => {}))
    }
    return listen(head ? null : new Uint8Array(bytes, offset, length))

    function listen(body) {
      return new Response(body, {
        status: range ? 206 : 200,
        headers: {
          ...headers,
          'cache-control': 'private, max-age=604800, immutable, no-transform',
          'content-type': 'audio/mpeg',
          'content-disposition': 'inline',
          'content-length': String(length),
          ...(range && {
            'content-range': 'bytes ' + offset + '-' + (offset + length - 1) + '/' + track.bytes,
          }),
        },
      })
    }
  } catch {
    return empty(503, { 'retry-after': '30' })
  }
}
