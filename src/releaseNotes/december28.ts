import type { ReleaseNote } from './data'

export const december28Releases = [
  {
    id: '20261228-quick-read-marking',
    date: '2026-12-28',
    title: '快读导入后可直接补标，个人配装可设面板下限',
    summary:
      '实时快读完成并确认导入后，如果盘位能对上，就能从驱动盘分析直接补标，省去一次全仓扫描。',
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
  },
  {
    id: '20261228-guide-loadouts',
    date: '2026-12-28',
    title: '配装前先看可用盘，切换页面更平稳',
    summary:
      '只有 A、B 级或品质未确认的驱动盘时，首页会提示你导入 S 级盘。已有记录都保留在「我的资产」，已保存的队伍方案也能照常查看。',
    sections: [
      {
        title: '导入后，下一步做什么',
        changes: [
          '没有 S 级盘、但有待确认的扫描结果时，首页会显示「继续检查并导入」。从这里接着核对，无需重扫。',
          '队伍配装和驱动盘分析会先检查有没有 S 级盘。盘库会区分「没有可分析的盘」和「筛选后没有结果」，方便你决定去导入还是调整筛选。',
          '点首页「新手导览」，第一步会跟随当前建议。已有 S 级盘但代理人不足时，可直接去补录。导览随时可以跳过或重看。',
        ],
      },
      {
        title: '切页、换人和选盘',
        changes: [
          '从导航栏切页、切换资产分类、进入或返回养成详情时，内容平滑过渡。队伍页的背景保持常驻，移入鼠标时不再突然变色。',
          '宽屏下，六个盘位与右侧属性栏底部对齐。驱动盘筛选区留出更多间距，手机上分两列显示。长菜单、列表和弹窗的滚动条也做了调整。',
        ],
      },
      {
        title: '资料、帮助与外观',
        changes: [
          '「帮助与隐私」可直接跳到资料保存、评分口径、扫描风险或问题反馈。展开「简要诊断」后，可先预览再复制，内容不会自动发送。',
          '首页本地资料卡和绳匠气泡卡都适配了浅色与深色。首页、养成和队伍立绘增加了透视与反光，开启系统「减少动态效果」后会停用这些动效。',
        ],
      },
    ],
    english: {
      title: 'Clearer Disc checks and smoother navigation',
      summary:
        'If you only have A-Rank, B-Rank or unverified Drive Discs, Home now points you to the S-Rank import step. Your records stay in My Assets, and you can still open saved team plans.',
      sections: [
        {
          title: 'What to do after importing',
          changes: [
            'If you have no usable S-Rank Discs and a scan is waiting for review, resume it from Home without scanning again.',
            'Team Loadouts and Disc Analysis check for S-Rank Discs first. Disc Analysis now tells you whether to import Discs or change filters that hide all results.',
            'Start the Quick tour on Home to see your suggested next step first. If you have S-Rank Discs but need more Agents, go straight to your roster. Skip or restart the tour at any time.',
          ],
        },
        {
          title: 'Navigation and loadouts',
          changes: [
            'Transitions are smoother when you switch pages, change asset tabs, or open and leave Agent details. Hovering over the team panel no longer changes its background.',
            'On wide screens, the six Disc slots line up with the bottom of the stats panel. Disc filters have more space and use two columns on phones. Long menus, lists and dialogs share slimmer scrollbars.',
          ],
        },
        {
          title: 'Help and appearance',
          changes: [
            'Jump to backups, scoring, scan risks or feedback from Help & Privacy. Preview the diagnostic summary before copying it. Nothing is sent automatically.',
            'The local account panel and Proxy Keepsake Cards now match both themes. Portraits on Home, Agent Development and Team Loadouts have depth and reflections that turn off when your system requests reduced motion.',
          ],
        },
      ],
    },
  },
] as const satisfies readonly ReleaseNote[]
