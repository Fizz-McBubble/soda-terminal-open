import type { ReleaseNote } from './data'

// Keep only this entry in the initial shell. Move it to data.ts on the next release.
export const latestRelease = {
  id: '20261214-team-selection-and-recovery',
  date: '2026-12-14',
  title: '队伍推荐、配装比较与账户恢复',
  summary: '推荐队伍会标出同阵容的已存方案。选好邦布进入配装，保存后可接着看刚才筛选的队伍。',
  sections: [
    {
      title: '配队与养成',
      changes: [
        '优先带入当前星级下可激活额外能力的邦布。手动选择和已保存方案中的邦布保持不变。',
        '格莉丝从潜能 1 起可由其他异常队友激活额外能力，珂蕾妲从潜能 1 起可由锋御队友激活。推荐仍按满潜计算，账户按记录的潜能判断。',
        '队伍推荐、我的配队、养成建议和六盘配装都能生成分享图。图片在本机生成，不含账户名和 UID。',
        '比较配装时合并相同提示，省去方案与自身的比较。保存和返回时减少重复演算。',
      ],
    },
    {
      title: '账户与电台',
      changes: [
        '恢复备份前看清新建或覆盖的目标。记录缺失时，可按提示定位到具体条目。',
        '进入网站时电台会尝试播放。若浏览器要求先操作，首次互动时再试。静音会保留，暂停后切页也不会自动播放。',
      ],
    },
  ],
  english: {
    title: 'Team picks, build comparisons and account recovery',
    summary:
      'See when a saved loadout matches your trio. Pick a Bangboo, save your build and return to the same filtered teams.',
    sections: [
      {
        title: 'Teams and builds',
        changes: [
          'Team picks favor a Bangboo whose Additional Ability can activate at its current star level. Manual choices and saved loadouts keep their Bangboo.',
          'At Potential 1 or higher, another Anomaly Agent can activate Grace’s Additional Ability and an Armorer can activate Koleda’s. Ratings assume full Potential. Account checks use recorded levels.',
          'Share a recommended team, your own lineup, an Agent guide or a six-disc build. Cards are created on your device and leave out your account name and UID.',
          'Build comparisons group repeated notes and skip comparing a build with itself. Saving and returning to the team list now take fewer calculations.',
        ],
      },
      {
        title: 'Accounts and Soda Radio',
        changes: [
          'Check whether a restore will create or replace an account. If a backup has a missing reference, the message points to the affected entry.',
          'Soda Radio tries to play on arrival. If your browser requires interaction, it tries again on your first action. Mute is remembered and changing pages keeps paused music paused.',
        ],
      },
    ],
  },
} as const satisfies ReleaseNote
