import type { ReleaseNote } from './data'

export const january1Releases = [
  {
    id: '20270101-build-conditions',
    date: '2027-01-01',
    title: '配装比较更省心了',
    summary: '养成和配装时自动套用比较条件，卡芙卡新增三支队伍的打法与评级。',
    sections: [
      {
        title: '养成与配装',
        changes: [
          '叶瞬光的强化招式默认按帷幕内的易伤上限比较，上限随影画变化。也可以改成帷幕外，或手动填写易伤。',
          '钢铁肉垫和涅槃初翎默认按常规命中比较。需要比较背后命中或火伤增益时，可在「适用条件」里调整。',
        ],
      },
      {
        title: '卡芙卡配队',
        changes: [
          '新增浮波柚叶搭配柏妮思或月城柳、南宫羽搭配薇薇安的三套打法。可查看出场顺序、配装和评级，柏妮思按潜能激发 6 阶比较。',
        ],
      },
    ],
    english: {
      title: 'Easier build comparisons',
      summary:
        'Build comparisons now apply default conditions. Three more Kafka teams have rotations and ratings.',
      sections: [
        {
          title: 'Agent builds',
          changes: [
            'Ye Shunguang’s enhanced attacks use the Veil Vulnerability cap for her Mindscape. You can move the target outside the Veil or enter a custom percentage.',
            'Steel Cushion and First Plumage default to normal hits. Change the comparison conditions to include hits from behind or the Fire DMG bonus.',
          ],
        },
        {
          title: 'Kafka teams',
          changes: [
            'See rotations, builds and ratings for Kafka with Ukinami Yuzuha and either Burnice or Yanagi, or with Nangong Yu and Vivian. Burnice uses Potential 6.',
          ],
        },
      ],
    },
  },
  {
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
  },
] as const satisfies readonly ReleaseNote[]
