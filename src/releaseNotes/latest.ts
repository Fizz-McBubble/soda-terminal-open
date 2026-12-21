import type { ReleaseNote } from './data'

// Keep only this entry in the initial shell. Move it to data.ts on the next release.
export const latestRelease = {
  id: '20261221-team-sets-scan146',
  date: '2026-12-21',
  title: '单人和队伍都能自选套装',
  scope: '代理人养成、队伍配装、我的资产、画面扫描 1.4.6',
  changes: [
    '个人和队伍配装都能选自动、4+2 或 2+2+2。仓库凑不齐时会保留原方案。',
    '「再组一队」自动避开勾选方案的成员和驱动盘。想保留其他角色的装备，可在套装选择里勾选「全队只用闲置盘」。',
    '资产编辑框对齐了，滚动时头像和音擎图标会跟随内容移动。',
    '扫描和补标回到仓库顶部时会检查滚动进度，避免卡住后反复滚动。',
  ],
  english: {
    title: 'Choose Drive Disc sets for one Agent or the whole squad',
    scope: 'Agent builds, team loadouts, assets and Screen Scan 1.4.6',
    changes: [
      'Choose Auto, 4+2 or 2+2+2 for personal and team builds. If you lack the discs for a set, your existing build stays in place.',
      'Building another squad excludes the Agents and discs in the plans you select. To leave other Agents’ gear untouched, choose unequipped discs only in the set picker.',
      'Asset fields now line up, and portraits and W-Engine icons scroll with their rows.',
      'Screen Scan and marking check for progress when returning to the top of the inventory to avoid repeating a stalled scroll.',
    ],
  },
} as const satisfies ReleaseNote
