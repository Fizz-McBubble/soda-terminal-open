export function preferEnglish(request) {
  try {
    const url = new URL(request.url)
    const explicit = url.searchParams.get('lang') ?? url.searchParams.get('locale')
    if (explicit) return /^en(?:$|[-_])/iu.test(explicit.trim())
  } catch {
    // Ignore malformed URLs.
  }
  const accept = (request.headers.get('accept-language') ?? '').toLowerCase()
  const enPos = accept.search(/\ben(?:[-_;,]|$)/u)
  const zhPos = accept.search(/\bzh(?:[-_;,]|$)/u)
  return enPos >= 0 && (zhPos < 0 || enPos < zhPos)
}

const englishRoutes = [
  ['/', 'Zenless Zone Zero Team and Drive Disc Planner | Soda Terminal'],
  ['/loadouts/team', 'ZZZ Team Loadouts and Drive Discs | Soda Terminal'],
  ['/loadouts/plans', 'ZZZ Saved Team Plans | Soda Terminal'],
  ['/development', 'ZZZ Agent Build Guide and Stat Targets | Soda Terminal'],
  ['/assets', 'ZZZ Agents, W-Engines and Drive Discs | Soda Terminal'],
  ['/assets/agents', 'ZZZ Agent Catalog | Soda Terminal'],
  ['/assets/w-engines', 'ZZZ W-Engine Catalog | Soda Terminal'],
  ['/assets/discs', 'ZZZ Drive Disc Catalog | Soda Terminal'],
  ['/assets/bangboos', 'ZZZ Bangboo Catalog | Soda Terminal'],
  ['/warehouse/discs', 'ZZZ Drive Disc Warehouse Analyzer | Soda Terminal'],
  ['/system/scanner', 'ZZZ Account Scanner and Import | Soda Terminal'],
  ['/system/help', 'Soda Terminal Guide and Help | Soda Terminal'],
  ['/system/data/import-discs', 'ZZZ Import Drive Discs | Soda Terminal'],
]

export function matchEnglishRoute(pathname) {
  if (pathname.startsWith('/en/') || pathname.includes('.')) return null
  const exact = englishRoutes.find(([route]) => pathname === route)
  if (exact) return { title: exact[1], canonicalPath: pathname }
  if (
    (pathname.startsWith('/development/') || pathname.startsWith('/loadouts/plans/')) &&
    /^\/[A-Za-z0-9/_-]+$/u.test(pathname)
  ) {
    const title = pathname.startsWith('/development/')
      ? 'ZZZ Agent Build Guide and Stat Targets | Soda Terminal'
      : 'ZZZ Saved Team Plans | Soda Terminal'
    return { title, canonicalPath: pathname }
  }
  return null
}

// Only explicit English entries need a different shell. Keep the unqualified
// index byte-identical to the digest used for offline installation.
export async function englishEntry(request, assets, routeMeta) {
  const headers = new Headers(request.headers)
  for (const key of ['if-none-match', 'if-modified-since', 'range', 'if-range']) headers.delete(key)
  const base = await assets.fetch(new Request(new URL('/', request.url), { headers }))
  if (base.status !== 200 || !base.headers.get('content-type')?.includes('text/html'))
    return request.method === 'HEAD' ? new Response(null, base) : base

  const { title, canonicalPath } = routeMeta
  const description =
    'Plan Zenless Zone Zero teams with your own Agents and Drive Discs. Compare builds, save a team and gear the next one without reusing its Discs.'
  // Do not reflect tracking parameters, hostnames, roster or account details.
  const page = `https://sodaterminal.com${canonicalPath}`
  const html = (await base.text())
    .replace('<html lang="zh-CN">', '<html lang="en">')
    .replace(/<title>[^<]*<\/title>/u, `<title>${title}</title>`)
    .replace(
      /<meta name="description"[^>]*>/u,
      `<meta name="description" content="${description}" />`,
    )
    .replace(/<meta property="og:locale"[^>]*>\s*/u, '')
    .replace(
      /<meta property="og:image"[^>]*>/u,
      '<meta property="og:image" content="https://sodaterminal.com/en/two-teams/preview.png" />',
    )
    .replace(/<link rel="alternate" hreflang="[^"]*"[^>]*>\s*/gu, '')
    .replace(
      /<noscript>[\s\S]*?<\/noscript>/u,
      '<noscript>Enable JavaScript to use the planner, or <a href="/en/two-teams/">see two ZZZ teams built from 36 Drive Discs</a>.</noscript>',
    )
    .replace(
      '</head>',
      `<link rel="canonical" href="${page}?lang=en" />
      <link rel="alternate" hreflang="zh-CN" href="${page}" />
      <link rel="alternate" hreflang="en" href="${page}?lang=en" />
      <link rel="alternate" hreflang="x-default" href="${page}" />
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
