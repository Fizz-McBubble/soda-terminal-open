import type { ReleaseNote } from './data'

export const december31Releases = [
  {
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
  },
  {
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
  },
  {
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
  },
] as const satisfies readonly ReleaseNote[]
