import type { ReleaseNote } from './data'

// Keep only this entry in the initial shell. Move it to data.ts on the next release.
export const latestRelease = {
  id: '20261222-development-warehouse',
  date: '2026-12-22',
  title: '养成与盘库提速，修复 ZOD 导入',
  scope: '代理人养成、驱动盘分析、我的资产、扫描与导入',
  changes: [
    '已修复谶羽之誓、荆棘玫瑰、星之碑、赤翼夜曲在 ZOD 文件中的识别问题。此前导入失败可直接重选原文件。',
    '打开养成和切换代理人时，优先加载当前需要的资料。',
    '盘库可以先查看，完整分析在后台继续。分析时复用相同的套装判断，保留原有评分和建议规则。',
    '查看资产时按需准备各页资料，减少与离线下载争用带宽。',
  ],
  english: {
    title: 'Faster Agent and Drive Disc views, plus a ZOD import fix',
    scope: 'Agent Development, Drive Disc Analysis, My Assets and Import',
    changes: [
      'ZOD imports now recognize Feathered Fate, Thorned Rose, Monument of the Star and Bloodwing Nocturne. Retry with your original file.',
      'Opening Development or switching Agents now prioritizes the data you need first.',
      'Browse your inventory while analysis runs. Repeated set checks are reused without changing the scoring or recommendation rules.',
      'My Assets loads data on demand and gives the current view priority over offline downloads.',
    ],
  },
} as const satisfies ReleaseNote
