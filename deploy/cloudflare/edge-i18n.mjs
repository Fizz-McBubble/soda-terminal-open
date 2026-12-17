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

const defaultDescription =
  'Plan Zenless Zone Zero teams with your own Agents and Drive Discs. Compare builds, save a team and gear the next one without reusing its Discs.'

const englishRoutes = [
  ['/', 'Zenless Zone Zero Team and Drive Disc Planner | Soda Terminal', defaultDescription],
  [
    '/loadouts/team',
    'ZZZ Team Loadouts and Drive Discs | Soda Terminal',
    'Plan Zenless Zone Zero team loadouts with your own Agents and Drive Discs, review rotations and build additional squads without overlapping Discs.',
  ],
  [
    '/loadouts/plans',
    'ZZZ Saved Team Plans | Soda Terminal',
    'Review, compare and reuse saved Zenless Zone Zero team loadouts stored locally in your browser.',
  ],
  [
    '/development',
    'ZZZ Agent Build Guide and Stat Targets | Soda Terminal',
    'Track Ready and Endgame training targets, skill priorities, W-Engines, Mindscapes and team suggestions for every Zenless Zone Zero Agent.',
  ],
  [
    '/assets',
    'ZZZ Agents, W-Engines and Drive Discs | Soda Terminal',
    'Browse and manage your local Zenless Zone Zero roster, W-Engines, Drive Discs, Bangboos and backups.',
  ],
  [
    '/assets/agents',
    'ZZZ Agent Catalog | Soda Terminal',
    'Manage owned Zenless Zone Zero Agents, levels, Mindscapes, skills and equipped W-Engines.',
  ],
  [
    '/assets/w-engines',
    'ZZZ W-Engine Catalog | Soda Terminal',
    'Browse Zenless Zone Zero W-Engines, stats, effects and owned refinements.',
  ],
  [
    '/assets/discs',
    'ZZZ Drive Disc Catalog | Soda Terminal',
    'Inspect Zenless Zone Zero Drive Disc sets and manage your local Drive Disc inventory.',
  ],
  [
    '/assets/bangboos',
    'ZZZ Bangboo Catalog | Soda Terminal',
    'Browse Zenless Zone Zero Bangboos, team activation rules and owned stars.',
  ],
  [
    '/assets/account',
    'ZZZ Local Accounts and Backups | Soda Terminal',
    'Switch local Soda Terminal accounts, export JSON backups and restore your inventory safely.',
  ],
  [
    '/warehouse/discs',
    'ZZZ Drive Disc Warehouse Analyzer | Soda Terminal',
    'Audit your Zenless Zone Zero Drive Disc warehouse by use, identify keepers vs cleanup candidates and keep protected Discs safe.',
  ],
  [
    '/system/scanner',
    'ZZZ Account Scanner and Import | Soda Terminal',
    'Import Zenless Zone Zero Drive Discs and roster data via ZOD JSON, Screen Scan or Asset Quick Read.',
  ],
  [
    '/system/help',
    'Soda Terminal Guide and Help | Soda Terminal',
    'Privacy guarantees, local-first storage details and quick-start guide for Soda Terminal.',
  ],
  [
    '/system/data/import-discs',
    'ZZZ Import Drive Discs | Soda Terminal',
    'Preview and import Zenless Zone Zero Drive Disc JSON files into your local Soda Terminal account.',
  ],
]

export function matchEnglishRoute(pathname) {
  if (pathname.startsWith('/en/') || pathname.includes('.')) return null
  const exact = englishRoutes.find(([route]) => pathname === route)
  if (exact) return { title: exact[1], description: exact[2], canonicalPath: pathname }
  if (
    (pathname.startsWith('/development/') ||
      pathname.startsWith('/loadouts/plans/') ||
      pathname.startsWith('/loadouts/team/')) &&
    /^\/[A-Za-z0-9/_-]+$/u.test(pathname)
  ) {
    if (pathname.startsWith('/development/')) {
      return {
        title: 'ZZZ Agent Build Guide and Stat Targets | Soda Terminal',
        description: englishRoutes[3][2],
        canonicalPath: pathname,
      }
    }
    if (pathname.startsWith('/loadouts/team/')) {
      return {
        title: 'ZZZ Team Loadouts and Drive Discs | Soda Terminal',
        description: englishRoutes[1][2],
        canonicalPath: pathname,
      }
    }
    return {
      title: 'ZZZ Saved Team Plans | Soda Terminal',
      description: englishRoutes[2][2],
      canonicalPath: pathname,
    }
  }
  return null
}

