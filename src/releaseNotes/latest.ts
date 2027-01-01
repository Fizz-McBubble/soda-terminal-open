import type { ReleaseNote } from './data'

// Keep only this entry in the initial shell. Move it to data.ts on the next release.
export const latestRelease = {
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
} as const satisfies ReleaseNote
