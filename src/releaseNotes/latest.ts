import type { ReleaseNote } from './data'

// Keep only this entry in the initial shell. Move it to data.ts on the next release.
export const latestRelease = {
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
} as const satisfies ReleaseNote
