import type { ReleaseNote } from './data'

// Keep only this entry in the initial shell. Move it to data.ts on the next release.
export const latestRelease = {
  id: '20261216-motion-perf-and-en-polish',
  date: '2026-12-16',
  title: '液态切页动效、精致分享卡片、提速与英文全链路收口',
  scope: '全局动效交互、分享图卡片、首屏性能、英文站与无障碍',
  changes: [
    '顶栏板块胶囊升级为液态弹性伸缩与方向感知滚筒过渡，桌面端电台定锚不动；同步为「达标/毕业」、我的资产页签、队伍视图及分享弹窗补齐平滑滑块指示器。',
    '全面升级分享卡片 UI 与信息细节：支持「浅色纸感 / 暗夜终端」双主题切换与全部 64 名代理人官方角色专属色（对齐游戏内角色主题色与 PS5 手柄灯色），配装卡新增生效 4+2 套装徽章与副词条 +1/+2/+3 强化命中标，配队卡直接展示每人音擎、时间线打法与 18 盘完整度进度条。',
    '大幅瘦身我的资产（备份按需加载）、驱动盘仓库与队伍配装详情页首屏代码；修复后台图鉴同步重复重建已加载图片的问题，合并视口观察器并启用首屏立绘预连接加速。',
    '修复英文对比页元素氛围失效、切语言重置筛选、我的资产切语言不刷新及中屏扫描按钮裁切，补全删除弹窗、仓库副词条强化、配装差异与团队提示等英文文案，并改进仓库单栏定位与焦点循环。',
  ],
  english: {
    title: 'Liquid motion, richer share cards, faster loads and English polish',
    scope: 'Motion & interaction, share cards, performance, English UX and a11y',
    changes: [
      'Upgraded the topbar section pill with liquid width morphing and directional text transitions while anchoring the desktop radio player in place; added sliding pill indicators across Ready/Endgame switches, My Assets tabs, Team Execution toggles and the Share dialog.',
      'Redesigned Share Cards with Light Editorial & Dark Terminal themes, official per-agent signature colors for all 64 Agents (matching in-game / PS5 DualSense accents), active 4pc/2pc set pills, +1/+2/+3 substat roll badges, per-agent W-Engine rows, timeline rotation steps and an 18-disc squad progress bar.',
      'Trimmed initial payloads across My Assets (lazy backup module), Drive Disc Warehouse and Team Loadout details; prevented background catalog sync from remounting painted images, consolidated viewport observers and added hero preconnect loading.',
      'Fixed English ambient element theming on comparison pages, preserved selections when switching languages, made My Assets react immediately to language toggles, fixed mid-width English Scanner button clipping and localized remaining dialogs, warehouse details and feedback.',
    ],
  },
} as const satisfies ReleaseNote
