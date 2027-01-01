import type { ReleaseNote } from './data'

// Keep only this entry in the initial shell. Move it to data.ts on the next release.
export const latestRelease = {
  id: '20270101-kafka',
  date: '2027-01-01',
  title: '卡芙卡的养成与配队',
  summary: '在代理人养成页查看卡芙卡的面板目标、影画建议和配队打法。',
  sections: [
    {
      title: '卡芙卡',
      changes: [
        '对照当前面板查看达标和毕业参考。与浮波柚叶同队时，还能查看谶羽之誓的搭配建议。',
        '卡芙卡、薇薇安和浮波柚叶的队伍新增评级和打法，包含起手、强化特殊技的衔接和失序回响的使用时机。',
      ],
    },
    {
      title: '卡片操作',
      changes: ['卡片上的光效跟随指针移动，选中边框贴合圆角，靠近列表边缘时也能看清。'],
    },
  ],
  english: {
    title: 'Kafka builds and teams',
    summary:
      'Check Kafka’s stat targets, Mindscape priorities and team rotations in Agent Development.',
    sections: [
      {
        title: 'Kafka',
        changes: [
          'Compare your stats with both target levels. When Ukinami Yuzuha is on the team, you can also review a Feathered Fate build.',
          'The Kafka, Vivian and Ukinami Yuzuha team now has a rating and a rotation guide covering the opener, EX Special Attack sequences and when to use Disordered Echo.',
        ],
      },
      {
        title: 'Card controls',
        changes: [
          'Card lighting follows your pointer. Selection borders fit the rounded corners and stay visible at the edges of lists.',
        ],
      },
    ],
  },
} as const satisfies ReleaseNote
