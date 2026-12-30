import type { ReleaseNote } from './data'

// Keep only this entry in the initial shell. Move it to data.ts on the next release.
export const latestRelease = {
  id: '20261231-import-review',
  date: '2026-12-31',
  title: '导入前，先看仓库里有哪些变化',
  summary: '资产快读和画面扫描都能在确认前查看本次结果和驱动盘数量变化。',
  sections: [
    {
      title: '导入与仓库',
      changes: [
        '快读会读取 S、A、B 级驱动盘。画面扫描只导入 S 级盘。配装和分析只使用 S 级盘。',
        '按游戏顺序查看时，本次快读的盘排在前面。能核对顺序的旧盘按读取批次接在后面。',
        '完整扫描和补标都用默认的稀有度排序。扫描中按一次 Esc 可以停止，游戏也可能同时关闭背包。',
      ],
    },
    {
      title: '本机工具',
      changes: [
        '需要时从网页打开工具。网页取回结果后，工具会自动退出，你可以继续核对。',
        '改善了英文界面中三条副属性驱动盘的识别。连接或扫描遇到问题时，可以自愿发送诊断反馈。',
      ],
    },
  ],
  english: {
    title: 'Review inventory changes before importing',
    summary:
      'Both Quick Read and Screen Scan now show your results and the change in Disc count before you confirm.',
    sections: [
      {
        title: 'Imports and Warehouse',
        changes: [
          'Quick Read reads S-, A- and B-Rank Drive Discs. Screen Scan imports S-Rank Discs only. Builds and analysis use only S-Rank Discs.',
          'In-Game Order shows the latest Quick Read first, followed by earlier batches whose order can be verified.',
          'Keep the default Rarity sort for full scans and marking. Press Esc once to stop a scan. This may also close your inventory in the game.',
        ],
      },
      {
        title: 'Tools on your PC',
        changes: [
          'Open a tool from the website when you need it. Once the website receives your results, the tool closes automatically and you can keep reviewing them.',
          'Improved recognition of Discs with three substats in the English game interface. You can choose to send diagnostics if you have trouble connecting or scanning.',
        ],
      },
    ],
  },
} as const satisfies ReleaseNote
