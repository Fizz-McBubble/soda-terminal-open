import type { ReleaseNote } from './data'

// Keep only this entry in the initial shell. Move it to data.ts on the next release.
export const latestRelease = {
  id: '20261221-warehouse-fit-scan144',
  date: '2026-12-21',
  title: '按指定套装配盘，扫描翻行更稳',
  scope: '代理人养成、画面扫描 1.4.4、资产快读 1.2.8',
  changes: [
    '仓库搭配可以只用未装备的驱动盘，也可以自己选定四件套和两件套。凑不齐会提示，不会换掉你选的套装。',
    '重新匹配时按所选的达标线或毕业线比较面板。达到目标后，继续比较角色需要的词条和已有收益。',
    '扫描和补标会等待翻行画面稳定。Windows 云绝可在驱动仓库补标，位置不明时会停下，不会拆解驱动盘。',
    '快读导入受阻时会提示怎样处理，两个安装器也修正了按钮显示。',
  ],
  english: {
    title: 'Pick your Drive Disc sets and scan rows more reliably',
    scope: 'Agent builds, Screen Scan 1.4.4 and Quick Read 1.2.8',
    changes: [
      'Use only unequipped discs or choose your own 4-piece and 2-piece sets. If a combination is unavailable, you’ll see a message instead of a different set.',
      'Rematching uses your Ready or Endgame targets. Once those are met, builds are compared by relevant stats and benefits.',
      'Screen Scan and disc marking now wait for rows to settle. Marking supports the Windows cloud client. It stops if the position is unclear and never dismantles discs.',
      'Quick Read explains blocked imports. Both Windows installers have clearer buttons.',
    ],
  },
} as const satisfies ReleaseNote
