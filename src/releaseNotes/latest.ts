import type { ReleaseNote } from './data'

// Keep only this entry in the initial shell. Move it to data.ts on the next release.
export const latestRelease = {
  id: '20261222-development-warehouse',
  date: '2026-12-22',
  title: '养成和驱动盘分析加载优化',
  scope: '代理人养成、驱动盘分析、我的资产',
  changes: [
    '打开养成和切换代理人时，优先加载当前需要的资料。',
    '盘库可以先查看，完整分析在后台继续。分析时复用相同的套装判断，保留原有评分和建议规则。',
    '查看资产时按需准备各页资料，减少与离线下载争用带宽。',
  ],
  english: {
    title: 'Faster Agent and Drive Disc views',
    scope: 'Agent Development, Drive Disc Analysis and My Assets',
    changes: [
      'Opening Development or switching Agents now prioritizes the data you need first.',
      'Browse your inventory while analysis runs. Repeated set checks are reused without changing the scoring or recommendation rules.',
      'My Assets loads data on demand and gives the current view priority over offline downloads.',
    ],
  },
} as const satisfies ReleaseNote