const chineseSubRoutes = [
  [
    '/loadouts/team',
    '队伍配装与 18 盘规划 · Soda Terminal',
    '基于你真实 BOX 与驱动盘库分析绝区零可组队伍、参考轮转与 18 盘不重盘分配。',
  ],
  [
    '/loadouts/plans',
    '已保存配装方案 · Soda Terminal',
    '查看、对比并复用保存在本机浏览器的绝区零多队配装方案。',
  ],
  [
    '/development',
    '代理人养成与达标毕业参考 · Soda Terminal',
    '查看绝区零全角色达标与毕业面板目标、技能培养优先序、音擎推荐、影画与配队建议。',
  ],
  [
    '/assets',
    '我的资产与图鉴目录 · Soda Terminal',
    '管理本机绝区零代理人、音擎、驱动盘、邦布资产与 JSON 备份恢复。',
  ],
  [
    '/assets/agents',
    '代理人资产目录 · Soda Terminal',
    '管理已拥有绝区零代理人等级、影画、技能与当前装备音擎。',
  ],
  [
    '/assets/w-engines',
    '音擎资产与图鉴 · Soda Terminal',
    '浏览绝区零音擎属性、效果与本机精炼记录。',
  ],
  [
    '/assets/discs',
    '驱动盘图鉴与库存 · Soda Terminal',
    '查看绝区零驱动盘套装效果并管理本机驱动盘库存。',
  ],
  [
    '/assets/bangboos',
    '邦布图鉴与星级 · Soda Terminal',
    '浏览绝区零邦布额外能力条件与持有星级。',
  ],
  [
    '/assets/account',
    '本机账户与备份恢复 · Soda Terminal',
    '切换本机 Soda Terminal 账户，安全导出与恢复完整 JSON 备份。',
  ],
  [
    '/warehouse/discs',
    '驱动盘分析与清仓建议 · Soda Terminal',
    '按全角色适配与方案引用核查驱动盘库，区分保留、观察与可清理候选。',
  ],
  [
    '/system/scanner',
    '扫描与资产导入 · Soda Terminal',
    '通过资产快读、画面扫描或 ZOD JSON 将绝区零驱动盘与角色资料导入本机账户。',
  ],
  [
    '/system/help',
    '帮助与隐私说明 · Soda Terminal',
    '了解 Soda Terminal 本机离线计算原理、隐私边界与快速上手指南。',
  ],
  [
    '/system/data/import-discs',
    '导入驱动盘 JSON · Soda Terminal',
    '预览并将绝区零驱动盘 JSON 导入当前本机账户。',
  ],
]

export function matchChineseSubRoute(pathname) {
  if (pathname === '/' || pathname.startsWith('/en/') || pathname.includes('.')) return null
  const exact = chineseSubRoutes.find(([route]) => pathname === route)
  if (exact) return { title: exact[1], description: exact[2], canonicalPath: pathname }
  if (
    (pathname.startsWith('/development/') ||
      pathname.startsWith('/loadouts/plans/') ||
      pathname.startsWith('/loadouts/team/')) &&
    /^\/[A-Za-z0-9/_-]+$/u.test(pathname)
  ) {
    if (pathname.startsWith('/development/')) {
      return {
        title: '代理人养成与达标毕业参考 · Soda Terminal',
        description: chineseSubRoutes[2][2],
        canonicalPath: pathname,
      }
    }
    if (pathname.startsWith('/loadouts/team/')) {
      return {
        title: '队伍配装与 18 盘规划 · Soda Terminal',
        description: chineseSubRoutes[0][2],
        canonicalPath: pathname,
      }
    }
    return {
      title: '已保存配装方案 · Soda Terminal',
      description: chineseSubRoutes[1][2],
      canonicalPath: pathname,
    }
  }
  return null
}

/**
 * Emit distinct Chinese SEO title/description/canonical on non-root sub-routes while keeping
 * root `/` and `/index.html` strictly byte-identical for offline SW SHA-256 verification.
 */
export async function chineseSubRouteEntry(request, assets, routeMeta) {
  const headers = new Headers(request.headers)
  for (const key of ['if-none-match', 'if-modified-since', 'range', 'if-range']) headers.delete(key)
  const base = await assets.fetch(new Request(new URL('/', request.url), { headers }))
  if (base.status !== 200 || !base.headers.get('content-type')?.includes('text/html'))
    return request.method === 'HEAD' ? new Response(null, base) : base

  const { title, description, canonicalPath } = routeMeta
  const page = `https://sodaterminal.com${canonicalPath}`
  const html = (await base.text())
    .replace(/<title>[^<]*<\/title>/u, `<title>${title}</title>`)
    .replace(
      /<meta name="description"[^>]*>/u,
      `<meta name="description" content="${description}" />`,
    )
    .replace(/<link rel="canonical"[^>]*>\s*/u, '')
    .replace(/<link rel="alternate" hreflang="[^"]*"[^>]*>\s*/gu, '')
    .replace(/<meta property="og:url"[^>]*>\s*/u, '')
    .replace(/<meta property="og:title"[^>]*>\s*/u, '')
    .replace(/<meta property="og:description"[^>]*>\s*/u, '')
    .replace(
      '</head>',
      `<link rel="canonical" href="${page}" />
      <link rel="alternate" hreflang="zh-CN" href="${page}" />
      <link rel="alternate" hreflang="en" href="${page}?lang=en" />
      <link rel="alternate" hreflang="x-default" href="${page}" />
      <meta property="og:url" content="${page}" />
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
  output.set('content-language', 'zh-CN')
  output.set('cache-control', 'no-cache')
  return new Response(request.method === 'HEAD' ? null : html, { headers: output })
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
  const description = routeMeta.description || defaultDescription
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
