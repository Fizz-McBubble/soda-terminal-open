import type { ReleaseNote } from './data'

// Keep only this entry in the initial shell. Move it to data.ts on the next release.
export const latestRelease = {
  id: '20261219-inventory-and-agent-guide',
  date: '2026-12-19',
  title: '图鉴加载提速，养成和配装更好对照',
  scope: '图鉴、养成、资产导入与更新',
  changes: [
    '图鉴优先加载可见角色的缩略图，查看详情仍用原图。网站更新后，已打开的页面也能继续切换。',
    '在挽昼和知更鸟的养成页，可以按队友和敌人防御对照下一影的队伍收益。琉音队列出了不同紊乱算法下的变化范围。',
    '优化代理人的技能培养与影画、音擎投入顺序，补充特殊玩法在同一仓库下的配装对照。',
    '改进资产导入、备份恢复与驱动盘补标，保留已有标记，减少重复操作。',
  ],
  english: {
    title: 'Faster Agent gallery and clearer upgrade comparisons',
    scope: 'Gallery, builds, inventory and site updates',
    changes: [
      'Visible cards load as smaller previews. Details still use full artwork. Open tabs can keep navigating during site updates.',
      'Compare the next Mindscape by teammate and enemy DEF for Sunbringer and Robin. Dialyn teams include a range for different Genesis Flare Disorder assumptions.',
      'Updated skill and investment priorities and compared more playstyles using the same Drive Disc inventory.',
      'Improved imports, backup recovery and Drive Disc marking. Existing marks stay in place.',
    ],
  },
} as const satisfies ReleaseNote
