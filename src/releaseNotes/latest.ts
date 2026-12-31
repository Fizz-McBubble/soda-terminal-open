import type { ReleaseNote } from './data'

// Keep only this entry in the initial shell. Move it to data.ts on the next release.
export const latestRelease = {
  id: '20261231-team-actions',
  date: '2026-12-31',
  title: '配队操作放在一起了',
  summary: '有已保存的队伍时，在「分析当前队伍」旁就能找到「再组一队」。',
  sections: [
    {
      title: '队伍配装与养成',
      changes: [
        '展开「再组一队」后，可以直接勾选要保留的队伍。分析时，「取消分析」就在标题旁。',
        '养成页的「适用条件」和「搭配说明」更靠近对应的目标和套装。编辑代理人时，查看资料和保存也更顺手。',
      ],
    },
  ],
  english: {
    title: 'Team actions are now side by side',
    summary: 'If you have a saved team, you’ll find Build Another Team next to Analyze Teams.',
    sections: [
      {
        title: 'Team builds and Agent development',
        changes: [
          'Open Build Another Team to choose which teams to keep. During analysis, Cancel is next to the heading.',
          'Details now sit beside the stat targets and Disc sets they explain. The Agent editor also groups its actions together.',
        ],
      },
    ],
  },
} as const satisfies ReleaseNote
