import type { ReleaseNote } from './data'

// Keep only this entry in the initial shell. Move it to data.ts on the next release.
export const latestRelease = {
  id: '20261214-team-rotations',
  date: '2026-12-14',
  title: '推荐队伍怎么起手、怎么接招',
  scope: '队伍配装与打法要点',
  changes: [
    '知更鸟、卢西娅、挽昼新增毕业评级 A+ 88 分。知更鸟开大后快支卢西娅，打完第五段普攻开梦境，再交给挽昼。',
    '赛维里安 14 队、满潜薇薇安 5 队和仪玄 1 队补齐参考轮转。在「打法要点」里看谁先上场、失衡时谁接招，以及下一轮怎么攒资源。',
    '推荐站位跟随开场调整，已保存的站位和手动选择保持不变。',
  ],
  english: {
    title: 'Openers and handoffs for recommended teams',
    scope: 'Team Loadouts and rotation tips',
    changes: [
      'Robin, Lucia and Sunbringer now have an A+ rating of 88 with the reference builds. Open with Robin’s Ultimate, Quick Assist to Lucia and finish her fifth Basic hit to enter Dream before switching to Sunbringer.',
      'Added reference rotations for 14 Severian teams, 5 teams with Vivian at full Potential and 1 Yixuan team. Check who opens, who takes the Stun window and how to prepare for the next cycle.',
      'Recommended positions follow the opener. Saved positions and manual selections stay as you set them.',
    ],
  },
} as const satisfies ReleaseNote
