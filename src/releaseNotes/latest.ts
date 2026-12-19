import type { ReleaseNote } from './data'

// Keep only this entry in the initial shell. Move it to data.ts on the next release.
export const latestRelease = {
  id: '20261219-discord-community',
  date: '2026-12-19',
  title: '英文站新增 Discord 入口',
  scope: '配队交流与使用反馈',
  changes: [
    '在英文站侧栏、帮助页或双队案例页加入 Discord，可以晒配队，也可以告诉我哪一步卡住了。原有的 GitHub 问题反馈入口保留。',
  ],
  english: {
    title: 'Join the Soda Terminal Discord',
    scope: 'Team advice and support',
    changes: [
      'Open Discord from the sidebar, Help & Privacy or the two-team example. Share your lineup in #team-lab or ask a question in #help. You can still report bugs on GitHub.',
    ],
  },
} as const satisfies ReleaseNote
