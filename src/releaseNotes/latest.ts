import type { ReleaseNote } from './data'

// Keep only this entry in the initial shell. Move it to data.ts on the next release.
export const latestRelease = {
  id: '20261214-two-teams',
  date: '2026-12-14',
  title: '一个仓库，怎么给两队分盘？',
  scope: '英文首页与配装示例',
  changes: [
    '英文首页新增双队示例。首次使用时，不用创建账户或导入数据，就能查看六名代理人的 36 个盘位。',
    '跟着示例保存第一队，再在「再组一队」里勾选它。下一次推荐会避开这三名代理人和他们的 18 张盘。',
  ],
  english: {
    title: 'How do you gear two teams from one inventory?',
    scope: 'English home page and Team Loadouts',
    changes: [
      'New to Soda Terminal? Explore all 36 Drive Disc slots for six Agents from the English home page before creating an account or importing anything.',
      'See how to save Team 1 and check its plan under Build Another Team. The next recommendation skips those three Agents and their 18 Discs.',
    ],
  },
} as const satisfies ReleaseNote
