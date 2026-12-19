import index from '../../src/assets/agent-card-previews.json' with { type: 'json' }

const paths = new Set(index.paths)
const maxBytes = 96 * 1024

// Only known poster crops. Neither an arbitrary destination nor transform
// parameters are supplied by the browser. An absent slot has length zero.
export function validPreviewGroup(cards) {
  return (
    cards.length >= 2 &&
    cards.length <= 4 &&
    new Set(cards).size === cards.length &&
    cards.every((path) => paths.has(path) && /^\d+\/[a-f0-9]{32}_\d+\.png$/.test(path))
  )
}

async function readPreview(path, fetcher, signal) {
  const response = await fetcher(
    'https://fastcdn.hoyoverse.com/content-v2/nap/' + path + index.variant,
    {
      signal,
      // workerd supports manual and follow. Reject 3xx below before reading any bytes.
      redirect: 'manual',
    },
  )
  if (
    !response.ok ||
    !/^image\/webp\b/i.test(response.headers.get('content-type') ?? '') ||
    Number(response.headers.get('content-length')) > maxBytes
  ) {
    await response.body?.cancel()
    return null
  }
  const bytes = new Uint8Array(maxBytes)
  let size = 0
  for await (const chunk of response.body) {
    if (size + chunk.length > maxBytes) return null
    bytes.set(chunk, size)
    size += chunk.length
  }
  return bytes.subarray(0, size)
}

export async function previewGroup(cards, fetcher, signal) {
  if (!validPreviewGroup(cards)) return new Response(null, { status: 400 })
  const timeout = AbortSignal.any([signal, AbortSignal.timeout(2400)])
  const images = await Promise.all(
    cards.map((path) => readPreview(path, fetcher, timeout).catch(() => null)),
  )
  const header = new DataView(new ArrayBuffer(images.length * 4))
  for (const [i, image] of images.entries()) header.setUint32(i * 4, image?.length ?? 0)
  const body = new Blob([header.buffer, ...images.filter(Boolean)], {
    type: 'application/octet-stream',
  })
  return new Response(body, {
    headers: {
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
      'Cross-Origin-Resource-Policy': 'same-origin',
      'Content-Security-Policy': 'sandbox',
    },
  })
}
