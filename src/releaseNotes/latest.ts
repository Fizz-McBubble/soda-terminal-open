import type { ReleaseNote } from './data'

// Keep only this entry in the initial shell. Move it to data.ts on the next release.
export const latestRelease = {
  id: '20261214-loadouts-warehouse',
  date: '2026-12-14',
  title: '大仓库分析更快了',
  scope: '驱动盘、队伍配装与弱网恢复',
  changes: [
    '分析驱动盘时复用同一张盘的词条判断。队伍首次演算少读一次仓库，出结果前仍会检查装备变化。',
    '修正部分队伍换人后沿用上一队邦布备选的问题。复核简和柏妮思的 9 种打法，调整 3 处评分，评级档位不变。',
    '克拉蕾、洛克茜、知更鸟的固定循环试算支持 5 种四号盘强化分配。实装符合参考配装时，会从闲置盘里找出两场都能提升的替换盘。',
    '首次打开时减少入口文件请求。网络较慢时，已准备好离线资源的页面会更早使用本地副本。',
  ],
  english: {
    title: 'Faster analysis for large inventories',
    scope: 'Drive Discs, Team Loadouts and slow connections',
    changes: [
      'Disc analysis reuses stat checks. The first team calculation skips one inventory read and still checks for equipment changes before showing results.',
      'Fixed stale Bangboo suggestions after swapping Agents. We reviewed nine Jane Doe and Burnice rotations and updated three scores. Tiers are unchanged.',
      'The Claret, Roxy and Robin fixed rotation now covers five Slot 4 roll distributions. With the reference build equipped, the comparison looks for an unequipped disc that improves both scenarios.',
      'First visits require fewer startup requests. On slow connections, pages with verified offline files switch to the cached copy sooner.',
    ],
  },
} as const satisfies ReleaseNote
