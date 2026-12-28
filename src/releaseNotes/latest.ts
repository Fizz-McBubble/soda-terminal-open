import type { ReleaseNote } from './data'

// Keep only this entry in the initial shell. Move it to data.ts on the next release.
export const latestRelease = {
  id: '20261228-quick-read-marking',
  date: '2026-12-28',
  title: '快读导入后可直接补标，个人配装可设面板下限',
  summary: '实时快读完成并确认导入后，如果盘位能对上，就能从驱动盘分析直接补标，省去一次全仓扫描。',
  sections: [
    {
      title: '快读、补标与失败反馈',
      changes: [
        '完整快读即使没有新增驱动盘，也可以继续补标。盘位信息不足时，页面会提示怎么补齐。回到补标页核对后，符合条件的盘仍会保持选中。',
        '选盘、确认和查看补标结果时，都能看见驱动盘的副词条，方便区分同套装、同位置、同主词条的盘。',
        '补标结果会区分完成、部分完成和未核实。画面扫描 1.5.1 改进翻行位置判断，资产快读 1.3.2 改进异常退出和升级处理。',
      ],
    },
    {
      title: '个人配装和第二队',
      changes: [
        '个人配装的「选盘条件」可为生命、攻击、暴击率或异常精通设置一项局外面板下限。下限只筛选本次生成的六盘方案，没过线时可调整条件再试。',
        '比较页会显示参考方案和有效词条的增减。从比较页返回可继续查看对应存档。保存第一队后，「再组一队」会显示保留的队员和驱动盘。',
      ],
    },
    {
      title: '页面切换和操作',
      changes: [
        '修复了部分从 3.2 直接升级的浏览器打不开首页和扫描页的问题。网络较慢时也会等待新版页面。',
        '切换页面时，原页面淡出后再显示新内容，避免文字重叠。首页立绘保留轻微视差，柔光自然掠过。快捷跳转可按中英文页面名搜索，用输入法选字时不会误跳转。',
        '快读导入完成后，键盘焦点会移到完成标题。桌面和手机首页均可查看公安联网备案编号。',
      ],
    },
  ],
  english: {
    title: 'Mark Discs after Quick Read and set a stat minimum for solo builds',
    summary:
      'After you confirm a complete live Quick Read import, you can go straight from Drive Disc Analysis to marking in-game if the Disc positions match. This saves a full inventory scan.',
    sections: [
      {
        title: 'Quick Read, marking, and failure reports',
        changes: [
          'You can continue to marking after a complete Quick Read even when it adds no new Discs. If the Disc order is incomplete, the page explains how to fill it in. Selections that still match are kept when you return and review them.',
          'Substats appear when you select Discs, confirm marking, and review the result. Use them to tell apart Discs with the same set, slot, and main stat.',
          'Marking reports distinguish complete, partial and unverified results. Screen Scan 1.5.1 improves row detection after scrolling. Quick Read 1.3.2 improves recovery after unexpected exits and handles upgrades more reliably.',
        ],
      },
      {
        title: 'Solo builds and a second team',
        changes: [
          'In Disc preferences, set one out-of-combat minimum for HP, ATK, CRIT Rate, or Anomaly Proficiency. The minimum only filters the six-Disc builds generated for this run. Change it and try again if none qualify.',
          'The comparison page names the baseline and shows gains and losses in useful substat rolls. Return from the comparison to the corresponding saved build. After you save a team, the option to build another shows which Agents and Discs are reserved.',
        ],
      },
      {
        title: 'Navigation and controls',
        changes: [
          'Fixed a startup error on Home and Scan & Import for some browsers upgrading directly from 3.2. Slow connections now wait for the latest page.',
          'Pages fade out before the next one appears so text stays clear. The home artwork tilts slightly as you move the pointer, while light sweeps across it independently. Quick Jump searches Chinese and English page names and waits while you select characters with an input method.',
          'After a Quick Read import, keyboard focus moves to the completion heading. The public security filing number is visible on desktop and mobile Home.',
        ],
      },
    ],
  },
} as const satisfies ReleaseNote
