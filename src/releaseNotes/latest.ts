import type { ReleaseNote } from './data'

// Keep only this entry in the initial shell. Move it to data.ts on the next release.
export const latestRelease = {
  id: '20261231-workspace',
  date: '2026-12-31',
  title: '从首页接着上次的进度',
  summary: '首页会标出当前步骤。查看队伍和驱动盘时，也能更快找到选中的盘位。',
  sections: [
    {
      title: '首页与扫描',
      changes: [
        '首页突出当前步骤和下一步操作。移动鼠标时，首页插画不再撑出额外的滚动条。',
        '画面扫描和资产快读用相同的步骤编号，方便逐项核对准备工作。',
      ],
    },
    {
      title: '资产与配装',
      changes: [
        '代理人卡片的名称贴近底边，右侧图标下方也能看见立绘。',
        '在仓库中，头像表示谁装备了这张盘，书签表示有保存的方案在用这张盘。',
        '查看配装时，对应的盘位会跟着选中项变化。开启减少动态效果后，仍会标出对应位置。',
      ],
    },
  ],
  english: {
    title: 'Pick up where you left off on Home',
    summary:
      'Home shows your current step, and your selected Disc slot is easier to spot in team and Agent builds.',
    sections: [
      {
        title: 'Home and scanning',
        changes: [
          'Home highlights your current step and what to do next. Moving the pointer over the artwork no longer brings up an extra scrollbar.',
          'Screen Scan and Quick Read use the same step numbers to help you check your setup.',
        ],
      },
      {
        title: 'Assets and builds',
        changes: [
          'Agent names sit closer to the bottom of each card, and the artwork shows through behind the icons on the right.',
          'In the Warehouse, a portrait shows who has a Disc equipped. A bookmark means a saved build uses that Disc.',
          'When you review a build, the matching Disc slot follows your selection. It stays marked with reduced motion on.',
        ],
      },
    ],
  },
} as const satisfies ReleaseNote
